# משם לכאן — UX spec v1

Noa, 3 December 2026. The contract for the product screens. The brand kit (tokens, engraving illustrations, ink-on-paper motion) is the visual source of truth. Sample people in the spec (Larisa, Maya, the Lipshitz family) are illustrations only.

This file is the working copy for engineering. It follows Noa's 24 screens. One motion rule below is a correction to the cover, and it wins over any softer reading of the same moment.

## Correction — keepsake cover

The cover lid opens **backward** over **1400ms**:

```css
transform: rotateX(-118deg);
transition: transform var(--mk-duration-long) var(--mk-ease-paper);
transform-origin: 50% 43%;
```

- No fade on the lid.
- No page-turn.
- No light that follows a finger.
- `prefers-reduced-motion`: the lid is already open. No animation.

`apps/web/src/styles/motion.css` (`.box-lid-anim`) already uses this transform. Screen 9.1 still changes spreads with a 320ms fade. That fade is not a page turn, and it is not the lid.

## Product rules that bind every screen

- Hebrew, `lang="he"` and `dir="rtl"`, is the default. A switch on each screen: עברית · Русский · English. Latin is always `direction: ltr; unicode-bidi: isolate`.
- Russian (`:lang(ru)`) uses PT Serif for headlines and Source Sans 3 for UI, and sets `direction: ltr`.
- Touch target at least 56px. One primary button, full width, at the bottom. Body text at least 18px.
- Wine (`--mk-wine`) is only the route and its dots. Origin is a filled dot (משם). Arrival is a ring (לכאן).
- Route drawing is 1800ms, `ease-paper`, a mask with `pathLength="100"`. The dots stay `stroke-dasharray: 1.2 11` and `stroke-linecap: round`. Do not animate `dashoffset` on the dots.
- One new segment is drawn. The whole line is not redrawn for that segment. The first playback draws the whole family route **once**.
- At most three route draws at a time. No parallax. No bounce. No spinners. No breathing photos.
- `prefers-reduced-motion` and `html.reduce-motion` jump to the final state. A fade up to 200ms is allowed. Nothing else. Information is present in the static state.
- Cities with a kit skyline use that file. Every other city uses `illustrations/cities/skyline-generic.svg`. Do not invent icons.
- No prices and no purchase call to action in this phase of the product.

## Screen map

| Id   | Name                           | After |
| ---- | ------------------------------ | ----- |
| 1.1  | Landing                        | —     |
| 1.2  | Choose a keepsake              | 1.1   |
| 2.1  | Who and when                   | 1.2   |
| 2.2  | Names and language             | 2.1   |
| 2.3  | From and to                    | 2.2   |
| 3.1  | Building the route             | 2.3   |
| 3.2  | First playback (wow 1)         | 3.1   |
| 4.1  | Add photos                     | 3.2   |
| 4.2  | Restore, before and after      | 4.1   |
| 4.3  | Attach photos to stops         | 4.2   |
| 5.1  | Invite and five questions      | 4.x   |
| 5.2  | Grandparent opens the link     | 5.1   |
| 5.3  | Questions and recording        | 5.2   |
| 5.4  | Contributions come back        | 5.3   |
| 6.1  | Review animated photos (wow 2) | 4–5   |
| 6.2  | When something feels wrong     | 6.1   |
| 7.1  | Building the film              | 6     |
| 7.2  | First viewing and approval     | 7.1   |
| 8.1  | Cover (wow 3)                  | 7.2   |
| 9.1  | Page through the book          | 8.1   |
| 10.1 | Summary and payment            | 9.1   |
| 11.1 | Confirmation and share         | 10.1  |
| 11.2 | Family viewing page            | 11.1  |
| 11.3 | Delivery                       | 11.1  |

Phases 1–2 and 4–11 are specified below so the map does not invent a later screen. **This phase builds 3.1 and 3.2** at `/[locale]/journey/map`, with demo data from the journey form and `build_story`. The waitlist home page is unchanged.

## 3.1 Building the route

Almost full-screen engraved map: paper land, sea in water-lines, double frame, grain, vignette. Chrome when there is room: compass rose, cartouche, sea-waves, mountains. A ship, plane, or train is a passage mark, not a sticker.

Each new stop: the pin settles in 700ms (filled origin, open waypoint, ring destination), then **only the new segment** draws in 1800ms.

City names in Amatic (PT Serif under `:lang(ru)`). Sea and country names in Frank Ruhl, wide and faint. A year axis sits under the map.

Copy:

- Title: הנה המסע מתחיל להתגבש
- Body: הוסיפו תחנה אם הייתה: עיר, מעבר, נמל. אפשר לדלג על מה שלא ברור.
- Primary: ראו את המסע מצויר
- Secondary: הוסיפו תחנה

Empty: `states/empty.svg`, the frame already there, the route pale. Geocoding, if it ever waits, is a dot crawling on a short line, never a spinner. A missed place keeps the family's name and can continue without a point. `states/error.svg` is a broken sepia line, not a system-red alert.

Places that disappeared or were renamed keep the family's label. The point may be approximate. Hard stops can stay unnamed. Modern borders are not emphasized. The line is a human path.

Layout this phase must not repeat:

- Labels are not clipped. They are HTML, `white-space: nowrap`, and the camera pads for them.
- The side sheet uses the inline start (`order` / `border-inline-end`), so in RTL it sits on the right and in LTR on the left.
- On a phone the stop list is in the document flow under the map, with the primary button sticky in that panel.
- `minZoom` is 0. `fitBounds` padding stays smaller than half the map, so a short screen can still contain the route.

## 3.2 First playback

Full map. Ink reveal 2400ms if the map has not been seen, then the **one** family route draws once in 1800ms, `ease-paper`. Pins then settle in order, destination last (700ms). An optional second origin uses the same wine color and the same dash, at about 75% of the stroke width, and is drawn **after** the main route. It ends on the same arrival ring.

No flying camera, no rising music, no loop. Replay runs the same draw. Reduced motion shows the final state immediately. If drawing fails, show the static final map and replay, without a dramatic error.

Copy at the end: זה המסע של [שם]. עכשיו נוסיף את הפנים. Primary goes to the existing upload route (הוסיפו תמונות). Secondary: לראות שוב.

The route geometry is `representativeRoute` in `packages/film/src/map-geometry.ts` (`routePoly`, dotted, bend from the storyboard). The film stores the same segments.

## Other screens (not built in this phase)

**1.1 Landing.** Engraved hero, the route drawn once, then pins. No loop, no parallax, no 15–25s breathing photo. Reduced motion: final map. The live waitlist page stays as it is.

**1.2 Package.** Two offers in the spec (film, film with album). This phase does not show prices or a purchase button.

**2.1 Who and when.** Who the keepsake is for, and when it is needed.

**2.2 Names and language.** The name as the family writes it, in Hebrew and in Russian. Subtitle language. The card updates in place.

**2.3 From and to.** Mini-map starts at `states/empty.svg`. Origin pin, then destination ring. Quick chips. A skyline is a transition ornament, not a replacement for the map. The kit includes skylines for Kharkiv and Ashdod; cities without a file use `skyline-generic.svg`.

**4.1 Photos.** `states/upload.svg`, then the photo settles into the frame (700ms). No shouting progress bar. No breathing still.

**4.2 Restore.** Before and after, quiet.

**4.3 Attach.** Map above, photos below. Dragging onto a stop drops that pin and does not redraw the whole line.

**5.1 Invite.** WhatsApp to a grandparent, a call card with five questions, or a surprise for someone else.

**5.2 Grandparent opens.** Large type, one action, language already chosen by the buyer.

**5.3 Recording.** One question per screen. A plain ink circle for record. Skip is always visible. Do not invent a microphone icon.

**5.4 Contributions.** The buyer receives what the family sent.

**6.1 Animated stills (wow 2).** Review. No face animation when reduced motion is on.

**6.2 When it feels wrong.** A calm way to hold a photo back. Not an error alarm.

**7.1 Building the film.** Dots crawl the route (`states/processing.svg`, about 8s, linear). No spinner, no spinning compass, no jumping percent.

**7.2 First viewing.** Night chrome, gold edge, caption of place and year beside the frame, mini-map in the corner. Chapter change is the line drawing to the next stop and a 700ms crossfade. Not a wipe.

**8.1 Cover (wow 3).** Navy cloth, gold compass seal and name. The lid opens as in the correction above: 1400ms, `rotateX(-118deg)`, `ease-paper`. No confetti, no animated foil shine, no bouncing box, no finger light.

**9.1 The book.** The same map, without UI chrome. Spreads crossfade in 320ms. Not a skeuomorphic page turn.

**10.1 Payment.** In the full product this is a quiet archival summary. This phase does not build it and does not show a price or a pay button.

**11.1 Confirmation.** `states/success.svg` (the route closing on a ring). Not a green check.

**11.2 Family player.** Same player as 7.2. No signup wall, no marketing screen at the end.

**11.3 Delivery.** The keepsake is the subject, not a courier map. On delivery the lid may open once, with the same 1400ms correction.

## Motion budget

| Moment                    | Duration | Easing                         |
| ------------------------- | -------- | ------------------------------ |
| Route draw                | 1800ms   | ease-paper                     |
| Ink reveal, film open     | 2400ms   | ease-paper                     |
| Pin, photo, chapter       | 700ms    | ease-ink                       |
| Cover lid                 | 1400ms   | ease-paper, `rotateX(-118deg)` |
| Small fade, spread change | 320ms    | ease-exit                      |
| Processing crawl          | ~8s loop | linear, one CSS animation      |

## Deferred here

Screens other than 3.1 and 3.2, accounts, checkout, film rendering, and live geocoding beyond the gazetteer. The map uses one demo family (Kharkiv → Moscow → Ashdod, with Warsaw as a second origin) produced by the journey form and `build_story`.
