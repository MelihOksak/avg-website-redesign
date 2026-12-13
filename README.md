# AVG @ Koç University: website redesign (unofficial demo)

This is a data-driven redesign of https://mysite.ku.edu.tr/fguney/ in three variants. **It is unofficial** and not the group's or Koç University's website. Content and research media belong to the group and the papers' authors (see `TODO-media.md`).

- Live demo: https://avg-ku-redesign-demo.netlify.app (Netlify rebuilds and deploys it on every push to `main`, see *Public demo* below)
- Not in the repo: media originals (`assets/media/raw/`), downloaded research material, the showcase video and the group photo. A fresh clone builds and runs fine; the People page then shows a placeholder instead of the group photo, and `npm run media` needs the originals.

## Run it
```bash
npm start            # installs js-yaml if needed, builds, serves http://localhost:8080
```
- `http://localhost:8080/` is the comparison page, with all three variants side by side and selectors for page and width (1440 / 390).
- `/a/` is **Faithful**, `/b/` is **Media-forward** and `/c/` is **Index**.

You need Node 18+. `npm run build` builds only, into `dist/`. `npm run check` builds and verifies that no content from the original site is missing.

Other scripts:
- `npm run media` re-encodes teasers from `assets/media/raw/`. It needs `ffmpeg` and `cwebp`.
- `npm run shots` takes screenshots of every page at 1440 and 390 px. It needs Google Chrome and the server running.

## Admin tool (recommended way to edit)
```bash
npm run admin        # http://localhost:4000 — local only
```
- **Inbox**: papers found on Google Scholar that are not on the site yet. Use *Review & add* (opens a prefilled form, can also post a news item: unticked by default, check the wording first), *Check arXiv* (fills authors, venue and links) or *Dismiss*. To re-check later, open the Scholar profile, copy the article list, and use *Paste from Google Scholar…*. Only new titles are added.
- **Publications**: add, edit, reorder and delete papers. *Fill from arXiv* takes an id, URL or title. Drop a GIF, video or image to make a teaser; it is converted to a small looping MP4 or WebP automatically (needs ffmpeg and cwebp).
- **People**: PI bio and photo; add students with a photo, links and a **position** (dropdown: Ph.D., M.Sc., Postdoc, Research Assistant, Undergraduate, Visiting; shown under the name on the site). Students are sorted automatically: postdoc, Ph.D., M.Sc., research assistant, visiting, undergraduate, then no position; ↑/↓ reorder within a group. *Move to alumni* asks where they are now. Alumni are edited inline, and ↑/↓ set their order.
- **News**: add items at the top with a live preview, edit, reorder, and set how many show on the home page.
- **Home & positions**: the mission paragraph and the Join us text.

Every save validates the data, writes the YAML, keeps the previous version in `data/.history/`, and rebuilds `dist/`. *Preview site* opens the rebuilt site. If a file changed since the page loaded (another tab, or a hand edit), the save is refused instead of overwriting it.

The server listens on 127.0.0.1 only and needs a per-run token that is embedded in the page, so other websites can't drive it. There are no user accounts, so don't expose it on a network.

## Add a publication (by hand)
Edit **`data/publications.yaml`** and paste a block at the top of its year:
```yaml
- id: my-paper                 # unique, used for #anchors
  short: MyPaper               # optional short name
  title: "My Paper: A Great Title"
  authors: [Jane Doe, Fatma Güney]   # group members are highlighted automatically
  venue: CVPR 2026
  year: 2026
  section: main                # main | workshop | preprint
  award: "Best paper award 🏆"  # optional
  topics: [driving, depth3d]   # driving, depth3d, segmentation, tracking, prediction, flow
  links:
    - {label: Paper, url: "https://arxiv.org/abs/..."}
    - {label: Project Page, url: "https://..."}
    - {label: Code, url: "https://github.com/..."}
  media: {type: video, src: my-paper.mp4, poster: my-paper.webp, alt: "What the clip shows"}
```
If you leave `media` out, an empty box matching the background keeps the list aligned. Prefer the paper's method figure (`type: image`, `fit: contain`) when there is no clip. Papers before 2021 live in `data/publications-archive.yaml` and are not shown. To make a teaser loop from a GIF or video:
```bash
ffmpeg -i teaser.gif -vf "scale=640:-2" -an -c:v libx264 -pix_fmt yuv420p -crf 27 -movflags +faststart assets/media/my-paper.mp4
ffmpeg -i assets/media/my-paper.mp4 -frames:v 1 /tmp/p.png && cwebp -q 78 /tmp/p.png -o assets/media/my-paper.webp
```
Then run `npm start`. The build stops with a clear message if a required field or a media file is missing.

## Add a news item (by hand)
Edit **`data/news.yaml`** and paste at the **top** of `items:`:
```yaml
  - date: "2026-12"            # "YYYY-MM" or "YYYY"; add `approx: true` if unsure
    text: "Our paper [My Paper](https://arxiv.org/abs/...) is accepted at **CVPR 2026**!"
    # lang: tr                 # for Turkish items
```
The newest items show on the home page and at the top of News. Older ones move to the archive, grouped by year, automatically.

## Other data
- `data/people.yaml`: PI bio, members (links, optional `photo` and `role`) and alumni (`now:`)
- `data/site.yaml`: group name, stacked headline, mission, link row, nav, positions text and ENSURE page text
- `data/teaching.yaml`: courses and the COMP423/523 course page

## Layout
```
data/                 content (the only files a student needs to touch)
templates/shared/     tokens (base.css), shared markup (partials.mjs), behaviour (site.js)
templates/{a,b,c}/    per-variant home + research pages and CSS
assets/               fonts, web-ready media (raw originals in assets/media/raw/)
build.mjs, serve.mjs  zero-framework build and static server (js-yaml is the only dependency)
scripts/              media pipeline, screenshots, inventory check
dist/                 build output (generated)
```

## Docs
- `content-inventory.md`: everything on the current site, with authors, venues, links and dates
- `style-analysis.md`: what makes the reference site work
- `DESIGN.md`: the design system and critique log
- `TODO-media.md`: every embedded file and every placeholder, plus Instagram photos to request
- `screenshots/`: each variant at 1440 and 390 px. `research/screens/` holds the reference and the current site.

## Showcase video
`video/avg-redesign-showcase.mp4` is 59 s at 1080p30 with a synthesized soundtrack. To rebuild it (the server must be running):
```bash
npm run serve &            # in another terminal
bash video/prepare.sh      # copies the title cards (video/cards/*.html) into dist/_video
node video/record.mjs      # records every scene in video/scenes.mjs via headless Chrome
node video/edit.mjs        # ffmpeg: speed ramps, push-ins, glitch, xfade transitions, music
```

## Public demo (Netlify)

Live at https://avg-ku-redesign-demo.netlify.app (Netlify site `avg-ku-redesign-demo`).

**Every push to `main` deploys.** Netlify clones the repo and runs the build in `netlify.toml`:
a public build (with an "Unofficial redesign demo" footer line), then the content check. If the
check fails, the deploy fails and the live site stays as it was. Only `dist/` is published.

Typical flow: edit in the admin tool, then

    git add data assets && git commit -m "Update people" && git push

Files that are not in the repo (see `.gitignore`, e.g. the group photo) are not on the live site either.
`npm run deploy` still uploads a local build directly, but the next push overwrites it.

Security: `netlify/_headers` (copied into `dist/`) sets a strict Content-Security-Policy (no third-party
scripts, frames, fonts or forms), nosniff, SAMEORIGIN framing, a locked-down Permissions-Policy and
`X-Robots-Tag: noindex`. The build refuses `javascript:`/`data:` and other non-http(s) link URLs in the data.
