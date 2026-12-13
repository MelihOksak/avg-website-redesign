// Tiny static server for dist/ (no dependencies). PORT=8080 by default.
import { createServer } from 'node:http';
import { createReadStream, statSync, readFileSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { createGzip } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const port = Number(process.env.PORT || 8080);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.json': 'application/json' };

// Apply dist/_headers (the Netlify security headers) so local preview matches the deploy.
// Cache-Control is skipped: locally everything revalidates.
function netlifyHeaders(path) {
  let rules = [], cur = null;
  try {
    for (const line of readFileSync(join(root, '_headers'), 'utf8').split('\n')) {
      if (!line.trim() || line.trim().startsWith('#')) continue;
      if (!/^\s/.test(line)) rules.push((cur = { pattern: line.trim(), headers: {} }));
      else if (cur) { const i = line.indexOf(':'); cur.headers[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
    }
  } catch { return {}; }
  const out = {};
  for (const r of rules) if (new RegExp('^' + r.pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$').test(path)) Object.assign(out, r.headers);
  delete out['Cache-Control'];
  return out;
}

createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  for (const [k, v] of Object.entries(netlifyHeaders(path))) res.setHeader(k, v);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(root, path));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  let st;
  try { st = statSync(file); } catch { res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
  if (st.isDirectory()) { res.writeHead(302, { location: path + '/' }).end(); return; }
  const type = types[extname(file)] || 'application/octet-stream';
  const cache = 'no-cache'; // local preview: always revalidate (media files get replaced under the same name)
  const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
  if (range) { // videos need byte ranges in Safari
    const start = Number(range[1] || 0), end = range[2] ? Number(range[2]) : st.size - 1;
    res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${start}-${end}/${st.size}`, 'accept-ranges': 'bytes', 'content-length': end - start + 1, 'cache-control': cache });
    createReadStream(file, { start, end }).pipe(res);
    return;
  }
  if (/\.(html|css|js|svg|json)$/.test(file) && /gzip/.test(req.headers['accept-encoding'] || '')) {
    res.writeHead(200, { 'content-type': type, 'content-encoding': 'gzip', vary: 'accept-encoding', 'cache-control': cache });
    createReadStream(file).pipe(createGzip()).pipe(res);
    return;
  }
  res.writeHead(200, { 'content-type': type, 'content-length': st.size, 'accept-ranges': 'bytes', 'cache-control': cache });
  createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`\n  AVG redesign demo → http://localhost:${port}/\n  (A: /a/  B: /b/  C: /c/)  Ctrl+C to stop\n`));
