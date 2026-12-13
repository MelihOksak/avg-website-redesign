// Records scripted browser scenes to mp4 via the DevTools screencast (zero deps).
// Usage: node video/record.mjs [sceneName ...]   (default: all scenes in scenes.mjs)
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { scenes } from './scenes.mjs';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = new URL('./clips/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const FPS = 30;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const port = 9600 + Math.floor(Math.random() * 300);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'rec-'))}`,
  '--no-first-run', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' });

let wsUrl;
for (let i = 0; i < 50 && !wsUrl; i++) {
  try { wsUrl = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {}
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map(); const handlers = new Set();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
  else if (m.method) handlers.forEach((h) => h(m));
});
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = (expr) => send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }).then((r) => r.result?.value);
await send('Page.enable'); await send('Runtime.enable');

let mouse = { x: 0, y: 0 };
async function moveMouse(x, y, ms = 600) {
  const steps = Math.max(1, Math.round(ms / 16)); const sx = mouse.x, sy = mouse.y;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    mouse = { x: sx + (x - sx) * e, y: sy + (y - sy) * e };
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mouse.x, y: mouse.y });
    await sleep(16);
  }
}
const center = (sel) => evaluate(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.left + Math.min(r.width/2, 160), r.top + r.height/2]; })()`);

const actions = {
  wait: async (a) => sleep(a.ms),
  scroll: async (a) => evaluate(`new Promise(res => { const y0 = scrollY, y1 = ${typeof a.to === 'string' ? `(${a.to})` : a.to}, d = ${a.ms}; const t0 = performance.now();
      const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
      (function f(now){ const t = Math.min(1, (now - t0)/d); scrollTo(0, y0 + (y1 - y0)*ease(t)); t < 1 ? requestAnimationFrame(f) : res(); })(t0); })`),
  hover: async (a) => { await evaluate(`document.querySelector(${JSON.stringify(a.sel)}).scrollIntoView({block:'nearest'})`); const [x, y] = await center(a.sel); await moveMouse(x, y, a.ms ?? 500); },
  click: async (a) => { const [x, y] = await center(a.sel); await moveMouse(x, y, a.ms ?? 400);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); },
  mouse: async (a) => moveMouse(a.x, a.y, a.ms ?? 600),
  eval: async (a) => evaluate(a.js),
};

const wanted = process.argv.slice(2);
for (const sc of scenes.filter((s) => !wanted.length || wanted.includes(s.name))) {
  const w = sc.width || 1920, h = sc.height || 1080;
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: sc.dpr || 1, mobile: !!sc.mobile });
  const loaded = new Promise((r) => { const f = (m) => { if (m.method === 'Page.loadEventFired') { handlers.delete(f); r(); } }; handlers.add(f); });
  await send('Page.navigate', { url: sc.url });
  await loaded;
  if (sc.css) await evaluate(`(() => { const s = document.createElement('style'); s.textContent = ${JSON.stringify(sc.css)}; document.head.appendChild(s); })()`);
  if (sc.overlay) await evaluate(`(() => { const d = document.createElement('div'); d.className = 'rec-overlay'; d.innerHTML = ${JSON.stringify(sc.overlay)}; document.body.appendChild(d); })()`);
  mouse = { x: w * 0.8, y: h * 0.2 };
  await sleep(sc.settle ?? 1500);

  const dir = join(OUT, sc.name + '_frames'); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const frames = [];
  const onFrame = (m) => {
    if (m.method !== 'Page.screencastFrame') return;
    const { data, metadata, sessionId } = m.params;
    const f = join(dir, `${String(frames.length).padStart(5, '0')}.jpg`);
    writeFileSync(f, Buffer.from(data, 'base64'));
    frames.push({ f, t: metadata.timestamp });
    send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  };
  handlers.add(onFrame);
  await send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1, maxWidth: w * (sc.dpr || 1), maxHeight: h * (sc.dpr || 1) });
  const tStart = Date.now() / 1000;
  for (const a of sc.actions) await actions[a.do](a);
  const tEnd = Date.now() / 1000;
  await send('Page.stopScreencast');
  handlers.delete(onFrame);

  // constant-fps assembly: each captured frame lasts until the next one
  const lines = [];
  for (let i = 0; i < frames.length; i++) {
    const next = i + 1 < frames.length ? frames[i + 1].t : Math.max(frames[i].t + 1 / FPS, tEnd);
    lines.push(`file '${frames[i].f}'`, `duration ${Math.max(0.001, next - frames[i].t).toFixed(4)}`);
  }
  lines.push(`file '${frames.at(-1).f}'`);
  const list = join(dir, 'list.txt'); writeFileSync(list, lines.join('\n'));
  const out = join(OUT, sc.name + '.mp4');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-vf', `fps=${FPS},scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p`, '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', out]);
  rmSync(dir, { recursive: true, force: true });
  console.log(`${sc.name}: ${frames.length} frames over ${(tEnd - tStart).toFixed(1)} s -> ${out}`);
}
ws.close(); chrome.kill();
