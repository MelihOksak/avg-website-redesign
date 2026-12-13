#!/usr/bin/env bash
# Rebuilds web-ready media in assets/media/ from originals in assets/media/raw/.
# Loops -> H.264 mp4 (muted, faststart, <=720px) + webp poster. Stills -> webp.
# Requires ffmpeg + cwebp (both via Homebrew). Sources are listed in assets/media/sources.tsv.
set -euo pipefail
cd "$(dirname "$0")/../assets/media"
R=raw
Q=(-an -c:v libx264 -pix_fmt yuv420p -preset slow -crf 27 -movflags +faststart)
even='scale=trunc(iw/2)*2:trunc(ih/2)*2'

loop() { # name input filter [extra input args...]
  local n=$1 in=$2 vf=$3; shift 3
  ffmpeg -loglevel error -y "$@" -i "$in" -vf "$vf,$even" "${Q[@]}" "$n.mp4"
  ffmpeg -loglevel error -y -i "$n.mp4" -frames:v 1 -vf "select=eq(n\,6)" -f image2 /tmp/_poster.png
  cwebp -quiet -q 78 /tmp/_poster.png -o "$n.webp"
}
still() { # name input width
  ffmpeg -loglevel error -y -i "$2" -vf "scale='min($3,iw)':-2" -f image2 /tmp/_still.png
  cwebp -quiet -q 82 /tmp/_still.png -o "$1.webp"
  # small variant for list thumbnails (srcset)
  ffmpeg -loglevel error -y -i "$2" -vf "scale='min(400,iw)':-2" -f image2 /tmp/_still.png
  cwebp -quiet -q 80 /tmp/_still.png -o "$1-400.webp"
}

# Hero: monodepthseg (3DV'21) left column = RGB over predicted depth, 8 s KITTI segment
loop hero-depth   $R/monodepthseg.mp4 "crop=512:608:0:0,scale=480:-2" -ss 22.5 -t 8
# Full 2x2 grid of the same clip for thumbnails
loop monodepthseg $R/monodepthseg.mp4 "scale=720:-2" -ss 22.5 -t 8
loop track-on     $R/track-on.gif   "fps=20,scale=640:-2"
loop solv         $R/solv.gif       "scale=640:-2:flags=lanczos"
loop fomo-pt      $R/fomo-pt.gif    "scale=640:-2"
loop adapt        $R/adapt.gif      "scale=640:-2"
loop ftgn         $R/ftgn.gif       "scale=576:-2:flags=lanczos"
loop rba          $R/rba.mp4        "scale=720:-2"
# StretchBEV: 6-camera mosaic stacked over the three BEV prediction panels
loop stretchbev   $R/stretchbev.gif "split[a][b];[a]crop=646:200:0:0[c];[b]crop=645:200:646:0,pad=646:200:0:0:white[d];[c][d]vstack,scale=720:-2,fps=4"
# SLAMP (Cityscapes): six 258x130 panels re-flowed into a 3x2 grid
loop slamp        $R/slamp-city.gif "split=6[a][b][c][d][e][f];[a]crop=258:130:0:0[p0];[b]crop=258:130:258:0[p1];[c]crop=258:130:516:0[p2];[d]crop=258:130:774:0[p3];[e]crop=258:130:1032:0[p4];[f]crop=258:130:1290:0[p5];[p0][p1][p2]hstack=3[r0];[p3][p4][p5]hstack=3[r1];[r0][r1]vstack,scale=720:-2:flags=lanczos"

still carformer        $R/carformer.png 1200
still stereogs         $R/stereogs-render.png 960
still o1o              $R/o1o.png 1200
still mod              $R/mod.png 1200
still eta              $R/eta.png 972
still likelihood-ratio $R/likelihood-ratio.png 1200
still robustbev        $R/robustbev.png 1200

ls -la *.mp4 *.webp | awk '{print $5, $9}'

# ---- added 2026-12-12: recent work (FlowIt, Track-On2, Real-World Point Tracking, WarpRF, Mapping like a Skeptic)
# home-page reel: portrait 480x608 clips (same frame as hero-depth)
reel() { loop "$1" "$2" "$3,scale=480:608:flags=lanczos,setsar=1" "${@:4}"; ffmpeg -loglevel error -y -ss 1.5 -i "$1.mp4" -frames:v 1 -f image2 /tmp/_poster.png && cwebp -quiet -q 78 /tmp/_poster.png -o "$1.webp"; }
reel reel-flowit-market $R/flowit-market.mp4 "crop=688:872:(iw-688)/2:0"
reel reel-flowit-temple $R/flowit-temple.mp4 "crop=688:872:(iw-688)/2:0"
reel reel-track-on-r    $R/track-on-r-predictions.mp4 "crop=568:720:(iw-568)/2:0" -ss 14.6 -t 5.5
reel reel-track-on2     $R/track-on2-teaser.mp4 "crop=303:384:(iw-303)/2:0" -ss 0 -t 6
# list thumbnails / wall tiles
loop flowit       $R/flowit-market.mp4 "scale=720:-2"
ffmpeg -loglevel error -y -ss 1.5 -i flowit.mp4 -frames:v 1 -f image2 /tmp/_poster.png && cwebp -quiet -q 78 /tmp/_poster.png -o flowit.webp
loop track-on2    $R/track-on2-teaser.mp4 "scale=640:-2" -ss 0 -t 6
loop track-on-r   $R/track-on-r-predictions.mp4 "scale=720:-2" -ss 31.6 -t 5
still warprf          $R/warprf-barn.jpg 976
still mapping-skeptic $R/mapping-skeptic.png 1200
ls -la reel-*.mp4 flowit.* track-on2.* track-on-r.* warprf*.webp mapping-skeptic*.webp | awk '{print $5, $9}'

# ---- method figures (from each paper's arXiv source / PDF) for papers without a teaser clip
for f in counterfactual-reward risk-anticipation test-time-correction segment-level-obstacles road-obstacles depthpp two-level svp frustum-fusion; do
  still "$f-fig" "$R/fig/$f.png" 1400
done
