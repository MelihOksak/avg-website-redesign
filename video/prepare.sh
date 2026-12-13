#!/usr/bin/env bash
# Copies the title cards + stills into dist/_video so the dev server can serve them.
set -e
cd "$(dirname "$0")/.."
mkdir -p dist/_video
cp video/cards/*.html video/cards/card.css dist/_video/
# old site screenshot, with the mouse pointer painted out
ffmpeg -loglevel error -y -i research/screens/ku/publications-1440.jpg -vf "drawbox=x=722:y=414:w=26:h=34:color=white:t=fill" -q:v 2 dist/_video/old.jpg
for v in a b c; do cp screenshots/$v/index-1440.png dist/_video/$v.png; done
