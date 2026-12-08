import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const [template, html, css, appJs] = await Promise.all([
  readFile(resolve(root, 'worker/index.js'), 'utf8'),
  readFile(resolve(root, 'dist/index.html'), 'utf8'),
  readFile(resolve(root, 'dist/styles.css'), 'utf8'),
  readFile(resolve(root, 'dist/app.js'), 'utf8'),
]);
const out = template.replace('__HTML__', JSON.stringify(html)).replace('__CSS__', JSON.stringify(css)).replace('__APP_JS__', JSON.stringify(appJs));
await mkdir(resolve(root, 'dist/server'), { recursive: true });
await writeFile(resolve(root, 'dist/server/index.js'), out, 'utf8');
console.log('Built dist/server/index.js');
