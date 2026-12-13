// Scene list for the showcase video. Pages are served by `npm run serve` (port 8080).
const B = 'http://localhost:8080';

// Lower-third caption injected into the live pages (uses the site's own fonts/tokens)
const overlayCss = `
.rec-overlay { position: fixed; left: 40px; bottom: 40px; z-index: 9999; background: #1d1d22; color: #fff; padding: 16px 22px 18px; border-radius: 5px;
  box-shadow: 0 18px 50px rgba(0,0,0,.25); animation: recIn .7s cubic-bezier(.2,.8,.1,1) .3s both; }
.rec-overlay .k { font: 400 15px/1.2 var(--mono); letter-spacing: .1em; text-transform: uppercase; color: #a49dff; }
.rec-overlay .t { font: 700 34px/1.05 var(--sans); letter-spacing: -.01em; margin-top: 6px; }
@keyframes recIn { from { transform: translateY(30px); opacity: 0 } to { transform: none; opacity: 1 } }
html { scroll-behavior: auto !important; }`;
const cap = (k, t) => `<div class="k">${k}</div><div class="t">${t}</div>`;

export const scenes = [
  { name: 'intro', url: `${B}/_video/intro.html`, settle: 200, actions: [{ do: 'wait', ms: 4600 }] },
  { name: 'before', url: `${B}/_video/before.html`, settle: 200, actions: [{ do: 'wait', ms: 3200 }] },
  {
    name: 'a-home', url: `${B}/a/index.html`, width: 1440, height: 810, css: overlayCss, overlay: cap('After · Variant A', 'Faithful'),
    actions: [{ do: 'wait', ms: 2600 }, { do: 'mouse', x: 1300, y: 560, ms: 800 }, { do: 'scroll', to: 640, ms: 2200 }, { do: 'wait', ms: 600 }],
  },
  {
    name: 'a-research', url: `${B}/a/research.html`, width: 1440, height: 810, css: overlayCss, overlay: cap('Research', 'Every paper gets a loop'),
    actions: [{ do: 'wait', ms: 600 }, { do: 'scroll', to: 2300, ms: 4200 }, { do: 'wait', ms: 400 }],
  },
  {
    name: 'a-news', url: `${B}/a/news.html`, width: 1440, height: 810, css: overlayCss, overlay: cap('News', 'Newest first · archive by year'),
    actions: [{ do: 'wait', ms: 500 }, { do: 'scroll', to: 1500, ms: 3000 }, { do: 'wait', ms: 300 }],
  },
  { name: 'data', url: `${B}/_video/data.html`, settle: 300, actions: [{ do: 'wait', ms: 4200 }] },
  {
    name: 'b-home', url: `${B}/b/index.html`, width: 1440, height: 810, css: overlayCss, overlay: cap('Variant B', 'Media-forward'),
    actions: [{ do: 'wait', ms: 1200 }, { do: 'scroll', to: 330, ms: 1600 }, { do: 'hover', sel: '.tile:nth-child(5) .tile-link', ms: 700 }, { do: 'wait', ms: 600 }, { do: 'scroll', to: 900, ms: 2200 }, { do: 'wait', ms: 500 }],
  },
  {
    name: 'b-research', url: `${B}/b/research.html`, width: 1440, height: 810, css: overlayCss, overlay: cap('Variant B', 'Large media cards'),
    actions: [{ do: 'scroll', to: 1900, ms: 3800 }, { do: 'wait', ms: 300 }],
  },
  { name: 'wall', url: `${B}/_video/wall.html`, settle: 600, actions: [{ do: 'wait', ms: 3600 }] },
  {
    name: 'c-home', url: `${B}/c/index.html`, width: 1440, height: 810, css: overlayCss, overlay: cap('Variant C', 'The index'),
    actions: [
      { do: 'wait', ms: 900 }, { do: 'scroll', to: 520, ms: 1400 },
      { do: 'hover', sel: '#track-on .ix-title', ms: 500 }, { do: 'wait', ms: 900 },
      { do: 'hover', sel: '#stereogs .ix-title', ms: 450 }, { do: 'wait', ms: 700 },
      { do: 'hover', sel: '#o1o .ix-title', ms: 450 }, { do: 'wait', ms: 700 },
      { do: 'hover', sel: '#fomo-pt .ix-title', ms: 450 }, { do: 'wait', ms: 800 },
    ],
  },
  {
    name: 'c-research', url: `${B}/c/research.html`, width: 1440, height: 810, css: overlayCss, overlay: cap('Variant C', 'Filter by topic'),
    actions: [
      { do: 'wait', ms: 500 }, { do: 'click', sel: '[data-topic="driving"]' }, { do: 'wait', ms: 600 },
      { do: 'hover', sel: '#rba .ix-title', ms: 500 }, { do: 'wait', ms: 700 },
      { do: 'click', sel: '[data-topic="tracking"]' }, { do: 'wait', ms: 400 }, { do: 'hover', sel: '#track-on .ix-title', ms: 500 }, { do: 'wait', ms: 700 },
      { do: 'click', sel: '[data-topic="prediction"]' }, { do: 'wait', ms: 400 }, { do: 'hover', sel: '#stretchbev .ix-title', ms: 500 }, { do: 'wait', ms: 900 },
    ],
  },
  ...['a', 'b', 'c'].map((v) => ({
    name: `m-${v}`, url: `${B}/${v}/index.html`, width: 390, height: 844, dpr: 2, mobile: true,
    actions: [{ do: 'wait', ms: 1000 }, { do: 'scroll', to: 700, ms: 2600 }, { do: 'wait', ms: 900 }],
  })),
  { name: 'outro', url: `${B}/_video/outro.html`, settle: 200, actions: [{ do: 'wait', ms: 4200 }] },
];
