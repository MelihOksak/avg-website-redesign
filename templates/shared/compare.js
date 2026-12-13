(() => {
  const page = document.getElementById('cmp-page');
  const width = document.getElementById('cmp-width');
  const frames = [...document.querySelectorAll('.cmp-frame')];
  function fit() {
    const w = Number(width.value);
    for (const box of frames) {
      const f = box.querySelector('iframe');
      const bw = box.clientWidth, bh = box.clientHeight;
      const scale = Math.min(1, bw / w);
      f.style.width = w + 'px';
      f.style.height = bh / scale + 'px';
      f.style.transform = `scale(${scale})`;
      box.classList.toggle('is-mobile', w < 700);
      f.style.left = w < 700 ? Math.max(0, (bw - w * scale) / 2) + 'px' : '0';
    }
  }
  function load() {
    for (const box of frames) {
      const f = box.querySelector('iframe');
      f.src = `${f.dataset.variant}/${page.value}.html`;
    }
    fit();
  }
  page.addEventListener('change', load);
  width.addEventListener('change', fit);
  addEventListener('resize', fit);
  fit();
})();
