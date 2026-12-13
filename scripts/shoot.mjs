// Zero-dependency full-page screenshots via headless Chrome + DevTools Protocol.
// Usage: node scripts/shoot.mjs <jobs.json>   jobs: [{url, out, width, full?, reducedMotion?}]
//    or: node scripts/shoot.mjs <url> <out.png> <width> [--viewport]
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = process.argv.slice(2);
let jobs;
if (args[0]?.endsWith('.json')) jobs = JSON.parse(readFileSync(args[0], 'utf8'));
else jobs = [{ url: args[0], out: args[1], width: Number(args[2] || 1440), full: !args.includes('--viewport') }];

const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'shoot-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio',
  '--autoplay-policy=no-user-gesture-required', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function wsUrl() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome did not start');
}

const ws = new WebSocket(await wsUrl());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map(); const listeners = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
  else if (m.method) listeners.forEach((l) => l(m));
});
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const waitEvent = (name, timeout = 20000) => new Promise((res) => { const t = setTimeout(res, timeout); listeners.push((m) => { if (m.method === name) { clearTimeout(t); res(m); } }); });

await send('Page.enable');
for (const job of jobs) {
  const mobile = job.width < 700;
  const height = job.height || (mobile ? 844 : 900);
  await send('Emulation.setDeviceMetricsOverride', { width: job.width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: job.reducedMotion ? 'reduce' : 'no-preference' }] });
  const loaded = waitEvent('Page.loadEventFired');
  await send('Page.navigate', { url: job.url });
  await loaded;
  await sleep(job.delay ?? 2500);
  let clip;
  if (job.full !== false) {
    const { cssContentSize } = await send('Page.getLayoutMetrics');
    const h = Math.min(Math.ceil(cssContentSize.height), job.maxHeight ?? 9000);
    clip = { x: 0, y: 0, width: job.width, height: h, scale: 1 };
  }
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip ? { clip } : {}) });
  mkdirSync(dirname(job.out), { recursive: true });
  writeFileSync(job.out, Buffer.from(data, 'base64'));
  console.log('saved', job.out);
}
ws.close();
chrome.kill();
