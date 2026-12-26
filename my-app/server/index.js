/* Production server: the built site from dist/, plus the shared countdown. No packages needed. */
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createLaunch } from './launch.js';

const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

// The site is small, so it is read once at the start. Only these exact addresses can ever be served.
const files = new Map();
for (const entry of readdirSync(DIST, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const full = join(entry.parentPath, entry.name);
  const address = full.slice(DIST.length).split(sep).join('/');
  const type = TYPES[extname(entry.name)] || 'application/octet-stream';
  const body = readFileSync(full);
  const file = {
    body,
    gzip: /text|json|svg/.test(type) ? gzipSync(body) : null,
    type,
    cache: address.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : address.endsWith('.html') ? 'no-cache' : 'public, max-age=3600',
  };
  files.set(address, file);
  if (entry.name === 'index.html') {
    const folder = address.slice(0, -'index.html'.length); // "/" or "/trailer/"
    files.set(folder, file);
    if (folder !== '/') files.set(folder.slice(0, -1), file);
  }
}

const launch = createLaunch();

const server = createServer((req, res) => {
  if (launch(req, res)) return;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end();
    return;
  }
  let address = req.url.split('?')[0];
  try {
    address = decodeURIComponent(address);
  } catch {
    // leave it as it is: it won't match any file
  }
  const file = files.get(address);
  if (!file) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Page not found');
    return;
  }
  const zip = file.gzip && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  const body = zip ? file.gzip : file.body;
  res.writeHead(200, {
    'Content-Type': file.type,
    'Content-Length': body.length,
    'Cache-Control': file.cache,
    'X-Content-Type-Options': 'nosniff',
    ...(file.gzip && { Vary: 'Accept-Encoding' }),
    ...(zip && { 'Content-Encoding': 'gzip' }),
  });
  res.end(req.method === 'HEAD' ? undefined : body);
});

server.listen(PORT, () => console.log(`Surabhi launch on port ${PORT}`));
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    server.closeAllConnections();
  });
}
