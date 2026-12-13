// Screenshots of every page of every variant at 1440 and 390 -> screenshots/<variant>/<page>-<width>.png
// Requires the dev server (npm run serve) on PORT (default 8080).
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const port = process.env.PORT || 8080;
const variants = (process.env.VARIANTS || 'a,b,c').split(',');
const pages = (process.env.PAGES || 'index,research,people,news,join,ensure,teaching,teaching-cvad').split(',');
const widths = (process.env.WIDTHS || '1440,390').split(',').map(Number);
const jobs = [];
for (const v of variants) for (const p of pages) for (const w of widths)
  jobs.push({ url: `http://localhost:${port}/${v}/${p}.html`, out: `screenshots/${v}/${p}-${w}.png`, width: w, maxHeight: Number(process.env.MAXH || 7000), delay: 1800 });
if (process.env.COMPARE !== '0' && !process.env.VARIANTS) jobs.push({ url: `http://localhost:${port}/`, out: 'screenshots/compare-1440.png', width: 1440, full: false, delay: 3000 });
const f = new URL('../screenshots/.jobs.json', import.meta.url);
writeFileSync(f, JSON.stringify(jobs));
execFileSync('node', [new URL('./shoot.mjs', import.meta.url).pathname, f.pathname], { stdio: 'inherit' });
