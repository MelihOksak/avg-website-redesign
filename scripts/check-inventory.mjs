// Verifies that no content was lost:
//  1. every publication title/author/venue/link, person, news text and link,
//     position and teaching item from data/*.yaml appears in each variant's HTML;
//  2. every external link captured from the ORIGINAL site (research/raw/md-*.md)
//     appears in the built site (internal mysite links are remapped to new pages).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import yaml from 'js-yaml';

const load = (f) => yaml.load(readFileSync(`data/${f}`, 'utf8'));
const archived = existsSync('data/publications-archive.yaml') ? load('publications-archive.yaml') : [];
const archivedUrls = new Set(archived.flatMap((p) => (p.links || []).map((l) => l.url)));
const pubs = load('publications.yaml'), people = load('people.yaml'), news = load('news.yaml'), site = load('site.yaml'), teaching = load('teaching.yaml');
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const plain = (md) => md.replace(/\[([^\[\]]*(?:\[[^\]]*\][^\[\]]*)*)\]\(([^)\s]+)\)/g, '$1').replace(/\*\*?/g, '').replace(/ {2}\n/g, ' ');
const urls = (md) => [...md.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]);

let failures = 0;
const variants = ['a', 'b', 'c'];
for (const v of variants) {
  const html = Object.fromEntries(readdirSync(`dist/${v}`).map((f) => [f, readFileSync(`dist/${v}/${f}`, 'utf8')]));
  const text = (f) => decode(html[f].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ');
  const hrefs = (f) => new Set([...html[f].matchAll(/href="([^"]+)"/g)].map((m) => decode(m[1])));
  const expect = (file, needle, what, kind = 'text') => {
    const hay = kind === 'text' ? text(file) : null;
    const ok = kind === 'text' ? hay.includes(needle.replace(/\s+/g, ' ')) : hrefs(file).has(needle);
    if (!ok) { failures++; console.log(`✗ [${v}] ${file}: missing ${what}: ${needle.slice(0, 90)}`); }
  };
  for (const p of pubs) {
    expect('research.html', p.title, 'paper title');
    expect('research.html', p.venue, `venue of ${p.id}`);
    for (const a of p.authors) expect('research.html', a, `author of ${p.id}`);
    for (const l of p.links || []) expect('research.html', l.url, `${l.label} link of ${p.id}`, 'href');
  }
  for (const m of [people.pi, ...people.students.members, ...people.alumni.members]) {
    expect('people.html', m.name, 'person');
    if (m.now) expect('people.html', m.now, `${m.name} position`);
    if (m.affiliation) expect('people.html', m.affiliation, `${m.name} affiliation`);
    for (const l of m.links || []) expect('people.html', l.url, `${m.name} link`, 'href');
  }
  for (const b of people.pi.bio) expect('people.html', plain(b), 'PI bio');
  for (const n of news.items) {
    expect('news.html', plain(n.text), 'news item');
    for (const u of urls(n.text)) expect('news.html', u, 'news link', 'href');
  }
  for (const s of site.positions.skills) expect('join.html', s, 'skill');
  expect('join.html', plain(site.positions.apply), 'how to apply');
  expect('ensure.html', site.ensure.announcement, 'ENSURE announcement');
  for (const c of teaching.courses) expect('teaching.html', c.title, 'course');
  for (const l of teaching.cvad.lectures) for (const u of [...urls(l.title), ...(l.readings || []).flatMap(urls)]) expect('teaching-cvad.html', u, 'lecture link', 'href');
  for (const d of teaching.cvad.description) expect('teaching-cvad.html', d, 'course description');
}

// 2. original-site links
const all = new Set();
for (const v of variants) for (const f of readdirSync(`dist/${v}`)) for (const m of readFileSync(`dist/${v}/${f}`, 'utf8').matchAll(/href="([^"]+)"/g)) all.add(decode(m[1]));
const norm = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const allNorm = new Set([...all].map(norm));
let orig = 0, archivedLinks = 0;
for (const f of readdirSync('research/raw').filter((f) => f.startsWith('md-'))) {
  for (const u of urls(readFileSync(`research/raw/${f}`, 'utf8'))) {
    if (u === '#' || /mysite\.ku\.edu\.tr\/fguney/.test(u)) continue; // broken '#' link in source; internal pages, remapped
    if (/\.(png|jpe?g|svg)$/i.test(u) && !/poster/.test(u)) continue; // images (logos/portraits) handled in TODO-media
    if (/scholar_logo/i.test(u)) continue;
    if (archivedUrls.has(u)) { archivedLinks++; continue; } // pre-2021 papers moved to publications-archive.yaml on purpose
    orig++;
    if (!allNorm.has(norm(u))) { failures++; console.log(`✗ original link not found in new site (${f}): ${u}`); }
  }
}
console.log(failures ? `\n${failures} problem(s).` : `✓ All data items present in all 3 variants; all ${orig} external links from the original site are present (${archivedLinks} more belong to the ${archived.length} pre-2021 papers kept in data/publications-archive.yaml).`);
process.exit(failures ? 1 : 0);
