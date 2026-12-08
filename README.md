# Nourish Day

An English-language food diary and meal planner for everyday weight management. Users can set a goal, record meals with photos, view progress, and plan meals ahead. The optional AI meal helper estimates visible foods, approximate grams, and calories from a photo. Users should review its estimates before saving them.

## What is included

- Responsive browser interface in `dist/index.html`, `dist/styles.css`, and `dist/app.js`
- Server-side AI photo analysis in `worker/index.js`
- Build script in `scripts/build.mjs` that bundles the interface into a Cloudflare Worker entry point

The interface can be opened directly from `dist/index.html` for a local preview. Photo analysis requires the Worker and an OpenAI API key. Run `node scripts/build.mjs` to generate `dist/server/index.js` for a Worker deployment. Set `OPENAI_API_KEY` as a server-side secret in the deployment environment; see `.env.example` for the variable name. Never put a real key in browser code or commit it to Git.

## Data and limitations

This version stores profiles, diary entries, and meal photos in the browser on the user's device. It has no account system or cloud sync. When a user presses **Estimate this meal**, the photo is sent to the site's Worker and then to the OpenAI API for analysis. AI estimates can be inaccurate, especially for portions, oils, and sauces. The app provides general wellness information, not medical advice.

The API account needs available credits for AI estimates. Manual meal logging remains available if the AI service is unavailable.

## License

The code in this repository is available under the [MIT License](LICENSE). User meal photos, site-specific deployment settings, private keys, and locally generated preview images are excluded from this public source package.
