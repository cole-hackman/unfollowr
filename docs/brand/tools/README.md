# Brand tools

Generate every asset under `next/public/brand/` from one parametric spec.
Ported from Track Toolkit's identity pipeline (cole-hackman/tracktoolkit#41)
so the two products share a system: rounded pill shapes on a 48-unit grid
(bar 10, gap 5), flat fills, Space Grotesk 600 outlines.

## Run

```sh
mkdir -p /tmp/brand-deps && cd /tmp/brand-deps && npm init -y && npm i --no-audit --no-fund sharp fontkit
BRAND_DEPS=/tmp/brand-deps node docs/brand/tools/build-all.cjs
```

## The mark

`mark-spec.cjs` holds the geometry and colours. Every piece is a pill. The
chosen candidate, `person`, is an account (head and shoulders) with a minus:
unfollow. `lists` (who you follow against who follows back, one missing) is
the runner-up, rendered to `../preview/mark-alt.svg`. Change `CHOSEN` and
rebuild to swap.

Colours: brand blue `#2563EB` (the site's `--primary`), deep `#1D4ED8`, ink
`#111827` (`--text`). Paper `#FAFBFC` and night `#0E121A` are preview
backgrounds only, never inside a logo file. The constant names (`ORANGE`,
`ORANGE_DEEP`) are kept from Track Toolkit so the builders stay identical.

## Scripts

| Script | Output |
|---|---|
| `build-mark.cjs` | `mark*.svg`, transparent `icon-{512,192,180,24}.png` (maskable framing), opaque `apple-touch-icon.png`, candidate/contact/maskable sheets |
| `build-wordmark.cjs` | `wordmark{,-dark,-mono-ink,-mono-white}.svg` (outline-only), 1200 px and 28 px PNGs |
| `build-stacked.cjs` | `wordmark-stacked*.svg/.png`, `stamp-{ink,white}` |
| `build-og.cjs` | opaque 1200x630 `og-image.png` / `.svg` with safe-area and clearance checks |
| `build-banner.cjs` | LinkedIn banner, 1128x191 at 2x, in `docs/brand/social/`: the homepage hero's `.hero-rain` streaks (frame 0) drawn stronger, with the tagline |
| `text-outline.cjs` | shared typography and the outline-only SVG assertion |
| `verify-png.cjs` | alpha, corner and edge checks on exported PNGs |

Review sheets go to `docs/brand/preview/` and are never served.

## Font

`fonts/SpaceGrotesk[wght].ttf`, Space Grotesk 2.000 by Florian Karsten, SIL
OFL 1.1 (`fonts/OFL.txt`). Weight 600 is an instance of the variable axis.
