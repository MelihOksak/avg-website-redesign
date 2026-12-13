# TODO: media

Every image or video in the demo, and every empty slot, is listed here. **Nothing may go public until the owner has confirmed permission for each embedded file.** Sources for the embedded files are also in `assets/media/sources.tsv`, and `npm run media` rebuilds the web versions from `assets/media/raw/`.

## 1. Embedded in the demo (local copies, need owner confirmation)
All of these come from the group's **own** public project pages and code repositories. They were re-encoded to small H.264 loops or WebP stills. The originals are untouched in `assets/media/raw/`.

| File(s) in `assets/media/` | Used for | Source | Status |
|---|---|---|---|
| `hero-depth.mp4/.webp` | Home hero (all variants) | https://kuis-ai.github.io/monodepthseg/resources/video_1024.mp4 (8 s cut at 22.5 s, left column: RGB + depth) | ☐ confirm |
| `monodepthseg.mp4/.webp` | MonoDepthSeg (3DV'21) | same video, full 2×2 grid | ☐ confirm |
| `track-on.mp4/.webp` | Track-On (ICLR'25) | https://kuis-ai.github.io/track_on/resources/0_drone_car.gif | ☐ confirm |
| `fomo-pt.mp4/.webp` | FoMo point tracking (ECCV'24 W) | https://kuis-ai.github.io/fomo_pt/resources/gifs/dinov2_0.gif | ☐ confirm |
| `solv.mp4/.webp` | SOLV (NeurIPS'23) | https://kuis-ai.github.io/solv/resources/result_gifs/teaser1.gif | ☐ confirm |
| `adapt.mp4/.webp` | ADAPT (ICCV'23) | https://kuis-ai.github.io/adapt/resources/result_gifs/multi_1130.gif | ☐ confirm |
| `rba.mp4/.webp` | RbA (ICCV'23) | https://kuis-ai.github.io/RbA/static/gifs/rba_teaser.mp4 | ☐ confirm |
| `stretchbev.mp4/.webp` | StretchBEV (ECCV'22) | https://kuis-ai.github.io/stretchbev/data/figures/comp/4sec_gifs/test_923_4sec.gif (re-flowed: cameras above BEV) | ☐ confirm |
| `ftgn.mp4/.webp` | FTGN (preprint) | https://kuis-ai.github.io/ftgn/resources/predictions_21692.gif | ☐ confirm |
| `slamp.mp4/.webp` | SLAMP (ICCV'21) | https://kuis-ai.github.io/slamp/resources/teaser_city.gif (re-flowed into a 3×2 grid) | ☐ confirm |
| `stereogs(-400).webp` | StereoGS (BMVC'24) | https://kuis-ai.github.io/StereoGS/static/images/qual/courtyard_render_ours.png | ☐ confirm |
| `o1o(-400).webp` | O1O (ACCV'24) | https://kuis-ai.github.io/O1O/static/images/teaser.png | ☐ confirm |
| `carformer(-400).webp` | CarFormer (ECCV'24) | https://kuis-ai.github.io/CarFormer/resources/carformer-overview.png | ☐ confirm |
| `mod(-400).webp` | Multi-Object Discovery (ICCV'23) | https://kuis-ai.github.io/multi-object-segmentation/images/method.png | ☐ confirm |
| `eta(-400).webp` | ETA (ICCV'25) | https://github.com/OpenDriveLab/ETA (assets/overview.png) | ☐ confirm (repo is OpenDriveLab's) |
| `likelihood-ratio(-400).webp` | Likelihood Ratio (IJCV) | https://github.com/NazirNayal8/UEM-likelihood-ratio (assets/overview.png) | ☐ confirm |
| `robustbev(-400).webp` | Robust BEV (ECCV'24 W) | https://github.com/mrabiabrn/robustbev (figures/methodology.png) | ☐ confirm |
| `flowit.mp4/.webp`, `reel-flowit-market.*` | FlowIt (2026) + home reel | https://kuis-ai.github.io/FlowIt/static/videos/market_1.mp4 | ☐ confirm |
| `reel-flowit-temple.*` | Home reel | https://kuis-ai.github.io/FlowIt/static/videos/temple_1.mp4 | ☐ confirm |
| `track-on2.mp4/.webp`, `reel-track-on2.*` | Track-On2 (TPAMI'26) + home reel | https://kuis-ai.github.io/track_on2/resources/teaser.mp4 (first 6 s) | ☐ confirm |
| `track-on-r.mp4/.webp`, `reel-track-on-r.*` | Real-World Point Tracking (CVPR'26) + home reel | https://kuis-ai.github.io/track_on_r/resources/predictions.mp4 (31.6–36.6 s skateboarder; reel: 14.6–20.1 s swing set) | ☐ confirm |
| `warprf(-400).webp` | WarpRF (WACV'26) | https://kuis-ai.github.io/WarpRF/static/images/qual_resized/Barn_color_our.jpg | ☐ confirm |
| `mapping-skeptic(-400).webp` | Mapping like a Skeptic (BMVC'25) | https://github.com/Fatih-Erdogan/mapping-like-skeptic (figure/probabilistic_projection.png) | ☐ confirm |

**Home reel** (`site.yaml → hero_reel`, edit order/captions there): FlowIt market → Real-World Point Tracking → Track-On2 → FlowIt temple → MonoDepthSeg depth. Also downloaded but unused, in `raw/`: FlowIt ambush/tiger, Track-On2 DAVIS/RoboTAP query tracks, Track-On-R DAVIS/RoboTAP clips.

The fonts (Source Sans 3 and IBM Plex Mono, SIL Open Font License) are self-hosted in `assets/fonts/`. No permission is needed.

**Better teasers wanted:** ETA, Likelihood Ratio, CarFormer, Multi-Object Discovery, O1O and Robust BEV currently show *method diagrams*. A 3–8 s result clip for each (driving rollout, segmentation output) would fit the design much better.

## 2. Method figures and empty boxes
Papers without a teaser clip now show their **method/overview figure**. Each figure was taken from the paper's own arXiv source (or rendered from the PDF), and the raw files are in `assets/media/raw/fig/`. The papers are Counterfactual Reward Learning, Progressive Risk Estimation (Fig. 2 of the PDF), Test-time Correction, Segment-level Road Obstacles, OOD Road Obstacles (WACV'24), DepthP+P, Two-Level VIS, Stochastic Video Prediction, and Frustum Fusion. ☐ confirm each.

Two papers have no public figure, Zero-Shot NAS for Stereo (ICIAP'25) and GNN MOT on IPU, so they show an **empty box matching the page background**. Any paper added later without a figure looks the same. There are no "teaser goes here" labels on the site any more.

Papers before 2021 were removed from the site and kept in `data/publications-archive.yaml`.

## 3. Photos: placeholders on People and Join us
The current site has portraits of Fatma Güney and the five graduate students, but **they are not embedded**. Downloading them was blocked by the host (CloudFront 403), and the demo only embeds teaser media from project pages. People tiles therefore show "PHOTO" placeholders.

| Slot | Needed |
|---|---|
| PI portrait | `assets/media/people/fatma-guney.webp`, square, ≥480 px |
| Students (5) | Sadra Safadoust, Görkay Aydemir, Merve Rabia Barın, Shadi Hamdan, Eray Çakar: square, ≥480 px |
| People page: group photo | **Done (2026-12-13):** supplied by the user as `assets/group-photo.jpeg`; original moved to `assets/media/raw/`, shown as `assets/media/group-photo.webp` (+ `-800`), cropped to 16:9, metadata stripped. Everyone in it should be OK with it being online before the next public deploy |
| Join us: lab/event photo | 16:9 |
| ENSURE: ERC/EU emblem | official emblem plus acknowledgement text |

To add a photo, put the file in `assets/media/people/` and set `photo: <file>.webp` on the person in `data/people.yaml`.

## 4. Instagram (@avg_ku): photos to request (reference only, nothing downloaded)
**What the account posts (53 posts, viewed 2026-12-12):** mostly candid, warm social photos. There are group dinners and outings, conference trips (poster sessions, talks: ICLR Singapore, BMVC, EUVIP, ETH Zürich, INSAIT Sofia), award and graduation moments, lab-meeting shots, and occasional research visuals (a reel on optical flow, slides). The highlights are *goofy, friends, avg@conf, awards, avg@lab, avg@media, OpenHouse*. A recent "Join Us!" illustration uses a blue/orange palette, and the avatar is a violet cartoon car with a camera eye. **Mood:** friendly, collegial, proud of students, and not corporate. It contrasts nicely with the restrained site, so a single well-chosen group photo on People would add warmth without clutter.

| Use | Post | What it shows |
|---|---|---|
| **People: group photo** (best) | https://www.instagram.com/p/Dau4PtLAkqi/ | B/W lab meeting around a whiteboard (Jul 2026). Calm and documentary, and it matches the achromatic UI |
| People: alt. group photo | https://www.instagram.com/p/DHOaXPcK04l/ | Group around a dinner table (Matbah) |
| **Join us** | https://www.instagram.com/p/DXymVUKANiP/ | The group's own "Join Us!" illustration (May 2026) |
| Join us / News | https://www.instagram.com/p/DI36l4EMGh0/ | Track-On poster at ICLR 2025, Singapore. Matches an existing news item |
| ENSURE / News | https://www.instagram.com/p/DVqnYJGCiO-/ | "Thank you my team & our collaborators" slide with team collage and funder logos |
| News: awards | https://www.instagram.com/p/DWWtZdrjUXe/ | Award ceremony on stage |
| News: graduation | https://www.instagram.com/p/DLcN9czMR1S/ | Graduation with award (Jun 2025) |
| News: talks | https://www.instagram.com/p/DeTdh4qALI1/ | Talk at EUVIP 2026 |
| Gallery (optional) | https://www.instagram.com/p/DVjPqX2DZkf/, https://www.instagram.com/p/Dg0hhwTEWst/ | ETH Zürich visit collage; recent group dinner |
| Research visual | https://www.instagram.com/reel/DWj1EnygFkD/ | Optical-flow reel ("FlowIt"). That paper is not on the current website |

Instagram also has **news newer than the website** (through Dec 2026). None of it was added, because the brief was to keep existing content only.
