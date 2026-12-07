'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, '..', 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

async function proxy(target) {
  if (!/^https?:\/\//i.test(target || '')) throw new Error('Only http(s) URLs are supported.');
  const r = await fetch(target, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (compatible; Acto)', accept: 'text/html,*/*' }, signal: AbortSignal.timeout(15000) });
  const ct = r.headers.get('content-type') || '';
  if (ct && !/html|xml/i.test(ct)) throw new Error('That URL did not return an HTML page (' + ct + ').');
  let html = await r.text();
  const base = '<base href="' + r.url.replace(/"/g, '&quot;') + '">';
  html = html.replace(/<base\b[^>]*>/gi, '').replace(/<meta[^>]+http-equiv=["']?content-security-policy[^>]*>/gi, '');
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, m => m + base) : base + html;
}

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/proxy') {
    try {
      const html = await proxy(u.searchParams.get('url'));
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(html);
    } catch (e) {
      res.writeHead(502, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }
  const file = u.pathname === '/analyzer.js' ? path.join(__dirname, 'analyzer.js') : path.join(PUB, path.normalize(u.pathname === '/' ? '/index.html' : u.pathname));
  if (!file.startsWith(PUB) && file !== path.join(__dirname, 'analyzer.js')) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`Acto running at http://localhost:${PORT}`));
