# DESIGN.md: AVG (Autonomous Vision Group) site

A small design system for the Autonomous Vision Group at Koç University (Dept. of Computer Engineering · KUIS AI Center), whose work is computer vision for autonomous driving. It adopts the *principles* in `style-analysis.md`: restraint, the name as the logo, media as the only color, and plain-text navigation. It does not reuse any of the reference's assets, copy or code. All tokens live in `templates/shared/base.css` and every variant imports them.

## 1. Identity in one line
**The UI is a quiet instrument panel and the research footage is the windshield.** The page is achromatic and typographic, so the depth maps, segmentation masks and BEV forecasts supply all of the color.

## 2. Type
| Role | Family | Size / line-height | Weight | Tracking |
|---|---|---|---|---|
| Stacked name (home) | Source Sans 3 | `clamp(44px, 7.2vw, 76px)` / **0.96** | 700 | −0.015em |
| Page title (h1) | Source Sans 3 | 32px / 1.1 | 600 | −0.005em |
| Section (h2) | Source Sans 3 | 21px / 1.25 | 600 | 0 |
| Body | Source Sans 3 | 17px / 1.5 | 400 | 0.01em |
| Paper title / names / links | Source Sans 3 | 17px / 1.35 | 600 | 0.01em |
| Small (authors, roles) | Source Sans 3 | 15.5px / 1.45 | 400 | 0.01em |
| **Meta** (venue, year, dates, labels) | IBM Plex Mono | 12.5px / 1.4 | 400 | 0.04em, uppercase |

- **Source Sans 3** (SIL OFL) is the open successor of the humanist sans used by the reference. It keeps the same calm, academic character. **IBM Plex Mono** (OFL) is used *only* for metadata. It is our own addition and reads like sensor readouts or a dashboard odometer, which fits a driving-perception group. Both are self-hosted as woff2 (latin + latin-ext, so Turkish characters such as ğ ş ı İ render in the same face).
- Hierarchy comes from **weight and ink**, not size, just as in the reference. Above the h1, size changes only for the stacked name.
- The stacked name breaks by hand on three lines: **Autonomous / Vision / Group**.

## 3. Color
| Token | Value | Use | Contrast on white |
|---|---|---|---|
| `--ink` | `#1d1d22` | headlines, titles, links | 16.9:1 |
| `--text` | `#55565f` | body, authors, roles | 7.2:1 |
| `--muted` | `#71727c` | meta (mono) | 4.8:1 |
| `--rule` | `#e4e4e9` | hairlines | n/a |
| `--wash` | `#f3f3f6` | placeholders, media backgrounds | n/a |
| `--accent` | `#4a3fd1` | **"AVG" once in the mission**, focus ring, award marks | 7.4:1 |

The accent is a deep indigo-violet. It comes from the group's own mascot (the violet car with a camera eye on @avg_ku), not from either university's palette, and it is distinct from the reference's institutional red. As in the reference, it is used for one phrase per page. Focus rings and the 🏆 award line are its only other uses.

## 4. Space & grid
- **Column:** `--measure: 960px` max, centered, with `--gutter: clamp(20px, 4vw, 32px)` side padding. Text blocks inside it are capped at 62ch.
- **Scale (px):** 4 · 8 · 12 · 16 · 24 · 32 · 48 · 72 · 112. Sections are separated by 72px (48px on mobile). List rows are separated by 28px.
- **Home:** at ≥ 860px, a 7/5 split puts text on the left and the hero clip on the right, and the whole thing fits in the first viewport. On mobile the content stacks: name, mission, link row, then the clip.
- No cards, shadows, gradients or background panels. The only separators are 1px hairlines.

## 5. Media rules
1. Research media is the **only** imagery. There are no stock photos, icons or decorative illustrations.
2. Loops use `<video muted loop playsinline autoplay preload="none" poster="…webp">`, encoded as H.264 at ≤ 720px and usually under 1 MB. They have no controls and no audio.
3. A small script plays a loop only while it is on screen (IntersectionObserver) and pauses it otherwise.
4. **`prefers-reduced-motion: reduce`**: autoplay is removed, the poster frame shows, and each clip gets a small "Play" text button. The hero shows its poster.
5. Thumbnails are **16:10** with `object-fit: cover` and a 4px radius. Diagrams use `fit: contain` on `--wash`, so architecture figures are never cropped.
6. **Placeholders** are a `--wash` box of the same ratio with a centered mono label, "TEASER GOES HERE", and the paper's short name. Every one is listed in `TODO-media.md`. People without approved photos get a square wash tile labeled "PHOTO".
7. Every media element has alt text from the data file (`media.alt`), or `aria-hidden` when it is purely decorative next to a full text title.

## 6. Components
- **Header:** sticky, white at 85% opacity with an 8px backdrop blur and a 1px `--rule` bottom border, spanning the column. On the left is "AVG" in 700. On the right are plain text links (Research · People · News · ENSURE · Join us · Teaching). The current page gets 600 + ink plus `aria-current="page"`, and the others are 400 + text color. On mobile the links scroll horizontally in one row; there is no hamburger.
- **Stacked name + mission + link row:** the mission sits directly under the name. The link row (Instagram · X · Email · Open positions) is set in 600 weight with a 28px gap and no icons.
- **Paper row:** 168px 16:10 thumbnail on the left. On the right: title (600 ink), authors (text, with group members in ink), a meta line (mono: `ICCV 2025` plus an award in accent), and links ("Paper · Project page · Code …").
- **Year label:** a mono year in `--muted` with a hairline, used as a section break in the research list.
- **Person tile:** 1:1 image with a 4px radius, then the name (600) and its links (text). Grid: 5-up at desktop, 2-up at mobile.
- **Alumni line:** name (600 ink) followed by the current position (text) on the same line. This mirrors a list rather than a card.
- **News row:** a 96px mono date column ("2025 · 06", or "c. 2021" when inferred), then the sentence with its original links.
- **Footer:** hairline, contact line, socials, "Dept. of Computer Engineering · KUIS AI Center · Koç University", and a mono line reading **"UNOFFICIAL REDESIGN DEMO. Not affiliated with or endorsed by Koç University."**

## 7. Motion
- Link hover: underline with 2px offset. Header links have a 150ms color transition.
- Video loops are the only ambient motion. There are no scroll reveals, parallax or zoom-on-hover.
- **Focus:** a 2px `--accent` outline with 3px offset on every interactive element, plus a skip link.

## 8. Variants (same data, same tokens)
- **A – Faithful:** everything above, kept as quiet as possible.
- **B – Media-forward:** the home page leads with a 3-column wall of research loops, captioned with mono labels (task · venue). Research appears as large 2-column media cards. The type and tokens are unchanged.
- **C – Index:** strictly typographic. Research is a dense year-indexed table (year · title · venue). Hovering or focusing a row shows its teaser in a sticky panel; on mobile it unfolds inline. Topic filters (Driving, 3D & depth, Segmentation, Tracking, Prediction, Flow) come from `topics:` in the data.

## 9. Critique log
I compared screenshots at 1440 and 390 px (`screenshots/`) against the reference screens in `research/screens/real/`.

| Issue found | Fix |
|---|---|
| A: the hero was vertically centred in a 100svh block, which left ~200px of dead space above the name. The reference starts content right under the header. | Top-aligned the hero with a 72px top pad. |
| A (mobile): a 4:3 crop of the tall hero clip showed only the RGB half and lost the depth map, which is the point. | Mobile hero uses a 1:1 centre crop, so both halves stay visible. |
| News: every inline link was set in 600 weight, which made long linked titles read as shouting. | News, join line and notes now use 500 weight with a light underline. Weight 600 is kept for nav, link rows and paper links. |
| Diagram teasers (ETA, CarFormer, …) floated on pure white and looked unfinished next to video loops. | `fit: contain` media now sit on `--wash` with `mix-blend-mode: multiply`, so figure whites become the same quiet tile colour. |
| StereoGS showed a flat yellow depth render that is unreadable at 168px. | Switched to the RGB novel-view render. |
| C (mobile): the venue appeared *after* the teaser disclosure. | Added a mobile-only venue line under the authors. |
| C: an award shown only as a ★ was invisible to screen readers. | Award text added as visually-hidden copy. |
| Reference weakness: not responsive, no focus styles, no reduced-motion handling. | Responsive grid, a visible 2px accent focus ring, a skip link, poster frames plus Play buttons under `prefers-reduced-motion`, and a global "Pause videos" toggle (WCAG 2.2.2). |
| Lighthouse: performance 94 on Research (large stills shown at 168px, no compression on the dev server). | Added 400w `srcset` variants and gzip in `serve.mjs`. |

**Lighthouse 12 (local, default mobile preset with throttling):** performance 94–100, accessibility 100, best practices 100. SEO scores 60 only because every page carries `noindex`. That is intentional for an unofficial demo; remove the meta tag to get 100.
