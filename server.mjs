import http from 'http';
import path from 'path';
import { promises as fs } from 'fs';

const root = path.resolve(process.cwd(), 'dist-bundle');
const port = process.env.PORT || 5000;

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

async function serveFile(filePath, res) {
  try {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath);
    const headers = { 'Content-Type': mime[ext] || 'application/octet-stream' };
    // Disable caching for JS/JSON/MAP to help force reload flows
    if (ext === '.js' || ext === '.mjs' || ext === '.json' || ext === '.map') {
      headers['Cache-Control'] = 'no-store';
      headers['Pragma'] = 'no-cache';
    }
    res.writeHead(200, headers);
    res.end(data);
  } catch (e) {
    res.writeHead(404);
    res.end('Not Found');
  }
}

const server = http.createServer(async (req, res) => {
  try {
    // Normalize and prevent path traversal
    const url = new URL(req.url, `http://${req.headers.host}`);
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const filePath = path.join(root, p);
    if (!filePath.startsWith(root)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    let exists = false;
    try { await fs.access(filePath); exists = true; } catch {}
    if (exists) return serveFile(filePath, res);
    // SPA fallback to host index.html
    return serveFile(path.join(root, 'index.html'), res);
  } catch (e) {
    res.writeHead(500);
    res.end('Server error');
  }
});

server.listen(port, () => {
  console.log(`Serving dist-bundle at http://localhost:${port}`);
});
