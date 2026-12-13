// Variant C — Index. Strictly typographic list; teasers appear in a sticky side panel
// on hover/focus (desktop) or inside a disclosure (mobile / no JS).
import { esc, md, authorList, TOPICS } from '../shared/helpers.mjs';
import { media, newsList, paperLinks, topicChips, reel } from '../shared/partials.mjs';
import { stackedName, mission, linkRow } from '../a/pages.mjs';

function preview(p) {
  return `${media(p.media, { label: p.short || p.title, ratio: '16/10', className: 'panel-media' })}
<p class="meta panel-cap">${esc(p.venue)}${p.award ? ` · <span class="award">${esc(p.award)}</span>` : ''}</p>
<p class="panel-title">${esc(p.title)}</p>`;
}

function row(p, ctx, showYear) {
  const href = (p.links || []).find((l) => /project/i.test(l.label))?.url || p.links?.[0]?.url;
  const topics = (p.topics || []).map((t) => TOPICS[t]).join(', ');
  return `<li class="ix-row" id="${esc(p.id)}" data-topics="${esc((p.topics || []).join(' '))}">
  <span class="ix-year meta">${showYear ? esc(p.year) : '<span class="visually-hidden">' + esc(p.year) + '</span>'}</span>
  <div class="ix-main">
    ${href ? `<a class="ix-title" href="${esc(href)}" rel="noopener">${esc(p.title)}</a>` : `<span class="ix-title" tabindex="0">${esc(p.title)}</span>`}
    <p class="ix-authors">${authorList(p.authors, ctx.memberNames)}</p>
    <p class="ix-venue-m meta">${esc(p.venue)}${p.award ? ` · <span class="award">${esc(p.award)}</span>` : ''}</p>
    <p class="ix-links">${paperLinks(p)}</p>
    ${p.media ? `<details class="ix-more"><summary class="meta">${p.media.type === 'video' ? 'Teaser' : 'Figure'}</summary>${media(p.media, { label: p.short || p.title, ratio: '16/10', className: 'thumb' })}</details>` : ''}
    <template class="ix-tpl">${preview(p)}</template>
  </div>
  <span class="ix-venue meta">${esc(p.venue)}${p.award ? ' <span class="award" title="' + esc(p.award) + '" aria-hidden="true">★</span><span class="visually-hidden">' + esc(p.award) + '</span>' : ''}<span class="ix-topics">${esc(topics)}</span></span>
</li>`;
}

function index(ctx, pubs, { defaultPreview }) {
  let last = null;
  const rows = pubs
    .map((p) => {
      const show = p.year !== last;
      last = p.year;
      return row(p, ctx, show);
    })
    .join('\n');
  return `<div class="ix">
  <ol class="ix-list" role="list">${rows}</ol>
  <aside class="ix-panel" aria-label="Teaser preview"><div class="ix-panel-inner" aria-live="polite">${defaultPreview}</div></aside>
</div>`;
}

export function home(ctx) {
  const { site, news } = ctx;
  const heroPreview = reel(site, { className: 'panel-media hero-clip', captionClass: 'meta panel-cap reel-cap' });
  return `<div class="wrap">
  <section class="masthead" aria-labelledby="hero-name">
    ${stackedName(site).replace('<h1 class="stacked">', '<h1 class="stacked" id="hero-name">')}
    <div class="mast-cols">
      ${mission(site)}
      <div>${linkRow(site)}<p class="meta affil">${esc(site.affiliation)}</p></div>
    </div>
  </section>
  <section aria-labelledby="ix-h">
    <h2 id="ix-h" class="section-title ix-head"><span>Recent research</span><a class="meta" href="research.html">Full index (${ctx.pubs.length})</a></h2>
    ${index(ctx, ctx.pubs.slice(0, 9), { defaultPreview: heroPreview })}
  </section>
  <section class="home-news" aria-labelledby="home-news-h">
    <h2 id="home-news-h" class="section-title">News</h2>
    ${newsList(news.items.filter((n) => n.lang !== 'tr').slice(0, news.home_count))}
    <p class="more"><a href="news.html">All news</a></p>
  </section>
</div>`;
}

export function research(ctx) {
  const first = ctx.pubs.find((p) => p.media);
  return `<div class="wrap">
  <h1 class="page-title">Research index</h1>
  ${topicChips(ctx.pubs)}
  <p class="meta ix-count" aria-live="polite" data-count></p>
  ${index(ctx, ctx.pubs, { defaultPreview: preview(first) })}
</div>`;
}
