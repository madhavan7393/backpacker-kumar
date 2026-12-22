---
name: "Aloha Atlas"
description: "Playful Hawaiian cartoon & die-cut travel-sticker design system for a gamified travel vlogger 3D globe explorer."
---

## Overview

Aloha Atlas is a sunlit, gamified travel-explorer design system built for a globe-trotting YouTube travel vlogger. It blends a cheerful Hawaiian cartoon island aesthetic—turquoise lagoons, volcanic peaks, golden beaches, and lush palms—with a tactile die-cut vinyl sticker & passport-stamp UI inspired by playful creator portfolios.

The interface feels like an interactive adventure map: buoyant rounded geometry, crisp ink-outline sticker borders, warm sand-tinted surfaces, and clear visual hierarchy that keeps the central interactive globe as the hero while letting viewers jump straight into country playlists, tour stops, and explorer achievements.

## Colors

The palette pairs **Pacific Lagoon** (`primary`) for interactive controls and ocean depth with **Sunset Coral** (`secondary`) for live badges, tour pins, and XP highlights, and **Palm Emerald** (`tertiary`) for visited country checkmarks and island accents. **Sunbeam Gold** (`sand-gold`) and **Surf Foam** (`lagoon-sky`) act as playful sticker accents.

```yaml
colors:
  sand-gold: "#FFD166"
  on-sand-gold: "#2E1E00"
  lagoon-sky: "#8EE3EF"
  on-lagoon-sky: "#002B36"
  light:
    primary: "#005D90"
    on-primary: "#FFFFFF"
    primary-container: "#0077B6"
    on-primary-container: "#F3F7FF"
    secondary: "#AF3019"
    on-secondary: "#FFFFFF"
    secondary-container: "#FE694C"
    on-secondary-container: "#650B00"
    tertiary: "#00664D"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#058163"
    on-tertiary-container: "#DEFFEF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7F9FF"
    on-background: "#181C20"
    surface: "#F7F9FF"
    surface-dim: "#D7DAE0"
    surface-bright: "#F7F9FF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F4F9"
    surface-container: "#EBEEF4"
    surface-container-high: "#E6E8EE"
    surface-container-highest: "#E0E2E8"
    on-surface: "#181C20"
    surface-variant: "#DCE3EE"
    on-surface-variant: "#404850"
    outline: "#707881"
    outline-variant: "#BFC7D1"
    inverse-surface: "#2D3135"
    inverse-on-surface: "#EEF1F6"
    inverse-primary: "#94CCFF"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#94CCFF"
    on-primary: "#003352"
    primary-container: "#0077B6"
    on-primary-container: "#F3F7FF"
    secondary: "#FFB4A5"
    on-secondary: "#650B00"
    secondary-container: "#901904"
    on-secondary-container: "#FF9F8C"
    tertiary: "#76D9B5"
    on-tertiary: "#003829"
    tertiary-container: "#058163"
    on-tertiary-container: "#DEFFEF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101418"
    on-background: "#E0E2E8"
    surface: "#101418"
    surface-dim: "#101418"
    surface-bright: "#36393E"
    surface-container-lowest: "#0B0F12"
    surface-container-low: "#181C20"
    surface-container: "#1C2024"
    surface-container-high: "#272A2F"
    surface-container-highest: "#31353A"
    on-surface: "#E0E2E8"
    surface-variant: "#404850"
    on-surface-variant: "#BFC7D1"
    outline: "#8A919B"
    outline-variant: "#404850"
    inverse-surface: "#E0E2E8"
    inverse-on-surface: "#2D3135"
    inverse-primary: "#006399"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

Aloha Atlas pairs **Boogaloo** for expressive, tropical-comic display headlines with **Fredoka** for friendly, ultra-legible UI labels and body copy, and **Fragment Mono** for coordinates, view counts, and XP telemetry.

```yaml
typography:
  display-lg:
    fontFamily: "Boogaloo"
    fontSize: 48px
    fontWeight: 400
    lineHeight: 52px
    letterSpacing: 0.25px
  display-lg-mobile:
    fontFamily: "Boogaloo"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "Boogaloo"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 40px
    letterSpacing: 0.25px
  headline-lg-mobile:
    fontFamily: "Boogaloo"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Fredoka"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Fredoka"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Fredoka"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Fredoka"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Fredoka"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Fredoka"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Fredoka"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Fragment Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

### Desktop (`lg+`, `>= 1024px`)
Uses a **Full-Viewport Interactive Stage** (`h-[100dvh]`) with floating HUD islands anchored around the central interactive globe:
- **Center / Hero:** Interactive globe (`InteractiveGlobe.tsx`), idle-paused when `document.hidden` is true or animations have settled.
- **Right Side:** Destination video playlist drawer (`PlaylistDrawer.tsx`) with fixed max height and clean internal scrolling.
- **Bottom Dock:** **Left-aligned** (not centered) so it stays visually clear of the right-side playlist drawer, with `KumarMascot` perched above the dock.
- **Top:** Compact navigation & filter bar (`GlobeFilterBar.tsx`).

### Mobile (`< 1024px`)
Uses a single-column **Dynamic Full-Viewport Canvas** (`h-[100dvh]`, never `vh`) so shifting iOS Safari / Android Chrome toolbars never clip controls:
- **Header:** Compact single-row mobile header (`MobileHeader.tsx`).
- **Playlists, Filters & Episodes:** Open as **bottom sheets** (`h-[82dvh]` / `max-h-[94dvh]`) anchored to the bottom edge — never desktop sidebars or clipped popovers.
- **Overlay Scrims:** Use a flat darker scrim (`bg-black/60`–`70`) on mobile above the live canvas to avoid GPU throttling. Reserve `backdrop-blur` for `sm:`/desktop only.

A strict `8px` spacing scale keeps floating cards and sticker badges aligned.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Component & Asset Rules
- **Buttons & Inputs:** Crisp `2px` ink borders + hard sticker shadows (`sticker-shadow-sm` / `sticker-shadow`); minimum `40px` tap target on mobile; `>= 16px` font size on inputs to prevent iOS auto-zoom.
- **Modals & Bottom Sheets:** `PassportModal`, `VideoTheaterModal`, `SouvenirsModal`, and `PlaylistDrawer` use rounded top sheets on mobile (`rounded-t-2xl`) and centered bordered cards on desktop (`sm:rounded-xl sm:border-2`).
- **Mascot Stickers (`public/mascot/*.webp`):** Bake the rounded white die-cut outline and soft drop shadow directly into the WebP frames (never stack CSS `drop-shadow()` filters on animated WebPs). After rebaking sprites with transparent shadow padding, adjust bottom margin (e.g., `IntroSplash.tsx` chicken bus) so tires/feet sit flush with the bottom edge.

## Elevation & Depth

Cards, docks, and die-cut stickers use a **Tactile Cartoon Sticker** depth strategy: crisp `2px` solid ink borders (`outline` or `on-surface`) paired with offset hard drop shadows (`0 4px 0` or `4px 4px 0`) so every floating HUD panel and travel sticker feels like a physical cutout layered over the Hawaiian island backdrop.

## Shapes

Generous, bubbly rounded corners reinforce the friendly cartoon island aesthetic: pill-shaped docks and filter chips (`full`), plump floating HUD panels (`xl` / `lg`), and soft video thumbnail frames (`md`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 16px
  lg: 24px
  xl: 32px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel springy and responsive, like peeling or pressing a physical sticker. Hover states lift elements slightly (`-2px`) with snappy `120ms` ease-out transitions, while drawers and modals slide in smoothly over `240ms`. All motion honors `prefers-reduced-motion` and animates only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Energetic, adventurous, and welcoming—like a travel creator welcoming subscribers onto their island map ("Tap a pin to watch the series!", "92 of 195 countries stamped").
- **Capitalisation:** Sentence case for video titles and descriptions; crisp Title Case for navigation tabs, tour names, and achievement badges.
- **Button and action labels:** Action-oriented verb phrases ("Watch Series", "Explore Country", "Stamp Passport", "Play Episode").
- **Numbers and stats:** Tabular figures (`tabular-nums`) for view counts, distances (`km`), XP points, and country completion counters (`92 / 195`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
