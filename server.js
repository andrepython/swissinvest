/**
 * Minimal zero-dependency static file server.
 * Runs on Node.js 24+ (uses native ESM + node: protocol imports).
 *
 * Infomaniak / production: listens on process.env.PORT (or 3000 locally).
 * Serves every file under ./public, with sensible MIME types and caching.
 */

import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(__dirname, 'public');
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm':  'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.mjs':  'application/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map':  'application/json; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif':  'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico':  'image/x-icon',
  '.woff':  'font/woff',
  '.woff2': 'font/woff2',
  '.ttf':   'font/ttf',
  '.otf':   'font/otf',
  '.txt':   'text/plain; charset=utf-8',
  '.xml':   'application/xml; charset=utf-8',
  '.pdf':   'application/pdf',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...headers });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let pathname = decodeURIComponent(url.pathname);

    if (pathname.endsWith('/')) pathname += 'index.html';

    // Resolve & confine to PUBLIC_DIR (prevent path traversal).
    const safePath = normalize(join(PUBLIC_DIR, pathname));
    if (!safePath.startsWith(PUBLIC_DIR + sep) && safePath !== PUBLIC_DIR) {
      return send(res, 403, 'Forbidden');
    }

    let stats;
    try {
      stats = await stat(safePath);
    } catch {
      return send(res, 404, 'Not Found');
    }

    // If a directory was requested without trailing slash, fall back to its index.html.
    const finalPath = stats.isDirectory() ? join(safePath, 'index.html') : safePath;

    const data = await readFile(finalPath);
    const ext = extname(finalPath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';

    // Long cache for hashed/static assets, short cache for HTML.
    const cache = ext === '.html'
      ? 'no-cache'
      : 'public, max-age=31536000, immutable';

    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': data.length,
      'Cache-Control': cache,
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(data);
  } catch (err) {
    console.error('[server error]', err);
    send(res, 500, 'Internal Server Error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`xavier-new running on http://${HOST}:${PORT}`);
});
