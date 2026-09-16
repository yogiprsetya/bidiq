# bidiq brand assets

Brand **files** live here. Brand **values** (name, tagline, colors, asset paths) live in `app/brand.ts` (`BRAND`) — edit those there, not here.

- `.svg` = vector master; edit shape here.
- `.png` = export from SVG; regenerate, never hand-edit.
- Not bundled — all served as public URLs, `/brand/<file>`.

Import: `./brand` from `app/*`; `~/app/brand` from `components/*`, `hooks/*`.

## BRAND fields

| field               | value                               | reaches                                        |
| ------------------- | ----------------------------------- | ---------------------------------------------- |
| `name`              | `bidiq`                             | `<title>`, manifest `short_name`, logo label   |
| `tagline`           | `Bikin CV yang cocok sama lowongan` | `<title>`, manifest `name`                     |
| `description`       | ID product blurb                    | `metadata.description`, manifest `description` |
| `lang`              | `id`                                | `<html lang>`, manifest `lang`                 |
| `colors.primary`    | `#1868DB`                           | primary CTA, `theme_color`, `themeColor`       |
| `colors.ink`        | `#292A2E`                           | body text (see `DESIGN.md`)                    |
| `colors.background` | `#FFFFFF`                           | manifest `background_color`                    |

## Assets

`used` = referenced by shipping code. `unused` = exported, not yet wired.

| file                             | size                         | status                                            |
| -------------------------------- | ---------------------------- | ------------------------------------------------- |
| `bidiq-wordmark.svg`             | vector 423x189, white bg     | unused; `BRAND.assets.wordmark`                   |
| `bidiq-wordmark.png`             | raster 1x                    | unused                                            |
| `bidiq-wordmark@2x.png`          | raster 2x                    | unused                                            |
| `bidiq-wordmark@3x.png`          | raster 3x                    | unused                                            |
| `bidiq-wordmark-white.svg`       | vector 423x189, `#1868DB` bg | unused; `BRAND.assets.wordmarkWhite`, blue panels |
| `bidiq-wordmark-white.png`       | raster 1x                    | unused                                            |
| `bidiq-wordmark-white@2x.png`    | raster 2x                    | unused                                            |
| `bidiq-wordmark-white@3x.png`    | raster 3x                    | unused                                            |
| `bidiq-icon-32.png`              | 32px                         | used → `app/icon.png`                             |
| `bidiq-icon-32.svg`              | vector                       | unused                                            |
| `bidiq-icon-1024.png`            | 1024px                       | unused; icon master, downscale source             |
| `bidiq-icon-1024.svg`            | vector                       | unused                                            |
| `bidiq-icon-blue-1024.png`       | 1024px                       | unused; `#1868DB` variant                         |
| `bidiq-icon-blue-1024.svg`       | vector                       | unused                                            |
| `bidiq-icon-square.png`          | 1024px                       | unused; square, no rounded corners                |
| `bidiq-icon-square.svg`          | vector                       | unused                                            |
| `bidiq-apple-touch-icon-180.png` | 180px                        | used → `app/apple-icon.png`                       |
| `bidiq-apple-touch-icon-180.svg` | vector                       | unused                                            |
| `bidiq-pwa-192.png`              | 192px                        | used; purpose `any`                               |
| `bidiq-pwa-192.svg`              | vector                       | unused                                            |
| `bidiq-pwa-512.png`              | 512px                        | used; purpose `any`                               |
| `bidiq-pwa-512.svg`              | vector                       | unused                                            |
| `bidiq-pwa-maskable-512.png`     | 512px                        | used; purpose `maskable`                          |
| `bidiq-pwa-maskable-512.svg`     | vector                       | unused                                            |
| `bidiq-og-1200x630.png`          | 1200x630                     | used; `openGraph.images` + `twitter.images`       |
| `bidiq-og-1200x630.svg`          | vector                       | unused                                            |

## Notes

- PWA icons come from `app/manifest.ts` via `BRAND.assets.pwa192` / `pwa512` / `pwaMaskable`. `maskable` needs a safe-zone — Android crops to an adaptive shape.
- `app/icon.png` and `app/apple-icon.png` are byte-identical copies, not references. Next reads them by file convention, so they cannot point at `/brand`:

  ```
  cp public/brand/bidiq-icon-32.png app/icon.png
  cp public/brand/bidiq-apple-touch-icon-180.png app/apple-icon.png
  ```

- Wordmark SVGs carry their own background `rect` (white, or `#1868DB` for the white variant). Place only on a matching background.
- `twitter` card is `summary_large_image`, so the 1200x630 ratio matters.
- `components/common/logo.tsx` renders a native `<img>` (not `next/image`: the SVG is vector, already tiny, and optimization is pointless). Default variant uses `BRAND.assets.wordmark`, `variant="inverse"` uses `wordmarkWhite` for `bg-primary` panels. `alt` is `BRAND.name`, so the accessible name still matches `/bidiq/i` — `navbar.spec.tsx` and `landing-navbar.spec.tsx` query that link by name.

## Invariants

Enforced by `app/brand.spec.ts`:

- every `BRAND.assets` path resolves to a real file here, and starts with `/brand/`
- `layout.tsx` and `manifest.ts` import `./brand` and hardcode no brand values
- `logo.tsx` uses `BRAND.name` and both wordmark asset paths, and hardcodes no `/brand/` URL
- this README names every file in the folder

## Regenerate

Image-generator prompt:

> Flat vector logo asset for "bidiq", an Indonesian CV-builder web app.
> Wordmark: lowercase "bidiq" in bold geometric sans, ink `#292A2E` on white
> (white `#FFFFFF` version for blue backgrounds). Icon: rounded-square app
> icon, primary blue `#1868DB` background with white lowercase "b" mark,
> generous padding for maskable safe-zone. Style: minimal, friendly,
> Atlassian-Loom-like enterprise clarity, no gradients, no shadows, no photo.
> Export: SVG master + PNG at 32 / 180 / 192 / 512 / 1024, OG 1200x630 with
> wordmark + tagline "Bikin CV yang cocok sama lowongan".

Steps:

1. Export SVG master plus PNGs (32 / 180 / 192 / 512 / 1024, OG 1200x630).
2. Re-copy the two file-convention icons (see Notes).
3. `pnpm test app/brand.spec.ts` — fails if a `BRAND` path has no file.
