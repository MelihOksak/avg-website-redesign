# Style analysis: real.stanford.edu

I inspected the site on 2026-12-12 (Home, Lab, Research; the nav links nowhere else). Screenshots at 1440 px and 390 px are in `research/screens/real/`. Measurements come from computed styles in Chrome and from reading the site's own stylesheet. **Nothing from it is copied into this project.**

## Typography
- **Typeface:** one family everywhere, *Source Sans Pro* (Adobe, SIL OFL). It is a humanist sans with open apertures, slightly condensed bold weights and a friendly, academic feel. There is no serif and no monospace.
- **Global tracking:** `letter-spacing: 0.8px` is applied to everything, including body text. That is unusual for body copy, and it gives small text an airy, "label-like" quality.
- **Stacked headline:** the home headline is a `<p>` at **50px / weight 700 / line-height 1.0** (50px). Lines are broken by hand into four short lines ("Robotics and / Embodied / Artificial Intelligence / Lab"). Leading is set solid (1.0), so the lines touch visually and form one dark block. The color is a warm near-black, `rgb(46,45,41)`, not pure black.
- **Body:** 16px / 400 / line-height 1.3em (20.8px) in mid-grey `rgb(90,90,90)`. The mission paragraph sits **directly under** the headline with no margin, about 495px wide (~62 characters per line).
- **Weights:** only three, 400 for body, 600 for links, nav and titles, and 700 for the headline. Section headings (`h1`/`h2` "Research", "Faculty", "Members") use 600 at browser-default sizes (~2em and 1.5em).
- **Hierarchy comes from weight and color, not size.** On the Research page, the paper title (600, near-black), authors (400, grey), venue (400, grey) and links (600, near-black) are all 16px.

## Color & whitespace
- **Palette:** white background, near-black `#2E2D29` for headlines and links, mid-grey `#5A5A5A` for text, `#DDD` for hairlines, and **one accent** (the institution's dark red) used exactly once, for the group's short name in the mission sentence. Thumbnails and photos provide all other color.
- **Whitespace:** the home page is a single viewport. Below the link row is empty white, roughly 50% of a 1440×900 screen. The content column is **900px fixed**, centered, which leaves 270px of empty margin on each side at 1440.
- **No backgrounds, cards, shadows or boxes** in the UI. The only "surface" is the translucent header.

## Layout grid & rhythm
- **One fixed 900px column** (`body { width: 900px; margin: auto }`). Home splits it 55/45, with text on the left and a tall media element on the right that bleeds slightly past the column edge.
- **Rhythm:** the header is about 53px. Content starts 90px from the top. The headline, mission and link row are packed tightly (0 margin, then 2em before the link row). Research rows have a 25px bottom margin. People rows are portrait cards with 35px between rows.
- **Sparseness:** about 60 words on Home. There are no sections below the fold, no footer, no news and no logo.

## Video & media
- **Home:** one `<video autoplay loop muted>` (no controls, no poster, no `playsinline`) at 350×700 (portrait 1:2), on the right half. It shows a white-background product-style render (a robot arm waving the institution's flag), so it **blends into the white page with no frame**. It is the only image on the page.
- **Research:** every paper row has a **140px-wide thumbnail** on the left with 5px corner radius. About half are `<video autoplay loop muted>` clips and the rest are still images. The clips start immediately and loop silently, so the list "breathes".
- **Lab:** a full-column (900px) group photo slideshow with a 1.5s opacity fade. After it, square portrait grids of about 140px with 5px radius.
- Media is the only decoration. With no logos, icons or illustrations, research footage *is* the visual identity.

## Navigation & link row
- **Header:** fixed, `rgba(255,255,255,.7)` with `backdrop-filter: blur(8px)` and a 1px `#ddd` bottom rule. It spans the 900px column, not the full viewport. It has three text links (Home / Lab / Research) spread across the left half (`justify-content: space-between` in a 450px box). The active page is 600/near-black and the others are 400/grey.
- **Link row:** three plain-text links (Github · Youtube · Open Position) in 600 weight, evenly spaced across 60% of the text column. There are no icons, buttons or underlines.
- **Paper links:** "Webpage , Paper , Code" are inline text links separated by commas.

## Research, projects & people
- **Research:** a single reverse-chronological list with no year headings and no filters. Each row is a flex layout with a 140px thumbnail on the left and title / authors / venue / links stacked on the right. The lab PI's name is not highlighted, and equal-contribution marks use superscripts (*, †).
- **People (Lab):** sections are Faculty, Members, Robots, Furry Members, Alumni and Gallery. Members appear as a 5-up grid of square photos with the **name (600)** and **role (400 grey)** centered below. **Alumni are a plain text list**: bold name, then the current position in grey on the same line.
- The site doesn't have separate project pages. Each paper links out to its own external webpage.

## Hover & motion
- Links get `text-decoration: underline` on hover. Header links fade grey → near-black (`transition: color .3s`).
- The only other motion is the looping videos and the Lab slideshow fade. There are no scroll animations, parallax or hover zooms.
- **No `prefers-reduced-motion` handling** and no visible focus styles beyond browser defaults.

## Responsiveness (observed weakness)
There is **no viewport meta tag and no media query**. At 390px the 900px column is either clipped (with device emulation) or zoomed out to an unreadable size. The headline overflows and the hero video disappears off-canvas (see `home-390.png`). Our version has to keep the restraint *and* be responsive.

## The principles that make it feel this way
1. **One family, three weights, tight tracking.** Hierarchy comes from weight (400/600/700) and two ink colors, almost never from size. The only big type is the stacked name.
2. **The name is the logo.** A bold, solid-leaded, hand-broken stacked headline acts as the identity mark, so the page needs no logo graphic.
3. **Media carries the color.** The UI is achromatic (white, warm black, grey, hairlines). All color comes from research footage, which autoplays muted and loops without controls or frames.
4. **A single narrow column with generous empty margins.** A ~900px measure, no cards and no backgrounds, so a lot of white is left on purpose.
5. **Plain-text navigation.** Nav, link rows and paper links are bare words in 600 weight. There are no buttons, icons or pills, and hover is just an underline.
6. **Lists, not layouts.** Research and alumni are uniform, repeatable rows (thumbnail + four lines, or name + affiliation), so a new entry fits in without design work.
7. **One accent, used once.** The institutional color appears on a single phrase and nowhere else, which makes it a signature rather than a theme.
