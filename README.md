# Nourish Day

An English-language food diary and meal planner for everyday weight management. Users can set a goal, record meals with photos, view progress, and plan meals ahead. The optional AI meal helper estimates visible foods, approximate grams, and calories from a photo. Users should review its estimates before saving them.

## What is included

- Responsive browser interface in `dist/index.html`, `dist/styles.css`, and `dist/app.js`
- Server-side AI photo analysis in `worker/index.js`
- Build script in `scripts/build.mjs` that bundles the interface into a Cloudflare Worker entry point

## Run locally

Install Node.js 20 or newer. No package installation is needed.

```sh
npm start
```

Open `http://127.0.0.1:3000`. The start command builds the Worker and serves the complete site locally. Manual meal logging works without an API key. To enable photo estimates, set `OPENAI_API_KEY` in the server environment before starting; see `.env.example` for the variable name. Never put a real key in browser code or commit it to Git.

`npm run build` generates `dist/server/index.js` for a Worker deployment. The generated file is ignored by Git. The interface can also be opened from `dist/index.html` for a static preview, but the AI endpoint needs the Worker/server.

## Data and limitations

This version stores profiles, diary entries, and meal photos in the browser on the user's device. It has no account system or cloud sync. When a user presses **Estimate this meal**, the photo is sent to the site's Worker and then to the OpenAI API for analysis. AI estimates can be inaccurate, especially for portions, oils, and sauces. The app provides general wellness information, not medical advice.

The API account needs available credits for AI estimates. Manual meal logging remains available if the AI service is unavailable.

## License

The code in this repository is available under the [MIT License](LICENSE). User meal photos, site-specific deployment settings, private keys, and locally generated preview images are excluded from this public source package.
