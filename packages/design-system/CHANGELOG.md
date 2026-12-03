# Changelog

## 0.1.0 — 2026-12-03

First version of the design system in code (Maya).

### Added

- Tokens generated from `tokens/tokens.json`: CSS variables (`--mk-*`, with a `:lang(ru)` block), a TS export (`color`, `font`, `duration`, `ease`, `route`, `keepsakeLid`, `copy`, `cssVar`, …), a Tailwind v3 preset and a Tailwind v4 `@theme`. A parity check keeps them identical to the kit's `tokens.css`.
- Motion: `useReducedMotion` (media query + `html.reduce-motion`), `usePlayOnce`, `useInView`, `transition()`, `stagger()`.
- RTL primitives: Button, LinkButton, Link, Input, TextArea, Frame, Card, Badge, AiPill, Tabs, LanguageSwitch, Modal, Sheet, Stepper, Toast, EmptyState, ErrorState, SuccessState, WaitingState, CrawlLine.
- Map: MapCanvas, Route (`main` / `secondOrigin` / `pale`, draws once), Pin (drop and settle), CityMark (generic fallback), PlaceCard, Compass, Cartouche.
- Photo: PhotoFrame (`aiAnimated` always shows «הנפשה מלאכותית»), UploadDropzone. Film: FilmTitleCard, ChapterTransition. Keepsake: KeepsakeReveal (1400ms rotation only).
- 54 illustration components generated from the kit SVGs, with token-only colour props and scoped ids.
- Hebrew RTL docs and playground (Vite), with replay buttons and a reduce-motion toggle; screenshot script; brand-rule tests.
- Next.js App Router ready: components with hooks carry `"use client"`; illustrations without ids stay server components. Illustrations that would shadow a component are suffixed `Mark` (`PhotoFrameMark`, `LanguageSwitchMark`, `CartoucheMark`). `size="auto"` lets a class size an illustration.

### Brand kit changes

- `tokens.json`: added `color.nightMid`, `typography.weights`, `typography.leading`, `typography.tracking.latin`, `typography.scale.chip`, `border.*`.
- `illustrations/map/mountains.svg`: 25.4KB → 8.0KB (hatch lines merged into paths; visually identical). It was over the 20KB budget.
