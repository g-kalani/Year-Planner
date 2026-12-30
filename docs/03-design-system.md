# 03 · Design system

The direction is fixed: warm, minimal, slightly vintage stationery. Tokens live in `src/styles/index.css`; components use tokens, never raw values.

## Colour

### Primary palette (from the brief)

| Token | Hex | Use |
| --- | --- | --- |
| `ivory` | `#F9F1E3` | Page |
| `cream` | `#F0DCC2` | Desk, fills, hover, empty states |
| `taupe` | `#C1936F` | Rules, borders, ornaments |
| `sage` | `#9BB083` | Completed, selected |
| `brown` | `#8C5A45` | Cover cloth, large ornamental type |
| `rose` | `#EBB0A0` | Today, selected |
| `honey` | `#F0C05F` | Cover ornament, doodles |
| `water` | `#9CC7D3` | Water, doodles |
| `dusk` | `#BDB4DA` | Sleep, doodles |

These are livelier relatives of the colours in the original brief, changed at the owner's request (D20).

### Derived shades

Taupe, sage, rose and brown do not reach 4.5:1 on ivory, so they are never used for body text. These darker relatives are:

| Token | Hex | Use |
| --- | --- | --- |
| `ink` | `#4A3B33` | All writing and headings |
| `ink-soft` | `#6A564A` | Labels, dates, secondary text |
| `paper` | `#FDF9F1` | Raised paper: dialogs, photo mounts |
| `alert` | `#8F4A3F` | Errors only |

Trackers and doodles may use the whole palette. Elsewhere, at most two accents appear on one page.

### Tracker colours

| Tracker | States |
| --- | --- |
| Mood (default, editable) | Joyful `#F0C05F` · Good `#9DB685` · Okay `#F1DDB0` · Low `#9FBFCB` · Difficult `#8C6A8A` |
| Anxiety | One hue from light to dark over the configured number of levels: `#F0DFEA` to `#D0B0CC` with dark numerals, then `#85607F` to `#5A3A58` with pale ones. The shades between are skipped because neither numeral is readable on them. Plum is used nowhere else. The number is printed in the cell. |
| Health (default, editable) | Well `#A9C191` · Tired `#BDB4DA` · Sick `#E3A876` · In pain `#C0604F` · Energetic `#F3C95F` |
| Self-care, exercise, meditation, walk / outdoors, own habits | Done: full sage · Partly: diagonal half · Not done: small cross |
| Water | Cell fills from the bottom in proportion to the target, in three blues, with the number of glasses |
| Sleep | Dusk, filling only the slept part of the hour. In Year in Pixels, light to deep lavender from 4 to 9 hours, with the number printed |

Every state is also given as text for assistive technology and in the tooltip, and is distinguishable by shape, number or fill as well as colour.

## Typography

| Role | Face | Size / line |
| --- | --- | --- |
| Display (cover, month names) | Cormorant Garamond 500 | 48–84 px |
| Page title | Cormorant Garamond 500 | 32 px / 1.1 |
| Section heading | Cormorant Garamond 600 | 20 px / 1.2 |
| Body and writing | Alegreya Sans 400 | 16 px / 1.5 |
| Labels, dates | Alegreya Sans 500 | 14 px |
| Tracker numerals | Alegreya Sans 500 | at least 11 px |
| Annotation | La Belle Aurore | 20 px or more, decorative only |

- Fonts are self-hosted, so no request goes to a font service.
- Form fields are never below 16 px on phones, which prevents iOS from zooming.
- Sentence case throughout. Handwriting is used for short annotations, at most one per page.

## Spacing and page

Spacing steps: 4, 8, 12, 16, 24, 32, 48 px.

| | Wide (≥ 960 px) | Tablet (600–959 px) | Phone (< 600 px) |
| --- | --- | --- | --- |
| Pages shown | 2 | 1 | 1 |
| Page width | up to 660 px, fluid | up to 680 px | full width |
| Page height | window minus navigation, up to 880 px | same | same |
| Page padding | 36 px outer, 40 px towards the spine | 32 px | 18 px |

On wide screens no taller than 800 px, titles, margins and tracker rows tighten so a whole month still fits.

Proportions sit near 3:4 (a B5 notebook) and flex with the window rather than letterboxing. Content that outgrows a page scrolls **inside that page**; the book never scrolls.

## Book

- **Desk:** flat cream, a shade darker than the page.
- **Cover:** brown cloth with a fine weave, a debossed double frame, title in cream serif and a botanical sprig.
- **Block:** three hairline page edges on each outer side. The visible thickness left and right shifts with progress through the book.
- **Spine:** a soft shadow falling into the gutter, about 40 px each side.
- **Corners:** 3 px. Paper has nearly square corners.

## Texture, borders, shadow

- Paper grain is an SVG noise tile at about 5% opacity.
- Rules are 1 px taupe at 45%. Writing areas may have ruled lines matched to the line height.
- Three shadows exist: the book on the desk, a photograph on the page, a dialog above it.

## Ornament

Line-drawn botanicals in inline SVG, stroked in taupe, brown or honey, always `aria-hidden`. Each month's cover has its own: snowdrops, willow, daffodils, cherry, lily of the valley, poppies, lavender, sunflower, wheat, oak, rosehips, fir.

Doodles (`Doodles.tsx`) are small ink drawings with a loose wash of palette colour. One sits beside each page title; a row of three appears at the foot of a page only while at least 120 px are left over, so it gives way to writing and never causes scrolling. Each week has its own pair. The scrapbook and vision board keep theirs to the title, because the pictures are the decoration there.

## Controls

| Element | Treatment |
| --- | --- |
| Primary button | Ink fill, ivory text, 2 px corners. At most one per page or dialog |
| Quiet button | Text with a thin underline |
| Icon button | 32 px target with a mouse, 40 px on touch; always has an accessible name |
| Text field | No box: a rule beneath, which darkens on focus. Free-writing areas gain the same rule while focused |
| Writing area | Ruled paper, grows with the text |
| Checkbox | Hand-drawn square with an ink tick |
| Completed task | Ink-soft with a fine strike |
| Focus | 2 px ink outline, offset 2 px |
| Dialog | Sheet of `paper`; full height on phones |

## Tracker cells

Habit grid: days as rows, habits as columns, which suits a portrait page. Cells have slightly irregular corners and leave a sliver of paper around the fill, which has faint pencil strokes, as if coloured by hand. The current day carries a rose mark beside the date; a faint gap follows each Sunday.

## Motion

| Movement | Duration |
| --- | --- |
| Book opens | 1100 ms |
| Page turn | 620 ms |
| Page turn, single-page mode | 380 ms |
| Tick, fill, hover | 120–160 ms |

One thing moves at a time. Nothing loops. A second navigation during a turn interrupts it immediately. With `prefers-reduced-motion`, turns become an instant change.
