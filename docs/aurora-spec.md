# Aurora — UI spec (approved)

The redesign changes how the app looks, never what it does. Every screen, sheet,
setting, theme and font option stays. Data and its storage format are not touched.

References: Dribbble shots "Velora" (soft glass, misty page, action circles, AI orb,
analytics line chart) and "RevoPay" (gradient hero card, dark floating tab bar with a
glowing centre button, status words on rows).

## Rule of one
Each screen gets **one** gradient hero for its single most important number.
Everything else sits on calm panels. Gradient appears only on: the hero, the Add
button, and AI.

## Colours (theme keys in `js/core/theme.js`)
| Role | Key | Aurora Light | Aurora Dark |
|---|---|---|---|
| Page | `bg` | `#EEF1F8` | `#0B0D1A` |
| Panel | `sf` / `sfg` | `#FFFFFF` | `#161A2E` |
| Inner fill | `sf2` | `#F3F5FA` | `#1E2340` |
| Text | `tx` | `#0F1324` | `#F2F4FB` |
| Secondary text | `td` | `#4A5272` | `#AEB5CF` |
| Muted text | `tm` | `#626A88` | `#8E96B4` |
| Action | `ac` | `#3F6FE0` | `#7FA2FF` |
| Money in | `mt` | `#11834A` | `#4ADE94` |
| Money out / alert | `co` `ro` | `#D93A43` | `#FF7A80` |
| Hero gradient | `g1 g2 g3` | `#4F66E8 → #6A52E6 → #A84AD2` | same |
| Add button | `fab1 fab2` | `#8E4BE8 → #C2338F` | same |

Every text colour reaches at least 4.5:1 on its panel. Muted text in the older themes
is lifted to pass: Dark `#8C8C92`, Navy `#7B899C`, Slate `#8E959D`, Light `#76726D`,
Parchment `#796B4D`, Studio `#747478`.

## Type
One family (the chosen text font; default Inter / system), digits always tabular.
| Style | Size / weight | Use |
|---|---|---|
| Display | 34 / 700 | Main number on a screen |
| Title | 22 / 700 | Screen and section titles |
| Headline | 17 / 600 | Card titles, key amounts |
| Body | 15 / 500 | Rows |
| Secondary | 13 / 400 | Subtitles, dates |
| Caption | 12 / 500 | Labels and chips — sentence case, no letter-spacing |

Nothing below 12px. Paise show at 55% size, 60% strength, and only when not zero.
The 14 font choices, number font, number size and text size (80–140%) all stay.

## Shape, space, depth
- Corners: sheet 28 · hero 22 · panel 18 · inner/input 12 · pill 999.
- Spacing on a 4-pt grid: 4 8 12 16 20 24 32. Gutter 16, panel padding 16, 12 between
  panels, 24 between sections.
- Depth instead of borders: panels get a soft shadow; floating items (tab bar, Add)
  a deeper one; sheets the strongest. Borders only on inputs and selected items.

## Components
- **Sheet** (`Sht`): 28 top corners, grab handle, frosted sticky title, 52px gradient
  primary button.
- **Input** (`FI`): sentence-case label above, 52px soft field, blue focus ring.
- **Toggle row** (`TR`): list row with a switch.
- **Tag** (`Pl`): 12px sentence case on a tinted pill.
- **Section header** (replaces `Mast` and spaced uppercase mono labels): 17/600 + "See all".
- **Transaction row**: 40px tinted circle (category emoji kept), name, details, amount,
  coloured status word under the amount.
- **Buttons**: primary gradient pill, secondary soft pill, text link.
- **Action-circle row**, **hero card** with frosted pill buttons, **banner carousel**
  (quote, lesson, reinvestments, welcome, restore, review — each still dismissible).
- **Tab bar**: dark floating pill `#14172B` in every Aurora theme, labels, 56px glowing
  Add; the quick/add/move menu stays.
- **Header**: frosted bar, Threads / Analytics / Wealth buttons; undo/redo pill.
- **Charts**: gradient-filled lines with high/low markers, one highlighted bar, donuts;
  600ms draw.

## Numbers
Lakh grouping, paise only when not zero (faded), short forms (₹51.8k, ₹1.2L, ₹2.3Cr)
only where space is tight, true minus sign, tabular digits, hero numbers shrink to fit.

## Screen families (one hero each)
Home · Capture · History · Insights · AI · Rules · Budgets & planning · Accounts &
cards · Bills & recurring · Savings & goals · Wealth & loans · Life · Settings.
All 92 routed views follow their family's pattern.

## Motion, gestures, glass, accessibility
- Tap 97% / 120ms; sheets spring 320ms; screens slide 240ms; charts draw 600ms;
  reduce-motion → fades.
- Existing swipes and vibration cues kept. New swipe actions only as opt-in.
- At most 3 blurred layers (top bar, tab bar, sheet); no blur on scrolling content;
  reduce-transparency → solid.
- Tap targets ≥ 44px; contrast ≥ 4.5:1 in every theme; checked at 80/100/140% text.
- Sentence case everywhere; buttons say what they do.
- Empty: icon + one line + one action. Loading: placeholder shapes. Error: red panel
  with Try again.
- Landscape: panels in two columns. Print/PDF exports unchanged.

## Decisions (approved defaults)
- Default theme for new installs: Aurora Dark. Saved theme choices are kept.
- Info cards on Home: swipeable banner.
- Category icons: existing emoji inside tinted circles.

## Safeguards
1. No change to stored data.
2. A test opens every routed view and fails on a missing or broken screen.
3. A test checks text contrast in every theme.
4. Before/after screenshots per step; work lands on a branch first.

## Rollout (all steps shipped)
1. Foundations (themes, type scale, building blocks, tab bar, header, tests)
2. Home · 3. Capture · 4. Insights & AI · 5. Accounts, cards, bills, savings
6. Wealth & loans · 7. Life & settings · 8. Final polish

## How to apply Aurora to new screens
- A screen's hero: add `className: c.aurora ? "au-hero" : undefined` (and a
  `data-hero` name) to its main summary card. Use `Amt` for the hero amount.
- AI screens: `AiHero` (orb + greeting). Amount inputs: the `amt-hero` class.
- Labels in sentence case; sizes from the type table; colours only from `c.*`.
- Large text (120%+) sets `html[data-fz="lg"]`: tabs go icon-only, the header
  logo hides.
