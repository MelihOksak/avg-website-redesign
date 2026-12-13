// Cuts the recorded clips into the ~60 s showcase: video/avg-redesign-showcase.mp4
// Usage: node video/edit.mjs     (after: npm run serve; video/prepare.sh; node video/record.mjs)
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = join(dirname(fileURLToPath(import.meta.url)), 'clips');
const OUT = join(dirname(fileURLToPath(import.meta.url)), 'avg-redesign-showcase.mp4');
const W = 1920, H = 1080, FPS = 30, T = 0.5; // transition length

const dur = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', join(dir, f)]).toString());
const base = `scale=${W}:${H}:flags=lanczos:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:white,setsar=1,fps=${FPS},format=yuv420p`;
const push = (amt, frames) => `zoompan=z='1+${amt}*min(on/${frames},1)':d=1:s=${W}x${H}:fps=${FPS}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;

// [file, speed, extra filter, transition INTO the next segment]
const segs = [
  ['intro.mp4', 1, 'vignette=PI/5', 'pixelize'],
  ['before.mp4', 1, 'eq=saturation=0.5:contrast=1.05,noise=alls=14:allf=t,rgbashift=rh=-6:bh=6', 'circleopen'],
  ['a-home.mp4', 1.05, push(0.06, 170), 'smoothup'],
  ['a-research.mp4', 1.2, '', 'slideleft'],
  ['a-news.mp4', 1.1, '', 'wipeleft'],
  ['data.mp4', 1, 'vignette=PI/6', 'zoomin'],
  ['b-home.mp4', 1.1, push(0.05, 160), 'slideup'],
  ['b-research.mp4', 1.35, '', 'pixelize'],
  ['wall.mp4', 1, '', 'fadewhite'],
  ['c-home.mp4', 1.2, '', 'hlslice'],
  ['c-research.mp4', 1.2, '', 'diagtl'],
  ['MOBILE', 1, '', 'radial'],
  ['outro.mp4', 1, '', null],
];

const inputs = [];
let nIn = 0;
const chains = [];
const lens = [];
segs.forEach(([f, speed, fx], i) => {
  if (f === 'MOBILE') {
    const k = nIn;
    inputs.push('-loop', '1', '-t', '4.6', '-i', join(dir, 'mobile-bg.png'));
    ['m-a.mp4', 'm-b.mp4', 'm-c.mp4'].forEach((m) => inputs.push('-i', join(dir, m)));
    nIn += 4;
    const sw = 390, sh = 844, top = 138;
    chains.push(
      `[${k}:v]scale=${W}:${H},setsar=1,fps=${FPS},format=yuv420p[mbg${i}]`,
      ...[1, 2, 3].map((j) => `[${k + j}:v]setpts=PTS-STARTPTS+${(j - 1) * 0.18}/TB,scale=${sw}:${sh},setsar=1,fps=${FPS}[mp${i}_${j}]`),
      `[mbg${i}][mp${i}_1]overlay=285:${top}:eof_action=repeat[mo${i}_1]`,
      `[mo${i}_1][mp${i}_2]overlay=765:${top}:eof_action=repeat[mo${i}_2]`,
      `[mo${i}_2][mp${i}_3]overlay=1245:${top}:eof_action=repeat,trim=0:4.6,setpts=PTS-STARTPTS,format=yuv420p[v${i}]`
    );
    lens.push(4.6);
    return;
  }
  const k = nIn++;
  inputs.push('-i', join(dir, f));
  const d = dur(f) / speed;
  lens.push(d);
  chains.push(`[${k}:v]setpts=(PTS-STARTPTS)/${speed},${base}${fx ? ',' + fx : ''},trim=0:${d.toFixed(3)},setpts=PTS-STARTPTS[v${i}]`);
});

// chain xfades
let prev = 'v0', acc = lens[0];
const cuts = [];
for (let i = 1; i < segs.length; i++) {
  const off = acc - T;
  const out = i === segs.length - 1 ? 'vout' : `x${i}`;
  chains.push(`[${prev}][v${i}]xfade=transition=${segs[i - 1][3]}:duration=${T}:offset=${off.toFixed(3)}[${out}]`);
  cuts.push(off);
  prev = out; acc = off + lens[i];
}
const total = acc;

// ---- soundtrack: synthesized in ffmpeg (120 bpm), drums start at the "after" reveal
const drop = (cuts[1] + T / 2).toFixed(2);
const m = 'mod(t,0.5)';
const kick = `if(gte(t,${drop}),0.9*sin(2*PI*(42+110*exp(-28*${m}))*${m})*exp(-7*${m}),0)`;
const hat = `if(gte(t,${drop}),0.10*(2*random(0)-1)*exp(-80*mod(t+0.25,0.5)),0)`;
const n = 'floor(mod(t*4,8))';
const semis = `if(eq(${n},0),0,if(eq(${n},1),7,if(eq(${n},2),12,if(eq(${n},3),15,if(eq(${n},4),19,if(eq(${n},5),15,if(eq(${n},6),12,7)))))))`;
const arp = `0.12*sin(2*PI*220*pow(2,${semis}/12)*t)*exp(-10*mod(t,0.25))*min(1,t/3)`;
const pad = `0.05*(sin(2*PI*110*t)+0.7*sin(2*PI*164.81*t)+0.5*sin(2*PI*261.63*t))*(0.6+0.4*sin(2*PI*0.125*t))`;
const bass = `if(gte(t,${drop}),0.22*sin(2*PI*55*t)*(1-exp(-12*${m}))*exp(-2*${m}),0)`;
const expr = `${kick}+${hat}+${arp}+${pad}+${bass}`;
const audio = `aevalsrc=exprs='${expr}|${expr}':s=48000:d=${total.toFixed(2)},highpass=f=30,lowpass=f=9000,acompressor=threshold=0.25:ratio=3:attack=5:release=120,afade=t=in:d=1.5,afade=t=out:st=${(total - 2.5).toFixed(2)}:d=2.5,volume=0.9[aout]`;

const graph = [...chains, audio].join(';\n');
console.log(`segments: ${lens.map((l) => l.toFixed(2)).join(' + ')}  ->  total ${total.toFixed(2)} s`);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', graph, '-map', '[vout]', '-map', '[aout]',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', OUT], { stdio: 'inherit' });
console.log('wrote', OUT);
