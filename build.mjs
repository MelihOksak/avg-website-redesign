// Static build: data/*.yaml + templates/<variant>/ -> dist/<variant>/*.html
// Run with `npm run build` (or `npm start`, which also serves the result).
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { esc } from './templates/shared/helpers.mjs';
import * as S from './templates/shared/partials.mjs';
import * as A from './templates/a/pages.mjs';
import * as B from './templates/b/pages.mjs';
import * as C from './templates/c/pages.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const load = (f) => yaml.load(readFileSync(join(root, 'data', f), 'utf8'));
const site = load('site.yaml');
const pubs = load('publications.yaml');
const people = load('people.yaml');
const news = load('news.yaml');
const teaching = load('teaching.yaml');

// A missing group photo (e.g. in a fresh clone, where it is not committed) falls back to the placeholder.
if (people.group_photo && !existsSync(join(root, 'assets/media', people.group_photo.src))) delete people.group_photo;

// The public (Netlify) build says it is unofficial; the local preview does not.
if (process.env.PUBLIC_BUILD) site.public_note = 'Unofficial redesign demo. Not the official website of the Autonomous Vision Group or Koç University.';

// ---- refuse link schemes that could run script (javascript:, data:, vbscript:, …)
{
  const bad = [];
  const walk = (v, where) => {
    if (typeof v === 'string') {
      for (const m of v.matchAll(/\]\(([^)\s]+)\)/g)) if (!/^(https?:|mailto:|#|\.{0,2}\/|[\w.-]+(\.html)?$)/i.test(m[1])) bad.push(`${where}: ${m[1]}`);
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${where}[${i}]`));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) {
      if (k === 'url' && typeof x === 'string' && !/^(https?:|mailto:|#|[\w.-]+\.html(#[\w-]*)?$)/i.test(x)) bad.push(`${where}.${k}: ${x}`);
      walk(x, `${where}.${k}`);
    }
  };
  for (const f of readdirSync(join(root, 'data')).filter((f) => f.endsWith('.yaml'))) walk(yaml.load(readFileSync(join(root, 'data', f), 'utf8')), f);
  if (bad.length) { console.error('Unsafe or unexpected link URLs:\n  ' + bad.join('\n  ')); process.exit(1); }
}

// ---- validate data so a typo fails loudly instead of rendering a broken page
const problems = [];
const ids = new Set();
for (const [i, p] of pubs.entries()) {
  for (const k of ['id', 'title', 'authors', 'venue', 'year']) if (!p[k]) problems.push(`publications.yaml #${i + 1}: missing "${k}"`);
  if (ids.has(p.id)) problems.push(`publications.yaml: duplicate id "${p.id}"`);
  ids.add(p.id);
  if (p.section && !['main', 'workshop', 'preprint'].includes(p.section)) problems.push(`publications.yaml ${p.id}: section must be main|workshop|preprint`);
  for (const f of [p.media?.src, p.media?.poster].filter(Boolean))
    if (!existsSync(join(root, 'assets/media', f))) problems.push(`publications.yaml ${p.id}: media file not found: assets/media/${f}`);
}
for (const [i, n] of news.items.entries()) {
  if (!n.text) problems.push(`news.yaml item #${i + 1}: missing "text"`);
  if (!/^\d{4}(-\d{2})?$/.test(String(n.date))) problems.push(`news.yaml item #${i + 1}: date must be "YYYY" or "YYYY-MM"`);
}
if (problems.length) {
  console.error('Data problems:\n  ' + problems.join('\n  '));
  process.exit(1);
}

// small srcset variants for stills (made by scripts/media.sh)
for (const p of pubs) {
  if (p.media?.type === 'image') {
    const small = p.media.src.replace(/\.webp$/, '-400.webp');
    if (existsSync(join(root, 'assets/media', small))) p.media.small = small;
  }
}

// names to highlight in author lists
const memberNames = new Set([people.pi.name]);
for (const g of [people.students, people.alumni])
  for (const m of g.members) {
    memberNames.add(m.name);
    (m.aliases || []).forEach((a) => memberNames.add(a));
  }

const ctx = { site, pubs, people, news, teaching, memberNames };
const variants = { a: A, b: B, c: C };

const pages = [
  { page: 'index', title: '', render: (V) => V.home(ctx) },
  { page: 'research', title: 'Research', render: (V) => V.research(ctx) },
  { page: 'people', title: 'People', render: () => S.peoplePage(ctx) },
  { page: 'news', title: 'News', render: () => S.newsPage(ctx) },
  { page: 'join', title: 'Join us', render: () => S.joinPage(ctx) },
  { page: 'ensure', title: 'ENSURE (ERC)', render: () => S.ensurePage(ctx) },
  { page: 'teaching', title: 'Teaching', render: () => S.teachingPage(ctx) },
  { page: 'teaching-cvad', title: 'COMP423/523', render: () => S.cvadPage(ctx) },
];

const dist = join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

// assets: fonts, media (web-ready only), css, js
cpSync(join(root, 'assets'), join(dist, 'assets'), { recursive: true, filter: (src) => !src.includes(`${join('media', 'raw')}`) && !src.endsWith('sources.tsv') });
mkdirSync(join(dist, 'assets/css'), { recursive: true });
cpSync(join(root, 'templates/shared/base.css'), join(dist, 'assets/css/base.css'));
for (const k of Object.keys(variants)) cpSync(join(root, `templates/${k}/style.css`), join(dist, `assets/css/${k}.css`));
mkdirSync(join(dist, 'assets/js'), { recursive: true });
cpSync(join(root, 'templates/shared/site.js'), join(dist, 'assets/js/site.js'));

let count = 0;
for (const [key, V] of Object.entries(variants)) {
  const variant = S.VARIANTS[key];
  mkdirSync(join(dist, key), { recursive: true });
  for (const p of pages) {
    const html = S.layout({ site, variant, page: p.page, title: p.title, body: p.render(V) });
    writeFileSync(join(dist, key, `${p.page}.html`), html);
    count++;
  }
}

// comparison index
const cmp = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>AVG redesign: compare variants</title><meta name="robots" content="noindex">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/css/base.css"><link rel="stylesheet" href="assets/css/compare.css">
</head><body class="compare">
<header class="wrap cmp-head">
  <p class="meta">Unofficial redesign demo · not affiliated with Koç University</p>
  <h1 class="stacked cmp-title"><span>AVG website</span><span>three variants</span></h1>
  <p class="cmp-lede">Each variant is built from the same data files (<code>data/*.yaml</code>) with the same type, colour and spacing tokens. They differ in how far they push one dimension of the reference's design.</p>
  <div class="cmp-controls" role="group" aria-label="Preview">
    <label>Page <select id="cmp-page">${pages.map((p) => `<option value="${p.page}">${esc(p.title || 'Home')}</option>`).join('')}</select></label>
    <label>Width <select id="cmp-width"><option value="1440">Desktop · 1440</option><option value="390">Mobile · 390</option></select></label>
  </div>
</header>
<main class="cmp-grid">
${Object.values(S.VARIANTS)
  .map(
    (v) => `<section class="cmp-col" aria-labelledby="cmp-${v.key}">
  <h2 id="cmp-${v.key}" class="cmp-name"><a href="${v.key}/index.html">${esc(v.name)}</a></h2>
  <p class="cmp-blurb">${esc(v.blurb)}</p>
  <div class="cmp-frame"><iframe title="${esc(v.name)} preview" src="${v.key}/index.html" loading="lazy" data-variant="${v.key}"></iframe></div>
  <p class="link-row"><a href="${v.key}/index.html">Open</a><a href="${v.key}/research.html">Research</a><a href="${v.key}/people.html">People</a></p>
</section>`
  )
  .join('\n')}
</main>
<script src="assets/js/compare.js" defer></script>
</body></html>`;
writeFileSync(join(dist, 'index.html'), cmp);
cpSync(join(root, 'templates/shared/compare.css'), join(dist, 'assets/css/compare.css'));
cpSync(join(root, 'templates/shared/compare.js'), join(dist, 'assets/js/compare.js'));
cpSync(join(root, 'netlify/_headers'), join(dist, '_headers')); // security headers for the public deploy

console.log(`Built ${count} pages (${Object.keys(variants).length} variants) + comparison page -> dist/`);
