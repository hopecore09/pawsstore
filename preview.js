const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const types = { '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.html': 'text/html' };
http.createServer((req, res) => {
  let url;
  try { url = new URL(req.url, 'http://localhost'); } catch { return res.writeHead(400).end(); }
  const file = url.pathname === '/' ? '/index.html' : url.pathname;
  const allowed = /^\/(?:index|enter|register|cart|product)\.html$|^\/(?:js|css|assets)\/[\w/().-]+\.(?:css|js|svg|jpg)$/;
  if (!allowed.test(file) || file.includes('..')) return res.writeHead(404).end();
  fs.readFile(path.join(__dirname, file), (err, body) => {
    if (err) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] + '; charset=utf-8' });
    res.end(body);
  });
}).listen(5500, '127.0.0.1', () => console.log('PawsStore http://127.0.0.1:5500'));
