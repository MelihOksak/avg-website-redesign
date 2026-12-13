// AVG site admin — a local-only editor for data/*.yaml.
//   npm run admin   →  http://localhost:4000
// Binds to 127.0.0.1 only. Every API call needs the per-run token that is embedded
// in the admin page, and the Host header must be localhost (blocks other websites
// and DNS-rebinding from driving the API through your browser).
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync, createReadStream, statSync, readdirSync } from 'node:fs';
import { join, extname, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import yaml from 'js-yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.ADMIN_PORT || 4000);
const TOKEN = randomBytes(18).toString('hex');
const DATA = join(root, 'data');
const HISTORY = join(DATA, '.history');
const MEDIA = join(root, 'assets/media');

// which YAML files the tool may edit, and how compact to dump them
const FILES = {
  publications: { file: 'publications.yaml', flowLevel: 2 },
  people: { file: 'people.yaml', flowLevel: 4 },
  news: { file: 'news.yaml', flowLevel: 3 },
  site: { file: 'site.yaml', flowLevel: 2 },
  teaching: { file: 'teaching.yaml', flowLevel: 3 },
  inbox: { file: 'inbox.yaml', flowLevel: 4 },
};

const run = (cmd, args, opts = {}) =>
  new Promise((res) => execFile(cmd, args, { cwd: root, maxBuffer: 1 << 24, ...opts }, (err, stdout, stderr) => res({ ok: !err, stdout: String(stdout), stderr: String(stderr || err?.message || '') })));

function readYaml(name) {
  return yaml.load(readFileSync(join(DATA, FILES[name].file), 'utf8'));
}
function headerOf(text) {
  const lines = text.split('\n');
  const head = [];
  for (const l of lines) { if (l.startsWith('#') || (l.trim() === '' && head.length)) head.push(l); else break; }
  while (head.length && head.at(-1).trim() === '') head.pop();
  return head.length ? head.join('\n') + '\n\n' : '';
}
function writeYaml(name, data) {
  const path = join(DATA, FILES[name].file);
  const old = readFileSync(path, 'utf8');
  mkdirSync(HISTORY, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  copyFileSync(path, join(HISTORY, `${FILES[name].file.replace('.yaml', '')}.${stamp}.yaml`));
  let body = yaml.dump(data, { lineWidth: -1, flowLevel: FILES[name].flowLevel, noRefs: true, quotingType: '"' });
  if (name === 'publications') body = body.replace(/\n- id: /g, '\n\n- id: '); // blank line between papers
  writeFileSync(path, headerOf(old) + body);
}

// ---------- validation (mirrors build.mjs, but returns messages) ----------
function validate(name, data) {
  const errs = [];
  if (name === 'publications') {
    if (!Array.isArray(data)) return ['publications must be a list'];
    const ids = new Set();
    data.forEach((p, i) => {
      const at = `#${i + 1} ${p?.title ? '“' + String(p.title).slice(0, 40) + '…”' : ''}`;
      for (const k of ['id', 'title', 'venue', 'year']) if (!p?.[k]) errs.push(`${at}: “${k}” is required`);
      if (!Array.isArray(p.authors) || !p.authors.length) errs.push(`${at}: at least one author is required`);
      if (p.id && !/^[a-z0-9-]+$/.test(p.id)) errs.push(`${at}: id may only contain a-z, 0-9 and -`);
      if (ids.has(p.id)) errs.push(`${at}: duplicate id “${p.id}”`);
      ids.add(p.id);
      if (p.year && !/^\d{4}$/.test(String(p.year))) errs.push(`${at}: year must be 4 digits`);
      (p.links || []).forEach((l) => { if (!l.label || !/^(https?:|mailto:|[a-z0-9-]+\.html)/.test(l.url || '')) errs.push(`${at}: link “${l.label || '?'}” needs a label and an http(s) URL`); });
      for (const f of [p.media?.src, p.media?.poster].filter(Boolean)) if (!existsSync(join(MEDIA, f))) errs.push(`${at}: media file not found: ${f}`);
    });
  }
  if (name === 'news') {
    (data.items || []).forEach((n, i) => {
      if (!n.text) errs.push(`news #${i + 1}: text is required`);
      if (!/^\d{4}(-\d{2})?$/.test(String(n.date))) errs.push(`news #${i + 1}: date must be YYYY or YYYY-MM`);
    });
  }
  if (name === 'people') {
    for (const g of ['students', 'alumni']) (data[g]?.members || []).forEach((m, i) => { if (!m.name) errs.push(`${g} #${i + 1}: name is required`); });
    for (const m of [data.pi, ...(data.students?.members || [])]) if (m?.photo && !existsSync(join(MEDIA, 'people', m.photo))) errs.push(`${m.name}: photo not found: people/${m.photo}`);
  }
  return errs;
}

// ---------- arXiv lookup ----------
async function arxivLookup(q) {
  const id = (q.match(/(\d{4}\.\d{4,5})(v\d+)?/) || [])[1];
  const url = id
    ? `https://export.arxiv.org/api/query?id_list=${id}`
    : `https://export.arxiv.org/api/query?max_results=5&search_query=${encodeURIComponent('ti:"' + q.replace(/"/g, '') + '"')}`;
  const xml = await (await fetch(url, { headers: { 'user-agent': 'avg-site-admin/0.1 (local tool)' } })).text();
  const entries = xml.split('<entry>').slice(1).map((e) => {
    const tag = (t) => (e.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)) || [])[1]?.replace(/\s+/g, ' ').trim();
    const arxivId = (tag('id') || '').split('/abs/')[1]?.replace(/v\d+$/, '');
    const comment = tag('arxiv:comment') || '';
    const authors = [...e.matchAll(/<name>([^<]+)<\/name>/g)].map((m) => m[1].trim());
    const urls = [...comment.matchAll(/https?:\/\/[^\s,;)]+/g)].map((m) => m[0].replace(/[.]$/, ''));
    const venueMatch = comment.match(/\b(CVPR|ICCV|ECCV|NeurIPS|ICLR|ICML|BMVC|WACV|ACCV|3DV|TPAMI|IJCV|CoRL|RSS|ICRA|IROS|AAAI|VISAPP|IV)\b[^\d]{0,3}(\d{4})?/);
    const published = tag('published') || '';
    const year = Number(venueMatch?.[2] || published.slice(0, 4));
    const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
    const title = decode(tag('title') || '');
    const links = [{ label: 'Paper', url: `https://arxiv.org/abs/${arxivId}` }];
    for (const u of urls) links.push({ label: /github\.com/.test(u) ? 'Code' : 'Project Page', url: u });
    return {
      arxivId, comment, summary: decode(tag('summary') || ''),
      suggested: {
        id: title.split(/[:\s]/)[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || arxivId.replace('.', '-'),
        title, authors, venue: venueMatch ? `${venueMatch[1]} ${year}` : 'Preprint', year,
        ...(venueMatch ? {} : { section: 'preprint' }), links,
      },
    };
  });
  return entries;
}

// ---------- media upload → web-ready files ----------
const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'media';
async function processMedia(buf, filename, kind, name) {
  const ext = extname(filename).toLowerCase();
  const base = slug(name || filename.replace(ext, ''));
  mkdirSync(join(MEDIA, 'raw'), { recursive: true });
  const raw = join(MEDIA, 'raw', `${base}${ext}`);
  writeFileSync(raw, buf);
  const tmp = join(MEDIA, 'raw', `.${base}.png`);
  if (kind === 'person') {
    mkdirSync(join(MEDIA, 'people'), { recursive: true });
    let r = await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, '-frames:v', '1', '-vf', "crop='min(iw,ih)':'min(iw,ih)':(iw-min(iw\\,ih))/2:0,scale=480:480", tmp]);
    if (!r.ok) return { error: 'ffmpeg failed: ' + r.stderr };
    r = await run('cwebp', ['-quiet', '-q', '80', tmp, '-o', join(MEDIA, 'people', `${base}.webp`)]);
    return r.ok ? { photo: `${base}.webp` } : { error: 'cwebp failed: ' + r.stderr };
  }
  if (['.gif', '.mp4', '.mov', '.webm', '.mkv'].includes(ext)) {
    let r = await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, '-t', '12', '-an', '-vf', "scale='min(720,iw)':-2:flags=lanczos,scale=trunc(iw/2)*2:trunc(ih/2)*2", '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '27', '-movflags', '+faststart', join(MEDIA, `${base}.mp4`)]);
    if (!r.ok) return { error: 'ffmpeg failed: ' + r.stderr };
    r = await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', join(MEDIA, `${base}.mp4`), '-vf', 'select=eq(n\\,6)', '-frames:v', '1', tmp]);
    if (r.ok) r = await run('cwebp', ['-quiet', '-q', '78', tmp, '-o', join(MEDIA, `${base}.webp`)]);
    return r.ok ? { media: { type: 'video', src: `${base}.mp4`, poster: `${base}.webp` } } : { error: 'poster failed: ' + r.stderr };
  }
  if (['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
    for (const [w, out] of [[1200, `${base}.webp`], [400, `${base}-400.webp`]]) {
      let r = await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, '-vf', `scale='min(${w},iw)':-2`, tmp]);
      if (r.ok) r = await run('cwebp', ['-quiet', '-q', '82', tmp, '-o', join(MEDIA, out)]);
      if (!r.ok) return { error: 'image conversion failed: ' + r.stderr };
    }
    return { media: { type: 'image', src: `${base}.webp` } };
  }
  return { error: `unsupported file type ${ext} (use gif, mp4, mov, webm, png, jpg or webp)` };
}

// ---------- http ----------
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
function sendFile(res, file) {
  let st; try { st = statSync(file); } catch { res.writeHead(404).end('not found'); return; }
  if (st.isDirectory()) return sendFile(res, join(file, 'index.html'));
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  createReadStream(file).pipe(res);
}
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
const body = (req, limit = 80 << 20) => new Promise((res, rej) => { const c = []; let n = 0; req.on('data', (d) => { n += d.length; if (n > limit) { rej(new Error('too large')); req.destroy(); } else c.push(d); }); req.on('end', () => res(Buffer.concat(c))); });

let building = null;
async function rebuild() {
  if (building) return building;
  building = run(process.execPath, ['build.mjs']).finally(() => setTimeout(() => (building = null), 0));
  return building;
}

createServer(async (req, res) => {
  const host = (req.headers.host || '').split(':')[0];
  if (!['localhost', '127.0.0.1'].includes(host)) { res.writeHead(403).end('forbidden host'); return; }
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;

  if (!p.startsWith('/api/')) {
    if (p === '/' || p === '/index.html') {
      const html = readFileSync(join(root, 'admin/ui/index.html'), 'utf8').replace('%%TOKEN%%', TOKEN);
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY' }); res.end(html); return;
    }
    // static: admin UI, shared site assets (fonts/media/css), and the built site for preview
    const map = [['/ui/', 'admin/ui/'], ['/assets/', 'assets/'], ['/site/', 'dist/']];
    for (const [pre, dir] of map) if (p.startsWith(pre)) {
      const file = normalize(join(root, dir, decodeURIComponent(p.slice(pre.length))));
      if (!file.startsWith(join(root, dir))) { res.writeHead(403).end(); return; }
      if (pre === '/assets/' && p === '/assets/css/base.css') return sendFile(res, join(root, 'templates/shared/base.css'));
      return sendFile(res, file);
    }
    res.writeHead(404).end('not found'); return;
  }

  if (req.headers['x-admin-token'] !== TOKEN) return json(res, 401, { error: 'missing or wrong admin token — reload the page' });
  try {
    if (req.method === 'GET' && p === '/api/data') {
      const out = {};
      for (const k of Object.keys(FILES)) out[k] = readYaml(k);
      out.versions = Object.fromEntries(Object.entries(FILES).map(([k, v]) => [k, statSync(join(DATA, v.file)).mtimeMs]));
      out.mediaFiles = readdirSync(MEDIA).filter((f) => /\.(mp4|webp)$/.test(f) && !/-400\.webp$/.test(f));
      out.peopleFiles = existsSync(join(MEDIA, 'people')) ? readdirSync(join(MEDIA, 'people')) : [];
      return json(res, 200, out);
    }
    const save = p.match(/^\/api\/save\/(\w+)$/);
    if (req.method === 'PUT' && save && FILES[save[1]]) {
      const data = JSON.parse((await body(req)).toString('utf8'));
      const cur = statSync(join(DATA, FILES[save[1]].file)).mtimeMs;
      if (req.headers['x-base-version'] && Number(req.headers['x-base-version']) !== cur)
        return json(res, 409, { error: `${FILES[save[1]].file} was changed elsewhere since this page loaded. Reload the page (your unsaved edit will be lost) and try again.` });
      const errs = validate(save[1], data);
      if (errs.length) return json(res, 422, { errors: errs });
      writeYaml(save[1], data);
      const b = save[1] === 'inbox' ? { ok: true, stdout: '' } : await rebuild();
      return json(res, 200, { saved: FILES[save[1]].file, version: statSync(join(DATA, FILES[save[1]].file)).mtimeMs, build: b });
    }
    if (req.method === 'POST' && p === '/api/build') return json(res, 200, { build: await rebuild() });
    if (req.method === 'GET' && p === '/api/arxiv') return json(res, 200, { results: await arxivLookup(url.searchParams.get('q') || '') });
    if (req.method === 'POST' && p === '/api/upload') {
      const buf = await body(req);
      const r = await processMedia(buf, decodeURIComponent(req.headers['x-filename'] || 'upload.bin'), url.searchParams.get('kind'), url.searchParams.get('name'));
      return json(res, r.error ? 422 : 200, r);
    }
    if (req.method === 'GET' && p === '/api/history') return json(res, 200, { files: existsSync(HISTORY) ? readdirSync(HISTORY).sort().reverse().slice(0, 50) : [] });
    json(res, 404, { error: 'unknown endpoint' });
  } catch (e) {
    json(res, 500, { error: String(e.message || e) });
  }
}).listen(PORT, '127.0.0.1', async () => {
  const b = await rebuild();
  console.log(`\n  AVG site admin → http://localhost:${PORT}/\n  (local only · edits data/*.yaml · backups in data/.history/)${b.ok ? '' : '\n  ⚠ initial build failed:\n' + b.stderr}\n`);
});
