const html = __HTML__;
const css = __CSS__;
const appJs = __APP_JS__;

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

async function analyzeMeal(request, env) {
  if (!env.OPENAI_API_KEY) return json({ error: 'AI analysis is not connected yet. You can still log this meal manually.' }, 503);
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return json({ error: 'This request is not allowed.' }, 403);
  if (Number(request.headers.get('content-length') || 0) > 3000000) return json({ error: 'Image is too large.' }, 413);
  let input;
  try { input = await request.json(); } catch { return json({ error: 'Invalid request.' }, 400); }
  const image = input?.image, context = String(input?.context || '').slice(0, 240);
  if (typeof image !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image) || image.length > 2700000) {
    return json({ error: 'Please upload a valid, smaller food photo.' }, 400);
  }
  const schema = {
    type: 'object', additionalProperties: false,
    properties: {
      items: { type: 'array', items: { type: 'object', additionalProperties: false, properties: { name: { type: 'string' }, grams: { type: 'number' }, calories: { type: 'number' } }, required: ['name', 'grams', 'calories'] } },
      total_grams: { type: 'number' }, total_calories: { type: 'number' }, notes: { type: 'string' },
    }, required: ['items', 'total_grams', 'total_calories', 'notes'],
  };
  const payload = {
    model: 'gpt-4.1-mini', store: false, max_output_tokens: 550,
    instructions: 'You estimate the food visible in a photo for a wellness diary. Return cautious approximate edible grams and kcal for each visible food and totals. Do not claim precision. Mention uncertain ingredients, oils, sauces, drinks, occluded food, and portion size in notes. Never invent a food that is not visible unless user context supports it. Do not give medical advice. If the image contains no identifiable food, return an empty items array and zeros.',
    input: [{ role: 'user', content: [{ type: 'input_text', text: `Estimate this meal. Extra context from user: ${context || 'none'}` }, { type: 'input_image', image_url: image, detail: 'high' }] }],
    text: { format: { type: 'json_schema', name: 'meal_estimate', strict: true, schema } },
  };
  let upstream;
  try { upstream = await fetch('https://api.openai.com/v1/responses', { method: 'POST', headers: { authorization: `Bearer ${env.OPENAI_API_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(payload) }); }
  catch { return json({ error: 'The AI service could not be reached. Please try again later.' }, 502); }
  if (!upstream.ok) {
    let upstreamError = {};
    try { upstreamError = (await upstream.json()).error || {}; } catch {}
    const code = upstreamError.code || upstreamError.type;
    if (upstream.status === 429 && (code === 'insufficient_quota' || code === 'credit_balance_exhausted')) {
      return json({ error: 'AI estimates are paused because this site’s API account has no credits remaining. Add credits in OpenAI Platform billing, then try again.' }, 503);
    }
    if (upstream.status === 401) return json({ error: 'The AI service key is invalid. Update the site’s API key.' }, 503);
    if (upstream.status === 429) return json({ error: 'The AI service is busy. Please wait a moment and try again.' }, 503);
    if (upstream.status === 403 || code === 'model_not_found') return json({ error: 'This API project cannot access the selected AI model. Check the project and model permissions.' }, 503);
    return json({ error: 'The AI service is unavailable right now. Please try again later.' }, 502);
  }
  let response;
  try { response = await upstream.json(); } catch { return json({ error: 'The AI response could not be read.' }, 502); }
  const answer = response.output?.flatMap(o => o.content || []).find(c => c.type === 'output_text')?.text;
  if (!answer) return json({ error: 'No usable estimate was returned. Try a clearer photo.' }, 502);
  let result;
  try { result = JSON.parse(answer); } catch { return json({ error: 'The estimate could not be read. Try again.' }, 502); }
  const valid = Array.isArray(result.items) && result.items.length > 0 && result.items.length <= 20 && result.items.every(i => typeof i.name === 'string' && i.name.length < 100 && Number.isFinite(i.grams) && i.grams >= 0 && i.grams <= 5000 && Number.isFinite(i.calories) && i.calories >= 0 && i.calories <= 10000) && Number.isFinite(result.total_grams) && result.total_grams > 0 && result.total_grams <= 10000 && Number.isFinite(result.total_calories) && result.total_calories >= 0 && result.total_calories <= 20000;
  if (!valid) return json({ error: 'The photo did not provide a reliable estimate. Try another angle or log the meal manually.' }, 422);
  return json({ items: result.items, total_grams: result.total_grams, total_calories: result.total_calories, notes: String(result.notes || '').slice(0, 500) });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/analyze-meal') {
      if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
      return analyzeMeal(request, env);
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    const asset = url.pathname === '/' || url.pathname === '/index.html' ? [html, 'text/html; charset=utf-8'] : url.pathname === '/styles.css' ? [css, 'text/css; charset=utf-8'] : url.pathname === '/app.js' ? [appJs, 'application/javascript; charset=utf-8'] : null;
    if (!asset) return new Response('Not found', { status: 404 });
    return new Response(request.method === 'HEAD' ? null : asset[0], { headers: { 'content-type': asset[1], 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' } });
  },
};
