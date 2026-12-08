import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import './build.mjs';

const workerPath = resolve(import.meta.dirname, '../dist/server/index.js');
const { default: worker } = await import(pathToFileURL(workerPath).href);
const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

const server = createServer(async (incoming, outgoing) => {
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of incoming) {
      size += chunk.length;
      if (size > 3_000_000) {
        outgoing.writeHead(413, { 'content-type': 'text/plain; charset=utf-8' });
        outgoing.end('Request is too large.');
        return;
      }
      chunks.push(chunk);
    }
    const host = incoming.headers.host || `127.0.0.1:${port}`;
    const url = new URL(incoming.url || '/', `http://${host}`);
    const request = new Request(url, {
      method: incoming.method,
      headers: incoming.headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    });
    const response = await worker.fetch(request, {
      OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
    });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    if (!outgoing.headersSent) outgoing.writeHead(500);
    outgoing.end('Internal server error.');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Nourish Day is running at http://127.0.0.1:${port}`);
});
