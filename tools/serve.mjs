// Preview the built site the way GitHub Pages serves it:  npm start  ->  http://localhost:8080
// Read-only, this machine only. PORT changes the port.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 8080);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
};

function resolve(urlPath) {
  let rel;
  try { rel = decodeURIComponent(urlPath.split('?')[0]); } catch { return null; }
  const file = path.resolve(ROOT, '.' + rel);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return null;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    const index = path.join(file, 'index.html');
    return fs.existsSync(index) ? index : null;
  }
  return fs.existsSync(file) ? file : null;
}

http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const dir = path.resolve(ROOT, '.' + pathname);
  if (!pathname.endsWith('/') && fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
    res.writeHead(301, { Location: pathname + '/' });
    res.end();
    return;
  }
  const file = resolve(pathname);
  if (!file) {
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    res.end(fs.readFileSync(path.join(ROOT, '404.html')));
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(fs.readFileSync(file));
}).listen(PORT, 'localhost', () => console.log(`JS SPEC // SERVICES preview: http://localhost:${PORT}  (Ctrl+C to stop)`));
