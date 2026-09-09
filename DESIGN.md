# Asana Design System

Reference tokens and component specs, condensed for use by an LLM when generating UI code (HTML/CSS/React/etc). Values are extracted directly from the source design tokens — use them verbatim rather than approximating.

## Brand Positioning

Modern, professional, human-centric. Generous whitespace, restrained single-accent color use, pill-shaped buttons, minimal shadows. Depth comes from spacing and layering, not heavy elevation.

## Font

**Primary typeface:** Inter (weights 300, 400, 500, 600, 700)
**Fallback stack:** `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`
**Monospace (for code/hex values):** `'Courier New', Monaco, monospace`

Used uniformly for UI, headings, body, and forms — don't mix in other typefaces.

## Color Tokens

| Name           | Hex       | Role                                                          |
| -------------- | --------- | ------------------------------------------------------------- |
| Deep Charcoal  | `#0D0E10` | Primary text, UI elements, foundational base                  |
| Pure Black     | `#0D0D0D` | High-contrast text, primary surfaces (e.g. primary button bg) |
| Sky Blue       | `#00B2FF` | Primary accent — interactive elements, links, focus states    |
| Light Sky Blue | `#C8EBFC` | Secondary background, soft tint                               |
| Coral Red      | `#F06A6A` | Status alerts, error states, warnings                         |
| Slate Purple   | `#55649E` | Secondary accent, alternative actions                         |
| Charcoal Gray  | `#646F79` | Secondary text, muted elements, disabled                      |
| Dark Slate     | `#23282F` | Hover states, interactive emphasis                            |
| Pure White     | `#FFFFFF` | Primary background, card surfaces                             |
| Off-White      | `#F5F4F3` | Soft background, secondary surface                            |
| Border Gray    | `#DBDBDB` | Borders, dividers, hairlines                                  |
| Medium Gray    | `#6E6E6E` | Body text, secondary content                                  |
| Success Green  | `#28A745` | Success badges/status (functional, not in core brand palette) |

### Semantic aliases

| Token                   | Value                                       |
| ----------------------- | ------------------------------------------- |
| `--bg`                  | `#FFFFFF` (Pure White)                      |
| `--surface`             | `#F5F4F3` (Off-White)                       |
| `--text`                | `#0D0E10` (Deep Charcoal)                   |
| `--muted`               | `#646F79` (Charcoal Gray)                   |
| `--border`              | `#DBDBDB` (Border Gray)                     |
| `--accent`              | `#00B2FF` (Sky Blue)                        |
| `--accent-fg`           | `#FFFFFF` (text on accent-colored surfaces) |
| `--heading-title-color` | `#0D0E10`                                   |
| `--heading-label-color` | `#00B2FF`                                   |

**Rule:** use Sky Blue sparingly — for primary CTAs, links, and focus states only. Don't combine multiple accent colors (blue + purple, etc.) in a single composition.

## Typography Scale

All samples use Inter. Format: size · weight · line-height.

| Style          | Size  | Weight | Line-height | Usage                       |
| -------------- | ----- | ------ | ----------- | --------------------------- |
| Display XL     | 102px | 300    | 1.0         | Hero display text           |
| Display Lg     | 80px  | 300    | 1.0         | Large hero headings         |
| Heading XL     | 54px  | 300    | 1.15        | Page-level headings         |
| Heading Large  | 36px  | 400    | 1.15        | Section titles              |
| Heading Medium | 30px  | 400    | 1.2         | Subsection titles           |
| Heading Small  | 24px  | 500    | 1.2         | Card/block titles           |
| Body Regular   | 16px  | 400    | 1.75        | Paragraph text              |
| Body Small     | 14px  | 500    | 1.5         | Secondary body text         |
| Link           | 16px  | 500    | 1.5         | Inline links                |
| UI Label       | 14px  | 500    | 1.5         | Labels, typically uppercase |
| Caption        | 13px  | 300    | 1.5         | Fine print, captions        |

Hero title uses `clamp(54px, 6vw, 80px)` with weight 300 and letter-spacing `-.035em` for responsive scaling; emphasized spans (`<em>`) use a Sky Blue → Slate Purple gradient text fill (`linear-gradient(135deg, #00B2FF, #55649E)`).

Section labels (eyebrow text above titles): 14px, weight 500, uppercase, letter-spacing 0.06px, colored with the accent.

## Spacing Scale

4px base unit grid — all spacing values are multiples of 4.

| Token | Value |
| ----- | ----- |
| xs    | 4px   |
| sm    | 8px   |
| sm+   | 12px  |
| md    | 16px  |
| md+   | 20px  |
| lg    | 24px  |
| xl    | 32px  |
| 2xl   | 48px  |

**Rule:** minimum 24px gap between components to avoid crowding.

## Border Radius

| Token                | Value                        |
| -------------------- | ---------------------------- |
| `--r-none`           | 0px                          |
| `--r-sm`             | 3px                          |
| `--r-md`             | 4px                          |
| `--r-lg`             | 8px                          |
| `--r-xl` / `--r-2xl` | 16px                         |
| `--r-full`           | 100px (pill / fully rounded) |

**Rule:** keep radius usage consistent within a component family — don't mix values arbitrarily. Buttons use `--r-full` (pill shape); cards use 16px; inputs use 4px.

## Shadows / Elevation

Minimal elevation philosophy — depth from layering and spacing, not heavy shadows.

| Level   | Value                         | Usage               |
| ------- | ----------------------------- | ------------------- |
| Level 0 | none                          | Flat, no elevation  |
| Level 1 | `0 4px 12px rgba(0,0,0,.08)`  | Cards, subtle lift  |
| Level 2 | `0 8px 24px rgba(0,0,0,.12)`  | Dropdowns, popovers |
| Level 3 | `0 16px 48px rgba(0,0,0,.20)` | Modals, overlays    |

**Rule:** reserve heavy shadows (Level 3) for modals only.

## Other Tokens

- **Border widths:** 1px (thin, default), 2px (medium, emphasis)
- **Opacity:** 100% (full), 30% (disabled state)
- **Z-index layers:** Base = 1, Fixed (nav) = 3, Dropdown = 100, Modal = 1001

## Components

### Buttons

- Family: `.btn` (compact, 14px) or `.btn-full` (44px height, component-preview scale)
- **Primary:** bg `#0D0D0D`, text `#FFFFFF`, radius 100px (pill), padding 8px/24px, height ≥44px, hover opacity 0.85 or bg `#0A0A0A` with shadow `0 4px 12px rgba(13,13,13,.2)`
- **Secondary:** transparent bg, text `#0D0E10`, 1px border `#DBDBDB`, hover bg `rgba(13,14,16,.05)`
- **Ghost:** transparent bg, text `#646F79` (muted/accent depending on context), minimal styling, smaller height (32px), radius 3px
- **Disabled:** 30–40% opacity, `cursor: not-allowed`, pointer-events disabled
- All buttons: font-weight 500, no text decoration, `transform: scale(.97)` on active/press

### Text Input

- Default: bg `#FFFFFF`, border `#CFCFCF`, radius 4px, height 50px, padding 12px/16px, font 16px/300
- Focus: border `#00B2FF`, focus ring `0 0 0 3px rgba(0,178,255,.1)`, no default outline
- Placeholder color: `#646F79`

### Card

- bg `#FFFFFF`, border 1px `#DBDBDB`, radius 16px, padding 24px
- Shadow: Level 1 (`0 4px 12px rgba(0,0,0,.08)`)
- Title: 16px/500/`#0D0E10`; body: 14px/`#646F79`; CTA: primary button

### Badges

- 12px/weight 500, padding 4px/12px, radius 4px, white text
- Success: `#28A745` · Error: `#F06A6A` · Info: `#00B2FF`

## Do's & Don'ts

**Do:**

- Use Deep Charcoal (`#0D0E10`) for primary body text and UI elements
- Use generous whitespace to reduce cognitive load
- Apply Sky Blue (`#00B2FF`) sparingly — primary CTAs and focus states only
- Vary weight (300/400/500) for typographic hierarchy rather than only size
- Keep all clickable elements ≥44px height (touch accessibility)
- Use pill buttons (100px radius) for primary/secondary CTAs
- Use 16px radius + 1px solid borders for cards, consistently
- Use subtle shadows for elevation (Level 1), not heavy ones

**Don't:**

- Don't combine multiple accent colors in one composition
- Don't apply heavy shadows outside of modals
- Don't make buttons smaller than 44px height, or text below 12px
- Don't mix border-radius values inconsistently across similar components
- Don't crowd components — keep ≥24px gaps
- Don't substitute Inter with another typeface
- Don't drop line-height below 1.3× font size
- Don't disable elements without a visual cue (use 30% opacity)

## Base Layout

- Master layout: boxed `max-w-w-6xl`
- Clean with a good space
- Navbar: logo (left); History, Topup, avatar with dropdown (right)
- Avatar dropdown: credit remining, profile, logout

## Quick-Reference Token Summary

- **14** color tokens · **13** type styles · **4** shadow levels · **7** radius tokens
- Base spacing unit: **4px**
- Primary font: **Inter**
- Primary accent: **`#00B2FF`** (Sky Blue), used sparingly
