// Markup shared by all variants. Variants differ mostly in page composition + CSS.
import { esc, md, attr, fmtDate, authorList, TOPICS } from './helpers.mjs';

export const VARIANTS = {
  a: { key: 'a', name: 'A · Faithful', blurb: 'Closest to the reference: one quiet column, one hero loop, small thumbnails.' },
  b: { key: 'b', name: 'B · Media-forward', blurb: 'Research loops become the page: a wall of clips on Home, large media cards on Research.' },
  c: { key: 'c', name: 'C · Index', blurb: 'Strictly typographic index; teasers reveal in a side panel on hover/focus; topic filters.' },
};

export function layout({ site, variant, page, title, description, body, bodyClass = '' }) {
  const pageTitle = title ? `${title} · ${site.short} @ Koç University` : `${site.name} (${site.short}) · Koç University`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pageTitle)}</title>
<meta name="description" content="${esc(description || 'The Autonomous Vision Group (AVG) at Koç University works on computer vision for autonomous driving.')}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="../assets/fonts/source-sans-3-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../assets/css/base.css">
<link rel="stylesheet" href="../assets/css/${variant.key}.css">
<script src="../assets/js/site.js" defer></script>
</head>
<body class="v-${variant.key} p-${page}${bodyClass ? ' ' + bodyClass : ''}">
<a class="skip" href="#main">Skip to content</a>
${header({ site, page })}
<main id="main" tabindex="-1">
${body}
</main>
${footer({ site, variant })}
</body>
</html>
`;
}

export function header({ site, page }) {
  const items = site.nav
    .map((n) => {
      const current = n.href.replace('.html', '') === page || (page === 'teaching-cvad' && n.href === 'teaching.html');
      return `<li><a href="${n.href}"${current ? ' aria-current="page"' : ''}>${esc(n.label)}</a></li>`;
    })
    .join('');
  return `<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="index.html"${page === 'index' ? ' aria-current="page"' : ''}><span class="brand-short">${esc(site.short)}</span><span class="brand-sub"> Koç University</span></a>
    <nav aria-label="Main"><ul class="nav">${items}</ul></nav>
  </div>
</header>`;
}

export function footer({ site, variant }) {
  const socials = site.contact.socials.map((s) => `<a href="${esc(s.url)}" rel="noopener">${esc(s.label)}</a>`).join('<span aria-hidden="true"> · </span>');
  return `<footer class="site-footer">
  <div class="wrap">
    <p class="footer-line"><a href="mailto:${esc(site.contact.email)}">${esc(site.contact.email)}</a><span aria-hidden="true"> · </span>${socials}</p>
    <p class="footer-line">${esc(site.affiliation)}</p>
    ${site.public_note ? `<p class="meta demo-note">${esc(site.public_note)}</p>` : ''}
  </div>
</footer>`;
}

/** Research media: video loop, still image, or a clearly-marked placeholder. */
export function media(m, { label = '', ratio = '16/10', className = 'media', eager = false, decorative = false } = {}) {
  if (!m) return `<div class="${className} empty" style="aspect-ratio:${ratio}" aria-hidden="true"></div>`;
  const fit = m.fit === 'contain' ? ' fit-contain' : '';
  const alt = decorative ? '' : m.alt || '';
  const style = ` style="aspect-ratio:${ratio}"`;
  if (m.type === 'video') {
    return `<div class="${className}${fit}"${style}>
  <video muted loop playsinline preload="none" data-autoplay poster="../assets/media/${esc(m.poster)}"${decorative ? ' aria-hidden="true"' : ` aria-label="${esc(alt)}"`}${eager ? ' data-eager' : ''}>
    <source src="../assets/media/${esc(m.src)}" type="video/mp4">
  </video>
</div>`;
  }
  const SIZES = { thumb: '(max-width: 560px) 112px, 168px', 'card-media': '(max-width: 760px) 92vw, 460px', 'panel-media': '300px', 'tile-media': '(max-width: 900px) 50vw, 33vw' };
  const srcset = m.small ? ` srcset="../assets/media/${esc(m.small)} 400w, ../assets/media/${esc(m.src)} ${m.width || 1200}w" sizes="${SIZES[className.split(' ')[0]] || '100vw'}"` : '';
  return `<div class="${className}${fit}"${style}><img src="../assets/media/${esc(m.src)}"${srcset} alt="${esc(alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"></div>`;
}

/** Home-page reel: several research clips crossfading in one frame (site.hero_reel).
 *  Falls back to the single `site.hero` clip. Captions link to the paper. */
export function reel(site, { ratio = '480/608', className = 'hero-clip', captionClass = 'meta reel-cap' } = {}) {
  const items = site.hero_reel?.length ? site.hero_reel : [site.hero];
  const vids = items
    .map((h, i) => `<video class="reel-item${i === 0 ? ' is-on' : ''}" muted playsinline preload="${i === 0 ? 'auto' : 'none'}" poster="../assets/media/${esc(h.poster)}" aria-label="${esc(h.alt || h.caption)}"${i ? ' aria-hidden="true"' : ''} data-caption="${esc(h.caption)}" data-href="research.html#${esc(h.paper)}">
    <source src="../assets/media/${esc(h.src)}" type="video/mp4">
  </video>`)
    .join('\n  ');
  const dots = items.length > 1
    ? `<div class="reel-dots" role="group" aria-label="Research clips">${items.map((h, i) => `<button type="button" class="reel-dot" aria-pressed="${i === 0}" aria-label="Clip ${i + 1} of ${items.length}: ${esc(h.caption)}" data-i="${i}"></button>`).join('')}</div>`
    : '';
  return `<div class="${className} reel" style="aspect-ratio:${ratio}" data-reel>
  ${vids}
</div>
<div class="reel-foot">${dots}<p class="${captionClass}" aria-live="polite"><a href="research.html#${esc(items[0].paper)}" data-reel-link>${esc(items[0].caption)}</a></p></div>`;
}

export function placeholder(label, { ratio = '16/10', className = 'media', kind = 'Teaser goes here' } = {}) {
  return `<div class="${className} placeholder" style="aspect-ratio:${ratio}" role="img" aria-label="Placeholder: ${esc(kind.toLowerCase())}${label ? ' for ' + esc(label) : ''}">
  <span class="ph-label">${esc(kind)}</span>${label ? `<span class="ph-sub">${esc(label)}</span>` : ''}
</div>`;
}

export function paperLinks(p) {
  return (p.links || []).map((l) => `<a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`).join('<span class="sep" aria-hidden="true"> · </span>');
}

export function paperMeta(p) {
  const parts = [`<span class="venue">${esc(p.venue)}</span>`];
  if (p.award) parts.push(`<span class="award">${esc(p.award)}</span>`);
  return parts.join('<span class="sep" aria-hidden="true"> · </span>');
}

export function paperRow(p, ctx, { thumbRatio = '16/10' } = {}) {
  const href = (p.links || []).find((l) => /project/i.test(l.label))?.url || (p.links || [])[0]?.url;
  return `<article class="paper" id="${esc(p.id)}" data-topics="${esc((p.topics || []).join(' '))}">
  ${media(p.media, { label: p.short || p.title, ratio: thumbRatio, className: 'thumb' })}
  <div class="paper-body">
    <h3 class="paper-title">${href ? `<a href="${esc(href)}" rel="noopener">${esc(p.title)}</a>` : esc(p.title)}</h3>
    <p class="authors">${authorList(p.authors, ctx.memberNames)}</p>
    <p class="meta">${paperMeta(p)}</p>
    <p class="links">${paperLinks(p)}</p>
  </div>
</article>`;
}

export function groupPapersByYear(pubs) {
  const years = [];
  for (const p of pubs) {
    let y = years.find((g) => g.year === p.year);
    if (!y) years.push((y = { year: p.year, main: [], workshop: [], preprint: [] }));
    y[p.section || 'main'].push(p);
  }
  return years;
}

export function newsRow(n) {
  const tr = n.lang === 'tr';
  return `<li class="news-item"${tr ? ' lang="tr"' : ''}>
  <span class="meta news-date">${n.date_label ? esc(n.date_label) + (n.approx ? '' : '') : fmtDate(n)}${tr ? ' <abbr class="lang-tag" title="Türkçe">TR</abbr>' : ''}</span>
  <p class="news-text">${md(n.text)}</p>
</li>`;
}

export function newsList(items) {
  return `<ul class="news" role="list">${items.map(newsRow).join('\n')}</ul>`;
}

export function personTile(m, { photoRatio = '1/1' } = {}) {
  const img = m.photo
    ? `<div class="portrait" style="aspect-ratio:${photoRatio}"><img src="../assets/media/people/${esc(m.photo)}" alt="Portrait of ${esc(m.name)}" loading="lazy"></div>`
    : placeholder(m.name, { ratio: photoRatio, className: 'portrait', kind: 'Photo' });
  const links = (m.links || []).map((l) => `<a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`).join('<span aria-hidden="true"> · </span>');
  return `<li class="person">
  ${img}
  <p class="person-name">${esc(m.name)}</p>
  ${m.role ? `<p class="person-role">${esc(m.role)}</p>` : ''}
  ${links ? `<p class="person-links">${links}</p>` : ''}
</li>`;
}

export function topicChips(pubs) {
  const present = Object.keys(TOPICS).filter((t) => pubs.some((p) => (p.topics || []).includes(t)));
  return `<div class="chips" role="group" aria-label="Filter by topic" data-filter hidden>
  <button type="button" class="chip" aria-pressed="true" data-topic="all">All</button>
  ${present.map((t) => `<button type="button" class="chip" aria-pressed="false" data-topic="${t}">${esc(TOPICS[t])}</button>`).join('\n  ')}
</div>`;
}

// ---------- pages shared by all variants (variants restyle them via CSS) ----------

/** Name (linked to the person's first link, usually their website) + any further links. */
function nameWithLinks(m) {
  const [first, ...rest] = m.links || [];
  const name = first ? `<a class="nl-name" href="${esc(first.url)}" rel="noopener">${esc(m.name)}</a>` : `<span class="nl-name">${esc(m.name)}</span>`;
  const more = rest.map((l) => `<a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`).join(' · ');
  return name + (more ? ` <span class="nl-links">${more}</span>` : '');
}

// Students appear by position (postdoc, Ph.D., M.Sc., …, undergraduate), then without a position;
// the order in people.yaml is kept within each group. Keep in step with ROLES in admin/ui/app.js.
const ROLE_ORDER = ['Postdoctoral Researcher', 'Ph.D. Student', 'M.Sc. Student', 'Research Assistant', 'Visiting Student', 'Undergraduate Student'];
const roleRank = (m) => { const i = ROLE_ORDER.indexOf(m.role); return i < 0 ? ROLE_ORDER.length : i; };
const sortStudents = (list) => [...list].sort((a, b) => roleRank(a) - roleRank(b));

export function peoplePage(ctx) {
  const { people } = ctx;
  const pi = people.pi;
  return `<div class="wrap">
  <h1 class="page-title">People</h1>
  ${people.group_photo
    ? `<figure class="media group-photo" style="aspect-ratio:16/9"><img src="../assets/media/${esc(people.group_photo.src)}"${people.group_photo.small ? ` srcset="../assets/media/${esc(people.group_photo.small)} 800w, ../assets/media/${esc(people.group_photo.src)} 1440w" sizes="(max-width: 960px) 100vw, 960px"` : ''} width="1440" height="810" alt="${esc(people.group_photo.alt || '')}" fetchpriority="high"></figure>`
    : placeholder('Group photo (requested from the group)', { ratio: '21/9', className: 'media group-photo', kind: 'Group photo goes here' })}
  <section class="pi" aria-labelledby="pi-h">
    ${pi.photo ? `<div class="portrait pi-portrait"><img src="../assets/media/people/${esc(pi.photo)}" alt="Portrait of ${esc(pi.name)}"></div>` : placeholder(pi.name, { ratio: '1/1', className: 'portrait pi-portrait', kind: 'Photo' })}
    <div class="pi-body">
      <h2 id="pi-h" class="pi-name">${esc(pi.name)}</h2>
      <p class="meta">Principal investigator</p>
      ${pi.bio.map((b) => `<p>${md(b)}</p>`).join('\n      ')}
      <p class="link-row">${pi.links.map((l) => `<a href="${esc(l.url)}">${esc(l.label)}</a>`).join('')}</p>
    </div>
  </section>
  <section aria-labelledby="students-h">
    <h2 id="students-h" class="section-title">${esc(people.students.heading)}</h2>
    <ul class="people-grid" role="list">${sortStudents(people.students.members).map((m) => personTile(m)).join('\n')}</ul>
  </section>
  <section aria-labelledby="alumni-h">
    <h2 id="alumni-h" class="section-title">${esc(people.alumni.heading)}</h2>
    <ul class="name-list" role="list">${people.alumni.members.map((m) => `<li>${nameWithLinks(m)}${m.now ? ` <span class="nl-aff">(${esc(m.now)})</span>` : ''}</li>`).join('')}</ul>
  </section>
</div>`;
}

export function newsPage(ctx) {
  const { news } = ctx;
  const latest = news.items.slice(0, news.latest_count);
  const archive = news.items.slice(news.latest_count);
  const years = [...new Set(archive.map((n) => String(n.date).slice(0, 4)))];
  return `<div class="wrap">
  <h1 class="page-title">News</h1>
  <section aria-labelledby="latest-h">
    <h2 id="latest-h" class="section-title">Latest</h2>
    ${newsList(latest)}
  </section>
  <section class="archive" aria-labelledby="archive-h">
    <h2 id="archive-h" class="section-title">Archive</h2>
    <nav class="year-jump" aria-label="Archive years">${years.map((y) => `<a href="#y${y}">${y}</a>`).join('')}</nav>
    ${years
      .map(
        (y) => `<section class="year-block" aria-labelledby="y${y}">
      <h3 class="year-label" id="y${y}">${y}</h3>
      ${newsList(archive.filter((n) => String(n.date).startsWith(y)))}
    </section>`
      )
      .join('\n    ')}
  </section>
</div>`;
}

export function joinPage(ctx) {
  const p = ctx.site.positions;
  return `<div class="wrap narrow">
  <h1 class="page-title">Join us</h1>
  <p class="lede">${md(p.intro)}</p>
  <p>${md(p.expect)}</p>
  <ul class="bullets">${p.skills.map((s) => `<li>${md(s)}</li>`).join('')}</ul>
  <h2 class="section-title">${esc(p.apply_heading)}</h2>
  <p>${md(p.apply)}</p>
  ${placeholder('Lab / event photo (requested from the group)', { ratio: '16/9', className: 'media join-photo', kind: 'Photo goes here' })}
  <p class="link-row"><a href="mailto:fguney@ku.edu.tr?Subject=ApplicationXXX">Email Fatma Güney</a><a href="https://www.instagram.com/avg_ku/" rel="noopener">See the group on Instagram</a></p>
</div>`;
}

export function ensurePage(ctx) {
  const e = ctx.site.ensure;
  return `<div class="wrap narrow">
  <p class="meta kicker">${esc(e.kicker)}</p>
  <h1 class="page-title display">${esc(e.title)}</h1>
  <p class="lede">${esc(e.announcement)}</p>
  <dl class="facts">
    <div><dt class="meta">Principal investigator</dt><dd><a href="people.html">${esc(e.pi)}</a></dd></div>
    <div><dt class="meta">Host institution</dt><dd>${esc(e.host)}</dd></div>
    <div><dt class="meta">Funding</dt><dd>European Research Council (ERC) Starting Grant</dd></div>
  </dl>
  <section aria-labelledby="ensure-todo">
    <h2 id="ensure-todo" class="section-title">To be provided by the project</h2>
    <div class="ph-stack">
      ${e.placeholders
        .map((p) => `<div class="placeholder ph-block" role="note"><span class="ph-label">${esc(p.label)}</span><span class="ph-sub">${esc(p.note)}</span></div>`)
        .join('\n      ')}
    </div>
  </section>
  <p class="link-row"><a href="research.html">Research</a><a href="people.html">People</a><a href="news.html#y2023">Announcement in News</a></p>
</div>`;
}

export function teachingPage(ctx) {
  return `<div class="wrap narrow">
  <h1 class="page-title">Teaching</h1>
  <ul class="course-list" role="list">
    ${ctx.teaching.courses
      .map((c) => `<li><span class="meta">${esc(c.term)}</span><span class="course-title">${c.href ? `<a href="${esc(c.href)}">${esc(c.title)}</a>` : esc(c.title)}</span></li>`)
      .join('\n    ')}
  </ul>
</div>`;
}

export function cvadPage(ctx) {
  const c = ctx.teaching.cvad;
  return `<div class="wrap narrow course">
  <p class="meta kicker"><a href="teaching.html">Teaching</a></p>
  <h1 class="page-title">${esc(c.title)}</h1>
  <h2 class="section-title">Course Information</h2>
  <ul class="bullets">${c.info.map((i) => `<li>${md(i)}</li>`).join('')}</ul>
  ${c.description.map((d) => `<p>${md(d)}</p>`).join('\n  ')}
  <h3 class="sub-title">Assignments</h3>
  <p>${md(c.assignments.intro)}</p>
  <ul class="bullets">${c.assignments.items.map((i) => `<li>${md(i)}</li>`).join('')}</ul>
  <p>${md(c.assignments.outro)}</p>
  <h3 class="sub-title">Prerequisites</h3>
  <p>${md(c.prerequisites)}</p>
  <h2 class="section-title">Grading</h2>
  <div class="table-wrap"><table class="grading">
    <thead><tr><th scope="col">Method</th><th scope="col">Description</th><th scope="col" class="num">Weight (%)</th></tr></thead>
    <tbody>${c.grading.map((g) => `<tr><th scope="row">${esc(g.method)}</th><td>${esc(g.description)}</td><td class="num">${g.weight}</td></tr>`).join('')}</tbody>
  </table></div>
  <h2 class="section-title">Lectures</h2>
  <ol class="lectures">
    ${c.lectures
      .map((l) => `<li><p class="lecture-title">${md(l.title)}</p>${l.readings ? `<ul class="readings">${l.readings.map((r) => `<li>${md(r)}</li>`).join('')}</ul>` : ''}</li>`)
      .join('\n    ')}
  </ol>
</div>`;
}
