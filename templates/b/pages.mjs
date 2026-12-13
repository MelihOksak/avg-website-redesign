// Variant B — Media-forward. Same tokens and data; research loops dominate.
import { esc, md, authorList, TOPICS } from '../shared/helpers.mjs';
import { media, newsList, paperRow, paperLinks, paperMeta, groupPapersByYear } from '../shared/partials.mjs';
import { stackedName, mission, linkRow } from '../a/pages.mjs';

const topicLabel = (p) => (p.topics || []).map((t) => TOPICS[t]).slice(0, 2).join(' · ');

function wallTile(p) {
  const href = (p.links || []).find((l) => /project/i.test(l.label))?.url || p.links?.[0]?.url;
  return `<li class="tile">
  <a class="tile-link" href="research.html#${esc(p.id)}">
    ${media(p.media, { ratio: '4/3', className: 'tile-media', decorative: false })}
    <span class="tile-cap"><span class="meta">${esc(topicLabel(p))} · ${esc(p.venue)}</span><span class="tile-title">${esc(p.short || p.title)}</span></span>
  </a>
</li>`;
}

export function home(ctx) {
  const { site, news } = ctx;
  const clips = ctx.pubs.filter((p) => p.media?.type === 'video');
  return `<div class="wrap">
  <section class="intro" aria-labelledby="hero-name">
    ${stackedName(site).replace('<h1 class="stacked">', '<h1 class="stacked" id="hero-name">')}
    <div class="intro-side">
      ${mission(site)}
      ${linkRow(site)}
    </div>
  </section>
</div>
<section class="wall-wrap" aria-labelledby="wall-h">
  <h2 id="wall-h" class="visually-hidden">Research in motion</h2>
  <ul class="wall" role="list">
    ${clips.map(wallTile).join('\n    ')}
  </ul>
  <p class="wrap more"><a href="research.html">All ${ctx.pubs.length} papers</a></p>
</section>
<div class="wrap">
  <section class="home-news" aria-labelledby="home-news-h">
    <h2 id="home-news-h" class="section-title">News</h2>
    ${newsList(news.items.filter((n) => n.lang !== 'tr').slice(0, news.home_count))}
    <p class="more"><a href="news.html">All news</a></p>
  </section>
  <section class="home-join" aria-label="Contact"><p>${md(site.join_line)}</p></section>
</div>`;
}

function card(p, ctx) {
  const href = (p.links || []).find((l) => /project/i.test(l.label))?.url || p.links?.[0]?.url;
  return `<article class="card" id="${esc(p.id)}">
  ${media(p.media, { ratio: '16/10', className: 'card-media' })}
  <p class="meta">${paperMeta(p)}</p>
  <h3 class="paper-title">${href ? `<a href="${esc(href)}" rel="noopener">${esc(p.title)}</a>` : esc(p.title)}</h3>
  <p class="authors">${authorList(p.authors, ctx.memberNames)}</p>
  <p class="links">${paperLinks(p)}</p>
</article>`;
}

export function research(ctx) {
  const years = groupPapersByYear(ctx.pubs);
  const block = (list, label) => {
    if (!list.length) return '';
    const withMedia = list.filter((p) => p.media);
    const without = list.filter((p) => !p.media);
    return `${label ? `<h3 class="sub-label meta">${label}</h3>` : ''}
    ${withMedia.length ? `<div class="cards">${withMedia.map((p) => card(p, ctx)).join('\n')}</div>` : ''}
    ${without.map((p) => paperRow(p, ctx)).join('\n')}`;
  };
  return `<div class="wrap">
  <h1 class="page-title">Research</h1>
  <p class="page-intro">${ctx.pubs.length} papers, newest first. Group members are shown in darker text.</p>
  ${years
    .map(
      (y) => `<section class="year-block" aria-labelledby="y${y.year}">
    <h2 class="year-label" id="y${y.year}">${y.year}</h2>
    ${block(y.main)}
    ${block(y.workshop, 'Workshops')}
    ${block(y.preprint, 'Preprints')}
  </section>`
    )
    .join('\n  ')}
</div>`;
}
