# Backpacker Kumar — Project Rules (`AGENTS.md`)

> Single source of truth for AI agents working in this repo.
> Keep rules short, testable, and high-signal. Add a rule whenever a mistake shouldn't happen twice.

## 1. Architecture & Stack
- Stack: React + TypeScript + Vite + Tailwind CSS.
- Prefer small, single-purpose components and existing utilities over new abstractions.
- Do not add new npm dependencies without asking first.

## 2. Design System & Visual Direction
- Read `stitch_gamified_travel_vlog_globe/aloha_atlas_design_system.md` for full color tokens, typography, desktop/mobile layout rules, and sticker specs before changing UI.
- Use existing theme tokens in Tailwind / `src/index.css` — never hardcode random hex colors or invent new font scales.
- Preserve the playful, hand-crafted sticker aesthetic (bold outlines, crisp comic speech bubbles, warm editorial contrast).
- Avoid generic "AI slop" patterns (excessive glassmorphism, neon gradients, cluttered bento grids).

## 3. Accessibility & UX
- Every interactive control must be keyboard accessible and have a clear `aria-label` when icon-only.
- Maintain WCAG AA color contrast for body text and buttons.
- Respect `prefers-reduced-motion` (e.g., use `kumar-static.png` fallback); animate GPU-only properties (`transform`, `opacity`).
- Mobile UX (iOS Safari / Android Chrome): use `dvh` instead of `vh`, bottom sheets instead of clipped popovers, `>= 16px` inputs (prevents iOS zoom), and `>= 40px` tap targets.
- Keep the top header strictly single-row on both desktop and mobile — never add floating second-row pills below it. Put new game modes inside `GamesOverlay`.
- For repeatable, game-like controls (e.g., **Spin Trip**), prioritize immediate, rewarding click feedback (press bounce / spin state) rather than disabled states.

## 4. Performance
- Lazy-load optional mascot moods, heavy modals, and below-the-fold media.
- Avoid `backdrop-blur` on full-screen mobile overlays above the live canvas; use a flat darker scrim (`bg-black/60`–`70`) on phones and keep blur for `sm:`/desktop if desired.
- Do **not** stack multiple CSS `drop-shadow()` filters on animated WebPs — it causes severe GPU heat/throttling on phones like iPhone 12.
- Keep `InteractiveGlobe.tsx` idle-paused when `document.hidden` is true or when rotation, zoom, and flight animations have settled.

## 5. Code Quality & Error Handling
- Keep TypeScript strict — avoid `any` unless unavoidable and commented.
- Handle empty, loading, and error states gracefully in UI components.
- Never silently swallow errors in empty `catch` blocks.
- Make minimal, scoped edits — do not refactor unrelated code.

## 6. Security & Privacy
- Never commit secrets, API keys, tokens, or `.env` files.
- Never use `dangerouslySetInnerHTML`, `eval`, or unvalidated external URLs (`javascript:`).
- Validate and sanitize any external data (such as synced YouTube playlists / RSS feeds) before rendering.
- Collect zero unnecessary personal data; keep client state transparent (e.g., `localStorage` only).

## 7. Asset & Git Guardrails
- Never edit or delete original sources in `mascot-src/`.
- Bake rounded white sticker outlines and soft drop shadows directly into `public/mascot/*.webp` (and `kumar-static.png`).
- After rebaking sprites with transparent shadow padding, check bottom-edge alignment in components like `IntroSplash.tsx` so tires/feet sit flush.
- Do **not** stage or commit unrelated local files unless explicitly asked:
  - `mascot-src/`
  - `src/components/Globe3D.tsx`
  - `tsconfig.tsbuildinfo`
  - `package.json` / `package-lock.json` (when untouched by the current task)
- Use clear, scoped commit messages on feature branches — never force-push to `main`.

## 8. Verification Before Finishing
- Run `npm run build` (`tsc -b && vite build`) after code or asset changes and fix all errors.
- For UI changes, verify both mobile and desktop viewports.
- When asked for advice or options, answer first — do not edit code until asked to proceed.
