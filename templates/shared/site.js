// Shared behaviour for all variants. Progressive enhancement only: every page
// works without JS (videos show their poster, the index shows inline teasers).
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = mq.matches;
  let pausedByUser = false;
  try { pausedByUser = localStorage.getItem('avg-motion') === 'off'; } catch {}

  // ---------- research loops ----------
  const videos = new Set();
  const visible = new WeakMap();

  function playButton(v) {
    if (v.parentElement.querySelector('.play-btn')) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'play-btn';
    b.textContent = 'Play';
    b.setAttribute('aria-label', 'Play video: ' + (v.getAttribute('aria-label') || 'research clip'));
    b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (v.paused) { v.preload = 'auto'; v.play().catch(() => {}); b.textContent = 'Pause'; }
      else { v.pause(); b.textContent = 'Play'; }
    });
    v.parentElement.appendChild(b);
  }

  const autoplayAllowed = () => !reduced && !pausedByUser;

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        for (const e of entries) {
          visible.set(e.target, e.isIntersecting);
          if (!autoplayAllowed()) continue;
          if (e.isIntersecting) { e.target.preload = 'auto'; e.target.play().catch(() => {}); }
          else e.target.pause();
        }
      }, { rootMargin: '120px 0px' })
    : null;

  function register(v) {
    if (videos.has(v)) return;
    videos.add(v);
    if (autoplayAllowed()) { io ? io.observe(v) : v.play().catch(() => {}); }
    else { playButton(v); io && io.observe(v); }
  }
  function applyMotion() {
    reels?.forEach((r) => r.apply());
    for (const v of videos) {
      if (autoplayAllowed()) {
        v.parentElement.querySelector('.play-btn')?.remove();
        if (visible.get(v) || !io) { v.preload = 'auto'; v.play().catch(() => {}); }
      } else { v.pause(); playButton(v); }
    }
    const t = document.querySelector('[data-motion-toggle]');
    if (t) { t.setAttribute('aria-pressed', String(!autoplayAllowed())); t.textContent = autoplayAllowed() ? 'Pause videos' : 'Play videos'; }
  }
  document.querySelectorAll('video[data-autoplay]').forEach(register);
  mq.addEventListener?.('change', (e) => { reduced = e.matches; applyMotion(); });
  var reels; // assigned below (hoisted for applyMotion)

  // ---------- home reel: crossfade through several clips ----------
  const MIN_SHOW = 5; // seconds; short clips replay until shown at least this long
  reels = [];
  document.querySelectorAll('[data-reel]').forEach((box) => {
    const items = [...box.querySelectorAll('.reel-item')];
    const foot = box.nextElementSibling;
    const dots = foot ? [...foot.querySelectorAll('.reel-dot')] : [];
    const link = foot?.querySelector('[data-reel-link]');
    const r = { box, items, i: 0, shownAt: 0, inView: true };
    const show = (n, { play = autoplayAllowed() } = {}) => {
      const prev = items[r.i];
      r.i = (n + items.length) % items.length;
      const v = items[r.i];
      items.forEach((x, k) => { x.classList.toggle('is-on', k === r.i); x.toggleAttribute('aria-hidden', k !== r.i); });
      dots.forEach((d, k) => d.setAttribute('aria-pressed', String(k === r.i)));
      if (link) { link.textContent = v.dataset.caption; link.href = v.dataset.href; }
      if (prev !== v) prev.pause();
      r.shownAt = performance.now();
      if (play && r.inView) { v.preload = 'auto'; v.currentTime = 0; v.play().catch(() => {}); }
      const next = items[(r.i + 1) % items.length];
      if (next.preload === 'none') next.preload = 'auto'; // warm up the next clip
    };
    items.forEach((v) => v.addEventListener('ended', () => {
      if (!autoplayAllowed()) return;
      if ((performance.now() - r.shownAt) / 1000 < MIN_SHOW) { v.currentTime = 0; v.play().catch(() => {}); }
      else show(r.i + 1);
    }));
    dots.forEach((d) => d.addEventListener('click', () => show(Number(d.dataset.i))));
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => {
      r.inView = e.isIntersecting;
      const v = items[r.i];
      if (e.isIntersecting && autoplayAllowed()) v.play().catch(() => {}); else v.pause();
    }).observe(box);
    r.apply = () => { const v = items[r.i]; autoplayAllowed() && r.inView ? (v.preload = 'auto', v.play().catch(() => {})) : v.pause(); };
    reels.push(r);
    show(0);
  });

  // global motion toggle (WCAG 2.2.2) — lives in the footer
  const foot = document.querySelector('.site-footer .demo-note');
  if (foot && document.querySelector('video[data-autoplay], [data-reel]')) {
    const t = document.createElement('button');
    t.type = 'button'; t.className = 'motion-toggle meta'; t.dataset.motionToggle = '';
    t.addEventListener('click', () => {
      pausedByUser = autoplayAllowed();
      try { localStorage.setItem('avg-motion', pausedByUser ? 'off' : 'on'); } catch {}
      if (!pausedByUser && reduced) reduced = false; // explicit user choice wins
      applyMotion();
    });
    foot.after(t);
    applyMotion();
  }

  // ---------- variant C: index preview panel + topic filter ----------
  const panel = document.querySelector('.ix-panel-inner');
  if (panel) {
    let active = null;
    const show = (row) => {
      if (!row || row === active) return;
      active?.classList.remove('is-active');
      active = row; row.classList.add('is-active');
      const tpl = row.querySelector('template.ix-tpl');
      panel.innerHTML = tpl.innerHTML;
      panel.querySelectorAll('video[data-autoplay]').forEach((v) => {
        if (autoplayAllowed()) { v.preload = 'auto'; v.play().catch(() => {}); } else playButton(v);
      });
    };
    document.querySelectorAll('.ix-row').forEach((row) => {
      row.addEventListener('mouseenter', () => show(row));
      row.addEventListener('focusin', () => show(row));
    });
  }

  const chips = document.querySelector('[data-filter]');
  if (chips) {
    chips.hidden = false;
    const rows = [...document.querySelectorAll('.ix-row')];
    const count = document.querySelector('[data-count]');
    const years = (list) => {
      // re-show the year label on the first visible row of each year
      let last = null;
      for (const r of list) {
        if (r.hidden) continue;
        const y = r.querySelector('.ix-year');
        const yr = y.textContent.trim();
        y.dataset.year ||= yr;
        const show = y.dataset.year !== last;
        y.innerHTML = show ? y.dataset.year : `<span class="visually-hidden">${y.dataset.year}</span>`;
        last = y.dataset.year;
      }
    };
    rows.forEach((r) => (r.querySelector('.ix-year').dataset.year = r.querySelector('.ix-year').textContent.trim()));
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-topic]');
      if (!b) return;
      chips.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      const t = b.dataset.topic;
      let n = 0;
      for (const r of rows) {
        const on = t === 'all' || r.dataset.topics.split(' ').includes(t);
        r.hidden = !on; if (on) n++;
      }
      years(rows);
      count.textContent = t === 'all' ? '' : `${n} paper${n === 1 ? '' : 's'} · ${b.textContent}`;
    });
  }
})();
