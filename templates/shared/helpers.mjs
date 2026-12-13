// Small, dependency-free helpers shared by all variants.

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const isExternal = (url) => /^(https?:)?\/\//.test(url);

/** Inline markdown: [text](url), **bold**, *em*, "  \n" line breaks. Input is plain text. */
export function md(src = '') {
  let s = esc(src);
  // links (allow one level of nested brackets in the label, e.g. [[pdf](url)])
  s = s.replace(/\[([^\[\]]*(?:\[[^\]]*\][^\[\]]*)*)\]\(([^)\s]+)\)/g, (_, text, url) => {
    const ext = isExternal(url.replace(/&amp;/g, '&'));
    return `<a href="${url}"${ext ? ' rel="noopener"' : ''}>${text}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  s = s.replace(/ {2}\n/g, '<br>');
  return s;
}

export const attr = (name, value) => (value === undefined || value === null || value === false ? '' : ` ${name}="${esc(value)}"`);

export function cls(...names) {
  const n = names.flat().filter(Boolean).join(' ');
  return n ? ` class="${n}"` : '';
}

const MONTHS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2025-06" -> "Jun 2025"; "2025" -> "2025"; approx: true shows only the year. */
export function fmtDate(item) {
  const [y, m] = String(item.date || '').split('-');
  if (!y) return '—';
  if (item.approx) return y;
  if (m) return `${MONTHS[Number(m)]}&nbsp;${y}`;
  return y;
}

export const year = (item) => String(item.date || '').slice(0, 4);

/** Highlight group members in author lists. */
export function authorList(authors, memberNames) {
  return authors
    .map((a) => (memberNames.has(a) ? `<span class="author is-member">${esc(a)}</span>` : `<span class="author">${esc(a)}</span>`))
    .join(', ');
}

export const TOPICS = {
  driving: 'Driving',
  depth3d: '3D & depth',
  segmentation: 'Segmentation',
  tracking: 'Tracking',
  prediction: 'Prediction',
  flow: 'Optical flow',
};
