// AVG site admin — vanilla JS, no build step.
const TOKEN = window.ADMIN_TOKEN;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const view = $('#view');
const dlg = $('#dlg');

const TOPICS = { driving: 'Driving', depth3d: '3D & depth', segmentation: 'Segmentation', tracking: 'Tracking', prediction: 'Prediction', flow: 'Optical flow' };
// Students are listed in this order on the site (and here); no position goes last.
const ROLES = ['Postdoctoral Researcher', 'Ph.D. Student', 'M.Sc. Student', 'Research Assistant', 'Visiting Student', 'Undergraduate Student'];
const roleRank = (m) => { const i = ROLES.indexOf(m.role); return i < 0 ? ROLES.length : i; };
const sortStudents = () => D.people.students.members.sort((a, b) => roleRank(a) - roleRank(b)); // stable
const LINK_LABELS = ['Paper', 'Project Page', 'Code', 'Video', 'Poster', 'Supplementary Material', 'Slides', 'Book', 'Extended Abstract', 'Data'];

let D = null;
const dirty = new Set();
// one delegated listener per event; each tab installs its own handler
let viewClick = null, viewInput = null;
view.addEventListener('click', (e) => viewClick?.(e));
view.addEventListener('input', (e) => viewInput?.(e));

// ---------------------------------------------------------------- helpers
async function api(method, path, body, headers = {}) {
  const r = await fetch(path, { method, headers: { 'x-admin-token': TOKEN, ...(body && !(body instanceof Blob) ? { 'content-type': 'application/json' } : {}), ...headers }, body: body instanceof Blob ? body : body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
  if (!r.ok) throw Object.assign(new Error(j.error || (j.errors || []).join('\n') || `HTTP ${r.status}`), { status: r.status, errors: j.errors });
  return j;
}
function toast(msg, { err = false, detail = '' } = {}) {
  const t = document.createElement('div');
  t.className = 'toast' + (err ? ' err' : '');
  t.innerHTML = esc(msg) + (detail ? `<pre>${esc(detail)}</pre>` : '');
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), err ? 9000 : 3500);
}
function status(msg, err = false) { const s = $('#status'); s.textContent = msg; s.classList.toggle('err', err); }
const clone = (o) => JSON.parse(JSON.stringify(o));

/** Inline markdown identical to the site's renderer. */
function md(src = '') {
  let s = esc(src);
  s = s.replace(/\[([^\[\]]*(?:\[[^\]]*\][^\[\]]*)*)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>').replace(/ {2}\n/g, '<br>');
  return s;
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const slug = (s) => norm(s).replace(/ /g, '-').slice(0, 40).replace(/-+$/, '');
function similar(a, b) {
  const A = new Set(norm(a).split(' ')), B = new Set(norm(b).split(' '));
  const inter = [...A].filter((x) => B.has(x)).length;
  return inter / Math.max(1, Math.min(A.size, B.size));
}
function mediaHtml(m, label = '', cls = 'thumb') {
  if (!m) return `<div class="${cls} placeholder" style="aspect-ratio:16/10"><span class="ph-label">No figure</span>${label ? `<span class="ph-sub">${esc(label)}</span>` : ''}</div>`;
  const fit = m.fit === 'contain' ? ' fit-contain' : '';
  if (m.type === 'video') return `<div class="${cls}${fit}" style="aspect-ratio:16/10"><video src="/assets/media/${esc(m.src)}" poster="/assets/media/${esc(m.poster || '')}" muted loop autoplay playsinline></video></div>`;
  return `<div class="${cls}${fit}" style="aspect-ratio:16/10"><img src="/assets/media/${esc(m.src)}" alt=""></div>`;
}
function memberNames() {
  const s = new Set([D.people.pi.name]);
  for (const g of ['students', 'alumni']) for (const m of D.people[g].members) { s.add(m.name); (m.aliases || []).forEach((a) => s.add(a)); }
  return s;
}
function knownAuthors() {
  const s = new Set();
  for (const p of D.publications) p.authors.forEach((a) => s.add(a));
  memberNames().forEach((a) => s.add(a));
  return [...s];
}
/** "S Safadoust" -> "Sadra Safadoust" when the person is already known. */
function expandAuthor(a) {
  const parts = a.trim().split(/\s+/);
  if (parts.length < 2) return a;
  const last = norm(parts.at(-1)), init = norm(parts[0])[0];
  const hit = knownAuthors().find((k) => { const kp = k.split(/\s+/); return norm(kp.at(-1)) === last && norm(kp[0])[0] === init; });
  return hit || a;
}

async function save(name, { quiet = false } = {}) {
  status('Saving…');
  try {
    const r = await api('PUT', `/api/save/${name}`, D[name], { 'x-base-version': String(D.versions[name]) });
    D.versions[name] = r.version;
    dirty.delete(name);
    const b = r.build;
    if (b && !b.ok) { status('Saved · build failed', true); toast('Saved, but the site build failed', { err: true, detail: b.stderr }); }
    else { status(`Saved ${r.saved} · site rebuilt`); if (!quiet) toast(`Saved ${r.saved}`); }
    return true;
  } catch (e) {
    status('Not saved', true);
    toast('Not saved: fix these first', { err: true, detail: (e.errors || [e.message]).join('\n') });
    return false;
  }
}

// ---------------------------------------------------------------- routing
const tabs = { inbox: renderInbox, publications: renderPubs, people: renderPeople, news: renderNews, pages: renderPages, history: renderHistory };
function route() {
  const tab = (location.hash || '#inbox').slice(1).split('/')[0];
  viewClick = viewInput = null;
  $$('.ad-nav a').forEach((a) => (a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  (tabs[tab] || renderInbox)();
  updateBadge();
}
function updateBadge() {
  const n = D.inbox.items.filter((i) => i.status === 'pending').length;
  const b = $('#inbox-count'); b.hidden = !n; b.textContent = n;
}
window.addEventListener('hashchange', route);
window.addEventListener('beforeunload', (e) => { if (dirty.size) { e.preventDefault(); e.returnValue = ''; } });
$('#rebuild').addEventListener('click', async (e) => {
  e.target.disabled = true; status('Building…');
  try { const { build } = await api('POST', '/api/build'); build.ok ? (status('Site rebuilt'), toast('Site rebuilt')) : (status('Build failed', true), toast('Build failed', { err: true, detail: build.stderr })); }
  finally { e.target.disabled = false; }
});

// ---------------------------------------------------------------- dialog shell
function openDialog(title, bodyHtml, { wide = false } = {}) {
  dlg.innerHTML = `<form method="dialog" class="dlg-form" novalidate>
    <div class="dlg-head"><h2 id="dlg-title">${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Close">✕</button></div>
    <div class="dlg-body">${bodyHtml}<div class="errors" hidden></div></div>
    <div class="dlg-foot"><span class="foot-left"></span><span class="row-inline"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn" value="ok" data-ok>Save</button></span></div>
  </form>`;
  dlg.style.width = wide ? 'min(1040px, 96vw)' : '';
  $$('[data-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
  dlg.showModal();
  return dlg;
}
/** In-page confirm/prompt (window.prompt/confirm can be blocked by the browser).
 *  Resolves to true / the typed text, or null when cancelled. */
function ask({ title, message = '', input = null, ok = 'OK', danger = false }) {
  return new Promise((resolve) => {
    openDialog(title, `${message ? `<p>${esc(message)}</p>` : ''}${input ? `<label class="f"><span>${esc(input.label)}</span><input type="text" name="ans" value="${esc(input.value || '')}" placeholder="${esc(input.placeholder || '')}"></label>` : ''}`);
    dlg.style.width = 'min(520px, 94vw)';
    const okBtn = $('[data-ok]', dlg);
    okBtn.textContent = ok;
    if (danger) okBtn.classList.add('danger');
    let done = false;
    $('form', dlg).addEventListener('submit', (e) => {
      e.preventDefault();
      done = true;
      const v = input ? $('[name=ans]', dlg).value.trim() : true;
      dlg.close();
      resolve(v);
    });
    dlg.addEventListener('close', () => { if (!done) resolve(null); }, { once: true });
    setTimeout(() => { const el = input ? $('[name=ans]', dlg) : okBtn; el.focus(); if (input) el.setSelectionRange(el.value.length, el.value.length); }, 0);
  });
}
function dialogErrors(list) {
  const box = $('.errors', dlg);
  box.hidden = !list?.length;
  box.innerHTML = list?.length ? `<b>Please fix:</b><ul>${list.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : '';
  if (list?.length) box.scrollIntoView({ block: 'nearest' });
}
function onDialogSave(handler) {
  const form = $('form', dlg);
  form.addEventListener('submit', async (e) => {
    if (e.submitter?.value !== 'ok') return;
    e.preventDefault();
    const btn = $('[data-ok]', dlg); btn.disabled = true;
    try { const ok = await handler(); if (ok) dlg.close(); } finally { btn.disabled = false; }
  });
}

function linkRepeater(links = []) {
  const row = (l = {}) => `<div class="rep-row">
      <input type="text" list="link-labels" placeholder="Label" value="${esc(l.label || '')}" data-k="label" aria-label="Link label">
      <input type="url" placeholder="https://…" value="${esc(l.url || '')}" data-k="url" aria-label="Link URL">
      <span class="row-inline"><button type="button" class="icon-btn" data-up aria-label="Move up">↑</button><button type="button" class="icon-btn" data-del aria-label="Remove link">✕</button></span></div>`;
  return `<div class="repeater" data-links>${links.map(row).join('')}</div>
    <datalist id="link-labels">${LINK_LABELS.map((l) => `<option value="${l}">`).join('')}</datalist>
    <button type="button" class="btn ghost sm" data-addlink style="justify-self:start">+ Add link</button>`;
}
function wireRepeater(scope, onChange = () => {}) {
  const box = $('[data-links]', scope);
  scope.addEventListener('click', (e) => {
    if (e.target.matches('[data-addlink]')) { box.insertAdjacentHTML('beforeend', $('[data-links]', document.createRange().createContextualFragment(linkRepeater([{}]))).innerHTML); onChange(); }
    if (e.target.matches('[data-del]')) { e.target.closest('.rep-row').remove(); onChange(); }
    if (e.target.matches('[data-up]')) { const r = e.target.closest('.rep-row'); r.previousElementSibling && r.parentNode.insertBefore(r, r.previousElementSibling); onChange(); }
  });
  box.addEventListener('input', onChange);
}
const readLinks = (scope) => $$('[data-links] .rep-row', scope).map((r) => ({ label: $('[data-k=label]', r).value.trim(), url: $('[data-k=url]', r).value.trim() })).filter((l) => l.label || l.url);

function dropzone(kind, label) {
  return `<div class="dropzone" tabindex="0" role="button" data-drop="${kind}">${esc(label)}<br><small>gif · mp4 · mov · webm · png · jpg — converted automatically</small><input type="file" hidden accept=".gif,.mp4,.mov,.webm,.png,.jpg,.jpeg,.webp"></div>`;
}
function wireDrop(scope, kind, nameFn, onDone) {
  const z = $(`[data-drop="${kind}"]`, scope); if (!z) return;
  const input = $('input', z);
  const upload = async (file) => {
    if (!file) return;
    z.textContent = `Converting ${file.name}…`;
    try {
      const r = await api('POST', `/api/upload?kind=${kind}&name=${encodeURIComponent(nameFn() || file.name)}`, file, { 'x-filename': encodeURIComponent(file.name) });
      onDone(r); toast('Media converted');
    } catch (e) { toast('Upload failed', { err: true, detail: e.message }); }
    z.innerHTML = 'Replace: drop another file or click';
  };
  z.addEventListener('click', () => input.click());
  z.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), input.click()));
  input.addEventListener('change', () => upload(input.files[0]));
  z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('over'); });
  z.addEventListener('dragleave', () => z.classList.remove('over'));
  z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('over'); upload(e.dataTransfer.files[0]); });
}

// ---------------------------------------------------------------- publications
function pubRowHtml(p, i, sameYearPrev, sameYearNext) {
  const sec = p.section && p.section !== 'main' ? `<span class="pill">${esc(p.section)}</span>` : '';
  return `<div class="li">
    ${mediaHtml(p.media, p.short || '')}
    <div><div class="li-title">${esc(p.title)}${sec}${p.award ? '<span class="pill new">award</span>' : ''}${p.media ? '' : '<span class="pill warn">no figure</span>'}</div>
      <div class="li-sub">${esc(p.authors.join(', '))}</div>
      <div class="li-sub meta">${esc(p.venue)} · ${esc(p.id)}</div></div>
    <div class="li-actions">
      <button class="icon-btn" data-act="up" data-i="${i}" ${sameYearPrev ? '' : 'disabled'} aria-label="Move up">↑</button>
      <button class="icon-btn" data-act="down" data-i="${i}" ${sameYearNext ? '' : 'disabled'} aria-label="Move down">↓</button>
      <button class="btn ghost sm" data-act="edit" data-i="${i}">Edit</button>
      <button class="btn danger sm" data-act="del" data-i="${i}" aria-label="Delete ${esc(p.short || p.title)}">Delete</button>
    </div></div>`;
}
function renderPubs() {
  const q = norm(sessionStorage.getItem('pubq') || '');
  const pubs = D.publications;
  let html = `<div class="ad-h"><div><h1>Publications</h1><p>${pubs.length} papers · ${pubs.filter((p) => !p.media).length} without a figure (shown as an empty box)</p></div>
    <div class="ad-tools"><input type="search" id="pubq" placeholder="Filter by title, author, venue…" value="${esc(sessionStorage.getItem('pubq') || '')}" style="width:260px" aria-label="Filter publications">
    <button class="btn" id="addpub">+ Add paper</button></div></div><div class="list">`;
  let last = null;
  pubs.forEach((p, i) => {
    if (q && !norm([p.title, p.authors.join(' '), p.venue, p.id].join(' ')).includes(q)) return;
    if (p.year !== last) { html += `<div class="yr">${p.year}</div>`; last = p.year; }
    html += pubRowHtml(p, i, pubs[i - 1]?.year === p.year, pubs[i + 1]?.year === p.year);
  });
  view.innerHTML = html + '</div>';
  $('#pubq').addEventListener('input', (e) => { sessionStorage.setItem('pubq', e.target.value); const pos = e.target.selectionStart; renderPubs(); const n = $('#pubq'); n.focus(); n.setSelectionRange(pos, pos); });
  $('#addpub').addEventListener('click', () => pubDialog(null));
  viewClick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const i = Number(b.dataset.i), p = D.publications[i];
    if (b.dataset.act === 'edit') pubDialog(i);
    if (b.dataset.act === 'del' && (await ask({ title: 'Delete paper?', message: `“${p.title}” will be removed from the site. A backup of publications.yaml is kept in data/.history.`, ok: 'Delete', danger: true }))) { D.publications.splice(i, 1); await save('publications'); renderPubs(); }
    if (b.dataset.act === 'up' || b.dataset.act === 'down') {
      const j = b.dataset.act === 'up' ? i - 1 : i + 1;
      [D.publications[i], D.publications[j]] = [D.publications[j], D.publications[i]];
      await save('publications', { quiet: true }); renderPubs();
    }
  };
}

/** index: existing position, or null for a new paper. opts.prefill: suggested fields; opts.onSaved(pub) */
function pubDialog(index, { prefill = null, onSaved = null, newsText = '' } = {}) {
  const editing = index !== null && index !== undefined;
  const p = clone(editing ? D.publications[index] : { title: '', authors: [], venue: '', year: new Date().getFullYear(), links: [], topics: [], ...(prefill || {}) });
  let media = p.media ? clone(p.media) : null;
  const opts = D.mediaFiles.filter((f) => f.endsWith('.mp4') || (f.endsWith('.webp') && !D.mediaFiles.includes(f.replace('.webp', '.mp4'))));
  openDialog(editing ? 'Edit paper' : 'Add paper', `
    <div class="row-inline"><input type="text" id="ax" placeholder="arXiv id or URL, or a title — fills the form from arXiv" aria-label="arXiv lookup"><button type="button" class="btn ghost" id="axgo">Fill from arXiv</button></div>
    <label class="f"><span>Title</span><input type="text" name="title" value="${esc(p.title)}" required></label>
    <label class="f"><span>Authors <small>(one per line or comma-separated; group members are highlighted on the site)</small></span><textarea name="authors" rows="3">${esc(p.authors.join(', '))}</textarea></label>
    <div class="grid3">
      <label class="f"><span>Venue <small>e.g. CVPR 2026, Preprint</small></span><input type="text" name="venue" value="${esc(p.venue)}"></label>
      <label class="f"><span>Year</span><input type="number" name="year" min="1990" max="2100" value="${esc(p.year)}"></label>
      <label class="f"><span>Section</span><select name="section">${['main', 'workshop', 'preprint'].map((s) => `<option ${((p.section || 'main') === s) ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
    </div>
    <div class="grid3">
      <label class="f"><span>Award <small>(optional, shown in accent)</small></span><input type="text" name="award" value="${esc(p.award || '')}"></label>
      <label class="f"><span>Short name</span><input type="text" name="short" value="${esc(p.short || '')}"></label>
      <label class="f"><span>ID <small>(URL anchor)</small></span><input type="text" name="id" value="${esc(p.id || '')}" ${editing ? '' : 'placeholder="auto"'}></label>
    </div>
    <fieldset class="f checks" style="border:0;padding:0;margin:0"><legend class="hint" style="margin-bottom:6px">Topics (used by the Index filter)</legend>${Object.entries(TOPICS).map(([k, v]) => `<label><input type="checkbox" name="topics" value="${k}" ${(p.topics || []).includes(k) ? 'checked' : ''}> ${v}</label>`).join('')}</fieldset>
    <div><div class="hint" style="margin-bottom:6px">Links</div>${linkRepeater(p.links || [])}</div>
    <div><div class="hint" style="margin-bottom:6px">Figure or teaser: a method figure, or a looping clip. Leave empty for a blank box.</div>
      <div class="media-box"><div id="mprev">${mediaHtml(media, 'none yet')}</div>
      <div class="stack">${dropzone('media', 'Drop a method figure (png/jpg) or a GIF / video here, or click to upload')}
        <label class="f"><span>…or use an existing file</span><select id="mexist"><option value="">—</option>${opts.map((f) => `<option ${media?.src === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}</select></label>
        <div class="checks"><label><input type="checkbox" id="mfit" ${media?.fit === 'contain' ? 'checked' : ''}> Diagram (don't crop)</label><button type="button" class="btn ghost sm" id="mnone">Remove figure</button></div>
        <label class="f"><span>Alt text <small>(what the clip shows)</small></span><input type="text" id="malt" value="${esc(media?.alt || '')}"></label>
      </div></div></div>
    ${!editing ? `<div class="preview-box"><label class="checks"><input type="checkbox" id="addnews"> Also post a news item <small>(check the wording and the venue first)</small></label><textarea id="newstext" rows="2" style="margin-top:8px">${esc(newsText)}</textarea></div>` : ''}
    <div><div class="hint" style="margin-bottom:6px">Preview</div><div class="preview-box" id="pprev"></div></div>`, { wide: true });

  const f = $('form', dlg);
  const read = () => {
    const v = (n) => f.elements[n].value.trim();
    const out = { id: v('id') || slug(v('short') || v('title').split(':')[0]), ...(v('short') ? { short: v('short') } : {}), ...(v('section') !== 'main' ? { section: v('section') } : {}),
      title: v('title'), authors: v('authors').split(/\n|,(?![^()]*\))/).map((a) => a.trim()).filter(Boolean), venue: v('venue'), year: Number(v('year')) };
    if (v('award')) out.award = v('award');
    const topics = $$('[name=topics]:checked', f).map((c) => c.value); if (topics.length) out.topics = topics;
    out.links = readLinks(f);
    if (media) { media.fit = $('#mfit').checked ? 'contain' : undefined; media.alt = $('#malt').value.trim() || undefined; out.media = JSON.parse(JSON.stringify(media)); }
    return out;
  };
  const names = memberNames();
  const preview = () => {
    const x = read();
    $('#pprev').innerHTML = `<article class="paper">${mediaHtml(x.media, x.short || x.title)}<div class="paper-body"><h3 class="paper-title">${esc(x.title || 'Title')}</h3>
      <p class="authors">${x.authors.map((a) => `<span class="author${names.has(a) ? ' is-member' : ''}">${esc(a)}</span>`).join(', ')}</p>
      <p class="meta">${esc(x.venue)}${x.award ? ` · <span class="award">${esc(x.award)}</span>` : ''}</p>
      <p class="links">${x.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(' · ')}</p></div></article>`;
    $('#mprev').innerHTML = mediaHtml(x.media, 'none yet');
  };
  f.addEventListener('input', preview); wireRepeater(f, preview); preview();
  wireDrop(f, 'media', () => f.elements.short.value || f.elements.id.value || f.elements.title.value.split(':')[0], (r) => { media = r.media; if (r.media.type === 'image') $('#mfit').checked = true; preview(); });
  $('#mexist').addEventListener('change', (e) => { const s = e.target.value; media = !s ? null : s.endsWith('.mp4') ? { type: 'video', src: s, poster: s.replace('.mp4', '.webp') } : { type: 'image', src: s }; preview(); });
  $('#mnone').addEventListener('click', () => { media = null; $('#mexist').value = ''; preview(); });
  $('#axgo').addEventListener('click', async () => {
    const q = $('#ax').value.trim(); if (!q) return;
    $('#axgo').disabled = true;
    try {
      const { results } = await api('GET', `/api/arxiv?q=${encodeURIComponent(q)}`);
      if (!results.length) { toast('Nothing found on arXiv', { err: true }); return; }
      const s = results[0].suggested;
      f.elements.title.value = s.title; f.elements.authors.value = s.authors.join(', ');
      f.elements.venue.value = s.venue; f.elements.year.value = s.year;
      if (s.section) f.elements.section.value = s.section;
      if (!editing && !f.elements.id.value) f.elements.id.value = s.id;
      const box = $('[data-links]', f); box.innerHTML = '';
      const tmp = document.createRange().createContextualFragment(linkRepeater(s.links));
      box.append(...$('[data-links]', tmp).children);
      toast(`Filled from arXiv ${results[0].arxivId}${results[0].comment ? ' — ' + results[0].comment.slice(0, 80) : ''}`);
      preview();
    } catch (e) { toast('arXiv lookup failed', { err: true, detail: e.message }); } finally { $('#axgo').disabled = false; }
  });

  onDialogSave(async () => {
    const x = read();
    const before = clone(D.publications);
    if (editing) D.publications[index] = x;
    else {
      let at = D.publications.findIndex((q) => Number(q.year) <= x.year);
      if (at < 0) at = D.publications.length;
      D.publications.splice(at, 0, x);
    }
    try {
      const r = await api('PUT', '/api/save/publications', D.publications, { 'x-base-version': String(D.versions.publications) });
      D.versions.publications = r.version;
      dialogErrors([]);
      if (!editing && $('#addnews')?.checked && $('#newstext').value.trim()) {
        const now = new Date();
        D.news.items.unshift({ date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`, text: $('#newstext').value.trim() });
        await save('news', { quiet: true });
      }
      r.build?.ok === false ? toast('Saved, but the site build failed', { err: true, detail: r.build.stderr }) : toast(editing ? 'Paper updated' : 'Paper added');
      status('Saved publications.yaml · site rebuilt');
      onSaved?.(x);
      route();
      return true;
    } catch (e) {
      D.publications = before;
      dialogErrors(e.errors || [e.message]);
      return false;
    }
  });
}

// ---------------------------------------------------------------- inbox
function renderInbox() {
  const show = sessionStorage.getItem('inboxShow') || 'pending';
  const items = D.inbox.items.map((it, i) => ({ it, i })).filter(({ it }) => show === 'all' || it.status === 'pending');
  const pending = D.inbox.items.filter((i) => i.status === 'pending').length;
  view.innerHTML = `<div class="ad-h"><div><h1>Inbox</h1><p>${pending} waiting · from ${esc(D.inbox.source || 'imports')}</p></div>
    <div class="ad-tools"><select id="ishow" aria-label="Show"><option value="pending">Pending</option><option value="all" ${show === 'all' ? 'selected' : ''}>All (incl. added / dismissed)</option></select>
    <button class="btn ghost" id="paste">Paste from Google Scholar…</button></div></div>
    <div class="cards-in">${items.length ? items.map(({ it, i }) => inboxCard(it, i)).join('') : '<div class="empty list">Nothing waiting. Paste your Scholar list to check for new papers.</div>'}</div>`;
  $('#ishow').addEventListener('change', (e) => { sessionStorage.setItem('inboxShow', e.target.value); renderInbox(); });
  $('#paste').addEventListener('click', scholarPasteDialog);
  viewClick = async (e) => {
    const b = e.target.closest('[data-in]'); if (!b) return;
    const i = Number(b.dataset.i), it = D.inbox.items[i];
    if (b.dataset.in === 'review') {
      pubDialog(null, { prefill: it.suggested, newsText: newsFor(it.suggested), onSaved: async (pub) => { it.status = 'added'; it.added_as = pub.id; await save('inbox', { quiet: true }); updateBadge(); } });
    }
    if (b.dataset.in === 'apply') {
      const idx = D.publications.findIndex((p) => p.id === it.target);
      if (idx < 0) return toast(`“${it.target}” is no longer in publications`, { err: true });
      const before = clone(D.publications);
      Object.assign(D.publications[idx], it.changes);
      if (it.changes.section === 'main') delete D.publications[idx].section;
      if (await save('publications')) { it.status = 'added'; await save('inbox', { quiet: true }); renderInbox(); updateBadge(); } else D.publications = before;
    }
    if (b.dataset.in === 'dismiss' || b.dataset.in === 'restore') {
      it.status = b.dataset.in === 'dismiss' ? 'dismissed' : 'pending';
      await save('inbox', { quiet: true }); renderInbox(); updateBadge();
    }
    if (b.dataset.in === 'arxiv') {
      b.disabled = true;
      try {
        const q = it.suggested?.links?.find((l) => /arxiv/.test(l.url))?.url || it.scholar.title;
        const { results } = await api('GET', `/api/arxiv?q=${encodeURIComponent(q)}`);
        const r = results.find((x) => similar(x.suggested.title, it.scholar.title) > 0.7);
        if (!r) { toast('No matching arXiv entry', { err: true }); return; }
        it.suggested = { ...it.suggested, ...r.suggested, id: it.suggested?.id || r.suggested.id, topics: it.suggested?.topics };
        it.note = [it.note, `arXiv ${r.arxivId}: ${r.comment || 'no comment'}`].filter(Boolean).join(' · ');
        await save('inbox', { quiet: true }); renderInbox(); toast('Enriched from arXiv');
      } catch (err) { toast('arXiv lookup failed', { err: true, detail: err.message }); } finally { b.disabled = false; }
    }
  };
}
const newsFor = (s) => s ? `Our paper “${s.links?.[0]?.url ? `[${s.title}](${s.links[0].url})` : s.title}” ${/preprint/i.test(s.venue) ? 'is out as a preprint' : `is accepted at ${s.venue}`}!` : '';
function inboxCard(it, i) {
  const st = it.status;
  const sc = it.scholar || {};
  const acts = st === 'pending'
    ? (it.kind === 'update'
        ? `<button class="btn sm" data-in="apply" data-i="${i}">Apply update</button>`
        : `<button class="btn sm" data-in="review" data-i="${i}">Review &amp; add</button><button class="btn ghost sm" data-in="arxiv" data-i="${i}">Check arXiv</button>`) + `<button class="btn danger sm" data-in="dismiss" data-i="${i}">Dismiss</button>`
    : `<span class="pill">${esc(st)}${it.added_as ? ' as ' + esc(it.added_as) : ''}</span>${st === 'dismissed' ? `<button class="btn ghost sm" data-in="restore" data-i="${i}">Restore</button>` : ''}`;
  const changes = it.kind === 'update' ? `<div class="li-sub">Update <b>${esc(it.target)}</b>: ${Object.entries(it.changes || {}).map(([k, v]) => `${esc(k)} → “${esc(v)}”`).join(', ')}</div>` : '';
  const sug = it.suggested ? `<div class="li-sub meta">→ ${esc(it.suggested.venue)} · ${esc((it.suggested.links || []).map((l) => l.label).join(', ') || 'no links yet')}</div>` : '';
  return `<div class="card-in ${st !== 'pending' ? 'done' : ''}"><div>
      <div class="li-title">${esc(sc.title || it.suggested?.title)}<span class="pill ${it.kind === 'new' ? 'new' : 'warn'}">${it.kind === 'new' ? 'new paper' : 'update'}</span></div>
      <div class="src">${esc(sc.authors || '')} · ${esc(sc.venue || '')} · ${esc(sc.year || '')}</div>${sug}${changes}
      ${it.note ? `<div class="note">${esc(it.note)}</div>` : ''}</div>
    <div class="acts">${acts}</div></div>`;
}

/** Parse text copied from a Google Scholar profile page (Title / Authors / Venue / [cites] Year). */
function parseScholar(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const out = []; let buf = [];
  for (const l of lines) {
    const m = l.match(/^(?:(\d+)\s+)?(\d{4})$/);
    if (m && buf.length >= 2) {
      const [title, authors, venue] = buf.length >= 3 ? buf.slice(-3) : [...buf.slice(-2), ''];
      out.push({ title, authors, venue, year: Number(m[2]) });
      buf = [];
    } else if (!/^(TITLE|CITED BY|YEAR|Articles \d|SHOW MORE)/i.test(l)) buf.push(l);
  }
  return out;
}
function venueGuess(v, year) {
  const map = [[/Computer Vision and Pattern Recognition|\bCVPR\b/i, 'CVPR'], [/International Conference on Computer Vision|\bICCV\b/i, 'ICCV'], [/European Conference on Computer Vision|\bECCV\b/i, 'ECCV'],
    [/Neural Information Processing|NeurIPS/i, 'NeurIPS'], [/Learning Representations|ICLR/i, 'ICLR'], [/Pattern Analysis and Machine Intelligence|TPAMI/i, 'TPAMI'], [/International Journal of Computer Vision|IJCV/i, 'IJCV'],
    [/Winter Conference on Applications|WACV/i, 'WACV'], [/Asian Conference on Computer Vision|ACCV/i, 'ACCV'], [/British Machine Vision|BMVC/i, 'BMVC'], [/3D Vision|3DV/i, '3DV'], [/Robot Learning|CoRL/i, 'CoRL']];
  for (const [re, n] of map) if (re.test(v)) return `${n} ${year}`;
  return /arxiv/i.test(v) ? 'Preprint' : v;
}
function scholarPasteDialog() {
  openDialog('Import from Google Scholar', `
    <p class="hint">Open <a href="https://scholar.google.com/citations?user=g3UitywAAAAJ&hl=en&view_op=list_works&sortby=pubdate&pagesize=100" target="_blank" rel="noopener">the Scholar profile (sorted by year)</a>, select the list of articles, copy, and paste it here. Papers already on the site or already in the Inbox are skipped.</p>
    <textarea id="sch" rows="12" placeholder="Track-On2: Enhancing online point tracking with memory&#10;G Aydemir, W Xie, F Güney&#10;IEEE Transactions on Pattern Analysis and Machine Intelligence&#10;16 2026"></textarea>
    <div id="schres" class="hint"></div>`);
  $('[data-ok]', dlg).textContent = 'Add to Inbox';
  const known = () => [...D.publications.map((p) => p.title), ...D.inbox.items.map((i) => i.scholar?.title || i.suggested?.title)];
  const compute = () => {
    const parsed = parseScholar($('#sch').value);
    const fresh = [];
    for (const s of parsed) if (!known().some((t) => similar(t, s.title) >= 0.85) && !fresh.some((f) => similar(f.title, s.title) >= 0.85)) fresh.push(s);
    $('#schres').textContent = parsed.length ? `${parsed.length} entries parsed · ${fresh.length} new` : '';
    return fresh;
  };
  $('#sch').addEventListener('input', compute);
  onDialogSave(async () => {
    const fresh = compute();
    if (!fresh.length) { dialogErrors(['No new papers found in the pasted text.']); return false; }
    for (const s of fresh) {
      const authors = s.authors.split(/,\s*/).map(expandAuthor);
      D.inbox.items.unshift({ kind: 'new', status: 'pending', scholar: s,
        suggested: { id: slug(s.title.split(':')[0]), title: s.title, authors, venue: venueGuess(s.venue, s.year), year: s.year, ...(/arxiv/i.test(s.venue) ? { section: 'preprint' } : {}), links: [] } });
    }
    D.inbox.source = `Google Scholar paste, ${new Date().toISOString().slice(0, 10)}`;
    const ok = await save('inbox', { quiet: true });
    if (ok) { toast(`${fresh.length} new paper(s) added to the Inbox — use “Check arXiv” to fill links`); renderInbox(); updateBadge(); }
    return ok;
  });
}

// ---------------------------------------------------------------- people
function renderPeople() {
  const P = D.people;
  sortStudents();
  const pic = (m) => m.photo ? `<div class="portrait" style="aspect-ratio:1/1;width:64px"><img src="/assets/media/people/${esc(m.photo)}" alt=""></div>` : `<div class="portrait placeholder" style="aspect-ratio:1/1;width:64px"><span class="ph-label">Photo</span></div>`;
  view.innerHTML = `<div class="ad-h"><div><h1>People</h1></div>
    <div class="ad-tools"><button class="btn" id="addstu">+ Add student</button></div></div>
    <h2 class="ad-sec">PI <button class="btn ghost sm" id="editpi">Edit PI</button></h2>
    <div class="list"><div class="li" style="grid-template-columns:64px 1fr">${pic(P.pi)}<div><div class="li-title">${esc(P.pi.name)}</div><div class="li-sub">${esc(P.pi.title || '')}</div></div></div></div>
    <h2 class="ad-sec">${esc(P.students.heading)}</h2>
    <div class="list">${P.students.members.map((m, i) => `<div class="li" style="grid-template-columns:64px minmax(0,1fr) auto">${pic(m)}
      <div><div class="li-title">${esc(m.name)}</div><div class="li-sub row-inline" style="flex-wrap:wrap">
        <select data-role="${i}" aria-label="Position of ${esc(m.name)}" style="width:auto;padding:4px 8px;font-size:14px"><option value="">Position…</option>${[...new Set([...ROLES, ...(m.role ? [m.role] : [])])].map((r) => `<option ${m.role === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>
        <span>${(m.links || []).map((l) => esc(l.label)).join(' · ') || 'no links'}</span></div></div>
      <div class="li-actions">${moveBtns(P.students.members, i, (a, b) => roleRank(a) === roleRank(b), `data-p`, m.name)}<button class="btn ghost sm" data-p="edit" data-i="${i}">Edit</button>
      <button class="btn ghost sm" data-p="grad" data-i="${i}">Move to alumni</button><button class="btn danger sm" data-p="del" data-i="${i}">Delete</button></div></div>`).join('') || '<div class="empty">No students</div>'}</div>
    <h2 class="ad-sec">${esc(P.alumni.heading)} <span class="row-inline"><button class="btn ghost sm" data-addrow="alumni">+ Add</button><button class="btn sm" data-saverows="alumni">Save</button></span></h2>
    ${rowsTable('alumni', P.alumni.members, [['name', 'Name'], ['now', 'Now (e.g. “now at NVIDIA”)']], { move: true })}`;
  $('#addstu').addEventListener('click', () => studentDialog(null));
  $('#editpi').addEventListener('click', piDialog);
  viewInput = (e) => { if (e.target.closest('[data-rows]')) { dirty.add('people'); status('Unsaved changes in People'); } };
  $$('[data-role]', view).forEach((sel) => sel.addEventListener('change', async () => {
    const m = D.people.students.members[Number(sel.dataset.role)];
    const before = m.role;
    sel.value ? (m.role = sel.value) : delete m.role;
    const order = [...D.people.students.members];
    sortStudents();
    if (!(await save('people', { quiet: true }))) { before ? (m.role = before) : delete m.role; D.people.students.members = order; }
    else toast(`${m.name}: ${m.role || 'no position'}`);
    renderPeople();
  }));
  viewClick = async (e) => {
    const add = e.target.closest('[data-addrow]');
    if (add) { readRows(); D.people[add.dataset.addrow].members.push({ name: '' }); renderPeople(); $$(`[data-rows="${add.dataset.addrow}"] input`).at(-2)?.focus(); return; }
    const sv = e.target.closest('[data-saverows]');
    if (sv) { readRows(); D.people.alumni.members = D.people.alumni.members.filter((m) => m.name); if (await save('people')) renderPeople(); return; }
    const rm = e.target.closest('[data-rmrow]');
    if (rm) { readRows(); D.people[rm.dataset.g].members.splice(Number(rm.dataset.rmrow), 1); dirty.add('people'); renderPeople(); status('Unsaved changes in People'); return; }
    const mv = e.target.closest('[data-mvrow]');
    if (mv) {
      readRows();
      const a = D.people.alumni.members, k = Number(mv.dataset.i), j = k + (mv.dataset.mvrow === 'up' ? -1 : 1);
      if (j < 0 || j >= a.length) return;
      const before = clone(a);
      [a[k], a[j]] = [a[j], a[k]];
      D.people.alumni.members = a.filter((x) => x.name);
      if (!(await save('people', { quiet: true }))) D.people.alumni.members = before;
      renderPeople();
      $(`[data-mvrow="${mv.dataset.mvrow}"][data-i="${j}"]`)?.focus();
      return;
    }
    const b = e.target.closest('[data-p]'); if (!b) return;
    const i = Number(b.dataset.i), m = D.people.students.members[i];
    if (b.dataset.p === 'edit') studentDialog(i);
    if (b.dataset.p === 'up' || b.dataset.p === 'down') {
      const a = D.people.students.members, j = i + (b.dataset.p === 'up' ? -1 : 1);
      if (j < 0 || j >= a.length || roleRank(a[i]) !== roleRank(a[j])) return;
      const before = [...a];
      [a[i], a[j]] = [a[j], a[i]];
      if (!(await save('people', { quiet: true }))) D.people.students.members = before;
      renderPeople();
      $(`[data-p="${b.dataset.p}"][data-i="${j}"]`)?.focus();
    }
    if (b.dataset.p === 'del' && (await ask({ title: `Remove ${m.name}?`, message: 'They will be removed from the People page (not moved to alumni).', ok: 'Remove', danger: true }))) { D.people.students.members.splice(i, 1); await save('people'); renderPeople(); }
    if (b.dataset.p === 'grad') {
      const now = await ask({ title: `Move ${m.name} to alumni`, message: 'Shown after the name on the People page, e.g. “Nazir Nayal (now at MPI for Informatics)”. Leave as is if unknown.', input: { label: 'Where are they now?', value: 'now at ', placeholder: 'now at …' }, ok: 'Move to alumni' });
      if (now === null) return;
      const before = clone(D.people);
      D.people.students.members.splice(i, 1);
      const alum = { name: m.name }; // role is not carried over; alumni show “now at …”
      if (now && now.trim() !== 'now at') alum.now = now.trim();
      if (m.aliases) alum.aliases = m.aliases;
      if (m.links?.length) alum.links = m.links;
      D.people.alumni.members.unshift(alum);
      if (await save('people')) toast(`${m.name} moved to alumni`); else D.people = before;
      renderPeople();
    }
  };
}
// ↑/↓ buttons; `same(a, b)` says whether two neighbours may swap. Invisible stand-ins keep the columns aligned.
function moveBtns(list, i, same, attr, name) {
  const btn = (dir, j) => j >= 0 && j < list.length && same(list[i], list[j])
    ? `<button class="icon-btn" ${attr}="${dir}" data-i="${i}" aria-label="Move ${esc(name || 'row')} ${dir}">${dir === 'up' ? '↑' : '↓'}</button>`
    : `<span class="icon-btn" aria-hidden="true" style="visibility:hidden">${dir === 'up' ? '↑' : '↓'}</span>`;
  return btn('up', i - 1) + btn('down', i + 1);
}
function rowsTable(g, rows, cols, { move = false } = {}) {
  return `<div class="list" data-rows="${g}">${rows.map((r, i) => `<div class="li compact" style="grid-template-columns:${cols.map(() => 'minmax(0,1fr)').join(' ')} auto">
    ${cols.map(([k, l]) => `<input type="text" data-k="${k}" value="${esc(r[k] || '')}" placeholder="${esc(l)}" aria-label="${esc(l)}">`).join('')}
    <div class="row-inline">${move ? moveBtns(rows, i, () => true, 'data-mvrow', r.name) : ''}<button class="icon-btn" data-rmrow="${i}" data-g="${g}" aria-label="Remove">✕</button></div></div>`).join('') || '<div class="empty">None</div>'}</div>`;
}
function readRows() {
  for (const box of $$('[data-rows]')) {
    const g = box.dataset.rows;
    $$('.li', box).forEach((row, i) => { const m = D.people[g].members[i]; $$('input', row).forEach((inp) => { const v = inp.value.trim(); v ? (m[inp.dataset.k] = v) : delete m[inp.dataset.k]; }); });
  }
}
function studentDialog(i) {
  const editing = i !== null;
  const m = clone(editing ? D.people.students.members[i] : { name: '', links: [] });
  let photo = m.photo || null;
  openDialog(editing ? `Edit ${m.name}` : 'Add student', `
    <div class="grid2"><label class="f"><span>Name</span><input type="text" name="name" value="${esc(m.name)}" required></label>
    <label class="f"><span>Position <small>(shown under the name)</small></span><select name="role"><option value="">—</option>${[...new Set([...ROLES, ...(m.role ? [m.role] : [])])].map((r) => `<option ${m.role === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label></div>
    <label class="f"><span>Other spellings in author lists <small>(comma-separated, optional)</small></span><input type="text" name="aliases" value="${esc((m.aliases || []).join(', '))}"></label>
    <div><div class="hint" style="margin-bottom:6px">Links (Website, Scholar, GitHub…)</div>${linkRepeater(m.links || [])}</div>
    <div class="media-box"><div id="phprev"></div>${dropzone('person', 'Drop a portrait here (cropped to a square)')}</div>`);
  const f = $('form', dlg);
  const pv = () => ($('#phprev').innerHTML = photo ? `<div class="portrait" style="aspect-ratio:1/1;width:140px"><img src="/assets/media/people/${esc(photo)}?${Date.now()}" alt=""></div>` : `<div class="portrait placeholder" style="aspect-ratio:1/1;width:140px"><span class="ph-label">Photo</span></div>`);
  pv(); wireRepeater(f);
  wireDrop(f, 'person', () => f.elements.name.value, (r) => { photo = r.photo; pv(); });
  onDialogSave(async () => {
    const out = { name: f.elements.name.value.trim() };
    if (f.elements.role.value) out.role = f.elements.role.value;
    const aliases = f.elements.aliases.value.split(',').map((s) => s.trim()).filter(Boolean); if (aliases.length) out.aliases = aliases;
    const links = readLinks(f); if (links.length) out.links = links;
    if (photo) out.photo = photo;
    if (!out.name) { dialogErrors(['Name is required']); return false; }
    const before = clone(D.people);
    editing ? (D.people.students.members[i] = out) : D.people.students.members.push(out);
    if (await save('people')) { renderPeople(); return true; }
    D.people = before; return false;
  });
}
function piDialog() {
  const pi = clone(D.people.pi);
  let photo = pi.photo || null;
  openDialog('Edit PI', `
    <div class="grid2"><label class="f"><span>Name</span><input type="text" name="name" value="${esc(pi.name)}"></label>
    <label class="f"><span>Title</span><input type="text" name="title" value="${esc(pi.title || '')}"></label></div>
    <label class="f"><span>Bio <small>(blank line between paragraphs; links as [text](url))</small></span><textarea name="bio" rows="9">${esc(pi.bio.join('\n\n'))}</textarea></label>
    <div><div class="hint" style="margin-bottom:6px">Links</div>${linkRepeater(pi.links || [])}</div>
    <div class="media-box"><div id="phprev"></div>${dropzone('person', 'Drop a portrait here')}</div>`, { wide: true });
  const f = $('form', dlg); wireRepeater(f);
  const pv = () => ($('#phprev').innerHTML = photo ? `<div class="portrait" style="aspect-ratio:1/1;width:140px"><img src="/assets/media/people/${esc(photo)}?${Date.now()}" alt=""></div>` : `<div class="portrait placeholder" style="aspect-ratio:1/1;width:140px"><span class="ph-label">Photo</span></div>`);
  pv(); wireDrop(f, 'person', () => f.elements.name.value, (r) => { photo = r.photo; pv(); });
  onDialogSave(async () => {
    const before = clone(D.people);
    Object.assign(D.people.pi, { name: f.elements.name.value.trim(), title: f.elements.title.value.trim(), bio: f.elements.bio.value.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean), links: readLinks(f) });
    photo ? (D.people.pi.photo = photo) : delete D.people.pi.photo;
    if (await save('people')) { renderPeople(); return true; }
    D.people = before; return false;
  });
}

// ---------------------------------------------------------------- news
function newsForm(n = {}) {
  const [y, mth] = String(n.date || '').split('-');
  const now = new Date();
  const val = n.date ? (mth ? `${y}-${mth}` : `${y}-01`) : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return `<div class="grid3">
      <label class="f"><span>Month</span><input type="month" name="date" value="${val}"></label>
      <label class="f"><span>Language</span><select name="lang"><option value="en">English</option><option value="tr" ${n.lang === 'tr' ? 'selected' : ''}>Türkçe</option></select></label>
      <div class="checks" style="align-self:end;padding-bottom:8px"><label><input type="checkbox" name="yearonly" ${n.date && !mth ? 'checked' : ''}> Year only</label><label><input type="checkbox" name="approx" ${n.approx ? 'checked' : ''}> Approximate</label></div></div>
    <label class="f"><span>Text <small>— links: [text](https://…), bold: **text**</small></span><textarea name="text" rows="3">${esc(n.text || '')}</textarea></label>
    <div><div class="hint" style="margin-bottom:6px">Preview</div><div class="md-preview" data-mdp>${md(n.text || '')}</div></div>`;
}
function readNews(f) {
  const d = f.elements.date.value || `${new Date().getFullYear()}`;
  const out = { date: f.elements.yearonly.checked ? d.slice(0, 4) : d, text: f.elements.text.value.trim() };
  if (f.elements.approx.checked) out.approx = true;
  if (f.elements.lang.value === 'tr') out.lang = 'tr';
  return out;
}
function renderNews() {
  const N = D.news;
  view.innerHTML = `<div class="ad-h"><div><h1>News</h1><p>${N.items.length} items · newest ${N.home_count} on the home page, ${N.latest_count} under “Latest”, the rest in the archive</p></div>
    <div class="ad-tools"><label class="hint">Home <input type="number" id="hc" value="${N.home_count}" min="1" max="20" style="width:64px"></label><label class="hint">Latest <input type="number" id="lc" value="${N.latest_count}" min="1" max="50" style="width:64px"></label></div></div>
    <form class="list" id="addnews" style="padding:16px;display:grid;gap:12px"><b style="color:var(--ink)">Add news item</b>${newsForm()}<div><button class="btn">Add to top</button></div></form>
    <h2 class="ad-sec">All items</h2>
    <div class="list">${N.items.map((n, i) => `<div class="li compact" style="grid-template-columns:90px minmax(0,1fr) auto">
      <span class="meta">${esc(n.approx ? 'c. ' + String(n.date).slice(0, 4) : n.date)}${n.lang === 'tr' ? ' · TR' : ''}</span>
      <div class="li-sub" style="margin:0">${md(n.text)}</div>
      <div class="li-actions"><button class="icon-btn" data-n="up" data-i="${i}" aria-label="Move up" ${i ? '' : 'disabled'}>↑</button><button class="icon-btn" data-n="down" data-i="${i}" aria-label="Move down">↓</button>
      <button class="btn ghost sm" data-n="edit" data-i="${i}">Edit</button><button class="btn danger sm" data-n="del" data-i="${i}">Delete</button></div></div>`).join('')}</div>`;
  const form = $('#addnews');
  form.addEventListener('input', () => ($('[data-mdp]', form).innerHTML = md(form.elements.text.value)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const n = readNews(form); if (!n.text) return toast('Write something first', { err: true });
    D.news.items.unshift(n);
    if (await save('news')) renderNews(); else D.news.items.shift();
  });
  for (const [id, k] of [['#hc', 'home_count'], ['#lc', 'latest_count']]) $(id).addEventListener('change', async (e) => { D.news[k] = Number(e.target.value); await save('news'); });
  viewClick = async (e) => {
    const b = e.target.closest('[data-n]'); if (!b) return;
    const i = Number(b.dataset.i), a = D.news.items;
    if (b.dataset.n === 'up' && i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; await save('news', { quiet: true }); return renderNews(); }
    if (b.dataset.n === 'down' && i < a.length - 1) { [a[i + 1], a[i]] = [a[i], a[i + 1]]; await save('news', { quiet: true }); return renderNews(); }
    if (b.dataset.n === 'del' && (await ask({ title: 'Delete this news item?', message: String(a[i].text).slice(0, 160), ok: 'Delete', danger: true }))) { a.splice(i, 1); await save('news'); return renderNews(); }
    if (b.dataset.n === 'edit') {
      openDialog('Edit news item', newsForm(a[i]));
      const f = $('form', dlg);
      f.addEventListener('input', () => ($('[data-mdp]', f).innerHTML = md(f.elements.text.value)));
      onDialogSave(async () => { const before = clone(a[i]); a[i] = { ...readNews(f), ...(before.date_label ? { date_label: before.date_label } : {}) }; if (await save('news')) { renderNews(); return true; } a[i] = before; return false; });
    }
  };
}

// ---------------------------------------------------------------- home & positions
function renderPages() {
  const S = D.site, P = S.positions;
  view.innerHTML = `<div class="ad-h"><div><h1>Home &amp; positions</h1><p>Text on the home page and the Join us page.</p></div></div>
    <form class="list stack" id="pages" style="padding:18px">
      <label class="f"><span>Home: mission <small>— {short} becomes the accent-coloured “${esc(S.short)}”</small></span><textarea name="mission" rows="4">${esc(S.mission)}</textarea></label>
      <label class="f"><span>Home: join line</span><textarea name="join_line" rows="3">${esc(S.join_line)}</textarea></label>
      <label class="f"><span>Join us: intro</span><textarea name="intro" rows="2">${esc(P.intro)}</textarea></label>
      <label class="f"><span>Join us: requirements lead-in</span><textarea name="expect" rows="2">${esc(P.expect)}</textarea></label>
      <label class="f"><span>Join us: skills <small>(one per line)</small></span><textarea name="skills" rows="5">${esc(P.skills.join('\n'))}</textarea></label>
      <label class="f"><span>Join us: how to apply</span><textarea name="apply" rows="3">${esc(P.apply)}</textarea></label>
      <div><button class="btn">Save</button></div></form>`;
  const f = $('#pages');
  f.addEventListener('input', () => { dirty.add('site'); status('Unsaved changes'); });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = (n) => f.elements[n].value.trim();
    Object.assign(D.site, { mission: v('mission'), join_line: v('join_line') });
    Object.assign(D.site.positions, { intro: v('intro'), expect: v('expect'), apply: v('apply'), skills: v('skills').split('\n').map((s) => s.trim()).filter(Boolean) });
    await save('site');
  });
}

async function renderHistory() {
  const { files } = await api('GET', '/api/history');
  view.innerHTML = `<div class="ad-h"><div><h1>History</h1><p>Every save keeps the previous version of the file in <code>data/.history/</code>. To roll back, copy a file back over <code>data/&lt;name&gt;.yaml</code>.</p></div></div>
    <div class="list">${files.map((f) => `<div class="li compact"><code>${esc(f)}</code></div>`).join('') || '<div class="empty">No saves yet</div>'}</div>`;
}

// ---------------------------------------------------------------- boot
try {
  D = await api('GET', '/api/data');
  status('Ready');
  route();
} catch (e) {
  status('Could not load data', true);
  view.innerHTML = `<div class="errors">${esc(e.message)}</div>`;
}
