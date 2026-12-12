import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config.js';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const root = path.resolve(config.publicDir);

async function serve(res, urlPath) {
  const rel = urlPath === '/' ? 'index.html' : decodeURIComponent(urlPath).replace(/^\/+/, '');
  const target = path.resolve(root, rel);
  if (!target.startsWith(root + path.sep) && target !== root) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  try {
    const data = await fs.readFile(target);
    res.writeHead(200, {
      'content-type': MIME[path.extname(target).toLowerCase()] || 'application/octet-stream',
      'content-length': data.length,
      'cache-control': 'no-cache',
    });
    res.end(data);
  } catch {
    try {
      const fallback = await fs.readFile(path.join(root, '404.html'));
      res.writeHead(404, {
        'content-type': 'text/html; charset=utf-8',
        'content-length': fallback.length,
        'cache-control': 'no-cache',
      });
      res.end(fallback);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    }
  }
}

const server = http.createServer((req, res) => {
  const startedAt = Date.now();
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  res.on('finish', () => {
    console.log(`[frontend] ${req.method} ${url.pathname} ${res.statusCode} ${Date.now() - startedAt}ms`);
  });
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed');
    return;
  }
  serve(res, url.pathname);
});

server.listen(config.frontendPort, '127.0.0.1', () => {
  console.log(`NTU frontend: http://127.0.0.1:${config.frontendPort}`);
  console.log(`API: http://127.0.0.1:${config.port}`);
});
