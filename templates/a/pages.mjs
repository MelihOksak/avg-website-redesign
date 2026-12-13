// Variant A — Faithful. The reference's restraint: one column, one hero reel, small thumbnails.
import { esc, md } from '../shared/helpers.mjs';
import { media, newsList, paperRow, groupPapersByYear, reel } from '../shared/partials.mjs';

export function stackedName(site) {
  return `<h1 class="stacked">${site.headline.map((l) => `<span>${esc(l)}</span>`).join('')}</h1>`;
}

export function mission(site) {
  return `<p class="mission">${md(site.mission).replace('{short}', `<strong class="accent">${esc(site.short)}</strong>`)}</p>`;
}

export function linkRow(site) {
  return `<p class="link-row">${site.links.map((l) => `<a href="${esc(l.url)}"${/^https?:/.test(l.url) ? ' rel="noopener"' : ''}>${esc(l.label)}</a>`).join('')}</p>`;
}

export function home(ctx) {
  const { site, news } = ctx;
  return `<div class="wrap">
  <section class="hero" aria-labelledby="hero-name">
    <div class="hero-text">
      ${stackedName(site).replace('<h1 class="stacked">', '<h1 class="stacked" id="hero-name">')}
      ${mission(site)}
      ${linkRow(site)}
    </div>
    <figure class="hero-media">
      ${reel(site)}
    </figure>
  </section>
  <section class="home-news" aria-labelledby="home-news-h">
    <h2 id="home-news-h" class="section-title">News</h2>
    ${newsList(news.items.filter((n) => n.lang !== 'tr').slice(0, news.home_count))}
    <p class="more"><a href="news.html">All news</a></p>
  </section>
  <section class="home-join" aria-label="Contact">
    <p>${md(site.join_line)}</p>
  </section>
</div>`;
}

export function research(ctx, { thumbRatio = '16/10' } = {}) {
  const years = groupPapersByYear(ctx.pubs);
  const sub = (label, list) =>
    list.length ? `<h3 class="sub-label meta">${label}</h3>\n${list.map((p) => paperRow(p, ctx, { thumbRatio })).join('\n')}` : '';
  return `<div class="wrap">
  <h1 class="page-title">Research</h1>
  <p class="page-intro">${ctx.pubs.length} papers, newest first. Group members are shown in darker text.</p>
  ${years
    .map(
      (y) => `<section class="year-block" aria-labelledby="y${y.year}">
    <h2 class="year-label" id="y${y.year}">${y.year}</h2>
    ${y.main.map((p) => paperRow(p, ctx, { thumbRatio })).join('\n')}
    ${sub('Workshops', y.workshop)}
    ${sub('Preprints', y.preprint)}
  </section>`
    )
    .join('\n  ')}
</div>`;
}
