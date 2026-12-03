# @fj/design-system — מערכת העיצוב של «משם לכאן» בקוד

דיו על נייר חם. יין רק למסלול. תנועה איטית, שקטה, מכובדת. הכל ממקור אחד: `tokens/tokens.json` וספריית האיורים של קיט המותג.

> לאָרי ולנועה. הקוד באנגלית, ההסברים בעברית. כל מה שכאן נעול מול `brand/ILLUSTRATION_AND_MOTION.md`; אם משהו כאן סותר אותו, הקיט קובע ותפתחו לי issue.

## מה יש בחבילה

| שכבה       | מה                                                                                                                                                                | איפה                                   |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| טוקנים     | משתני CSS (`--mk-*`), ייצוא TS, preset ל־Tailwind v3 ו־`@theme` ל־Tailwind v4, כולל תנועה                                                                         | `src/tokens/generated/`, `tailwind/`   |
| תנועה      | `useReducedMotion`, `usePlayOnce`, `useInView` (IntersectionObserver בלבד), `transition()`, `stagger()`                                                           | `src/motion/`                          |
| בסיס (RTL) | `Button` `LinkButton` `Link` `Input` `TextArea` `Frame` `Card` `Badge` `AiPill` `Tabs` `LanguageSwitch` `Modal` `Sheet` `Stepper` `Toast`                         | `src/components/primitives/`           |
| מצבים      | `EmptyState` `ErrorState` `SuccessState` `WaitingState` (לולאת דיו, משבצות הודעה, שורת המתנה ארוכה אחרי 20 שניות) `CrawlLine`                                     | `src/components/primitives/States.tsx` |
| מפה        | `MapCanvas` `Route` (נמשך פעם אחת, `secondOrigin`, fallback לתנועה מופחתת) `Pin` (נופלת ומתיישבת) `CityMark` (עם fallback כללי) `PlaceCard` `Compass` `Cartouche` | `src/components/map/`                  |
| תצלום      | `PhotoFrame` (`aiAnimated` ⇒ תווית «הנפשה מלאכותית» שאי אפשר להסתיר) `UploadDropzone`                                                                             | `src/components/photo/`                |
| סרט        | `FilmTitleCard` (2400ms על לילה) `ChapterTransition` (crossfade 700ms)                                                                                            | `src/components/film/`                 |
| מזכרת      | `KeepsakeReveal` — המכסה מסתובב 1400ms, סיבוב בלבד                                                                                                                | `src/components/keepsake/`             |
| איורים     | 54 רכיבי React מה־SVG של הקיט; `illustrations` (רישום), `cityMarks` (slug→רכיב)                                                                                   | `src/illustrations/generated/`         |

## התקנה באפליקציה (apps/web)

```jsonc
// apps/web/package.json
"dependencies": { "@fj/design-system": "workspace:*" }
```

```ts
// apps/web/next.config.ts
transpilePackages: ["@fj/design-system" /* … */];
```

```css
/* apps/web/src/app/globals.css — אחרי @import "tailwindcss" */
@import "@fj/design-system/styles.css"; /* משתני --mk-* + סגנונות רכיבי mkds-* */
@import "@fj/design-system/tailwind-theme.css"; /* bg-mk-paper, text-mk-ink, font-mk-display, ease-mk-paper … */
```

```tsx
import { Button, Route, Pin, PhotoFrame, WaitingState, SkylineHaifa, useReducedMotion } from "@fj/design-system";

<WaitingState kind="restore" />                      // «מעבירים יד קלה על הסדקים והכתמים.» ואחרי 20 ש׳ השורה הארוכה
<PhotoFrame src={url} alt="…" aiAnimated />          // כל פנים שזזות = התווית
<Route d={main} />  <Route d={second} variant="secondOrigin" />
<Pin x={470} y={360} kind="destination" delayMs={1800} />
<SkylineHaifa size={240} tone="sepia" accent="wine" />
```

הקלאסים של המערכת מתחילים ב־`mkds-` כדי לא להתנגש עם `.mk-*` ו־`.btn` שכבר קיימים באפליקציה.

## חוקים שאסור לשבור (נבדקים ב־`pnpm test`)

1. **מפה במוצר = מסלול משפחתי אחד.** מוצא שני: אותו יין ואותו dash, ‎75% עובי, נמשך _אחרי_ הראשי ונגמר באותה טבעת. בדף הנחיתה בלבד: שלושה מסלולים, נמשכים פעם אחת, אף פעם לא בלולאה.
2. **יין רק למסלול** (ולסיכת המוצא/טבעת היעד). לא לכפתורים, לא לשגיאות.
3. **אין ספינרים.** המתנה = `WaitingState` / `CrawlLine`. בלי אחוזים, בלי «קסם».
4. **«הנפשה מלאכותית»** על כל תמונה עם פנים שזזות: `PhotoFrame aiAnimated` או `AiPill`.
5. **מכסה המזכרת:** `rotateX(-118deg)`, ‏1400ms ‏ease-paper. סיבוב בלבד, בלי fade.
6. **תנועה מופחתת:** כל רכיב מכבד `prefers-reduced-motion` וגם `html.reduce-motion`. המצב הסופי מוצג מיד.
7. **תקציב:** עד 3 ציורי dashoffset בו־זמנית; IntersectionObserver בלבד (בלי scroll listeners); כל SVG מתחת ל־20KB.
8. **טיפוגרפיה:** Frank Ruhl Libre לכותרות, Assistant לממשק (18px מינימום), Amatic SC לתוויות מפה ושנים. ברוסית `:lang(ru)` מחליף כותרת וגוף ל־PT Serif / Source Sans 3, ו־**Amatic נשאר**.
9. **CityMark:** ארכיטקטורה בלבד. עיר בלי סמל → `SkylineGeneric`, אף פעם לא עיר «דומה».
10. **איורים מקבלים צבע רק מטוקנים:** `tone` (ink | sepia | onInk), `accent` (wine | sepia), `metal` (gold | goldFoil), `surface` (paper | parchment | navyCloth | night).

## פקודות

```bash
pnpm --filter @fj/design-system dev        # פלייגראונד ותיעוד בעברית: http://127.0.0.1:5180
pnpm --filter @fj/design-system build      # gen → parity → typecheck → lib → docs-site/
pnpm --filter @fj/design-system test       # חוקי המותג
pnpm --filter @fj/design-system shots      # צילומי מסך של הפלייגראונד → screenshots/
BRAND_KIT=/path/to/brand pnpm --filter @fj/design-system sync:brand && pnpm --filter @fj/design-system gen
```

`lib/` ו־`docs-site/` הם פלט שנבנה מחדש ולא נשמרים ב־git. אל תערכו קבצים תחת `generated/` ידנית; ערכו את `tokens/tokens.json` או את ה־SVG בקיט, והריצו `sync:brand` ואז `gen`.

## לנועה: איפה כל איור נכנס

| מסך                 | איור / רכיב                                                                                                                                                                  | תנועה                                                      |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 1.1 נחיתה           | מפת hero + 3 מסלולים, `PinOrigin`/`PinDestination`, `CompassRose`, `RouteWaypoints` `StateUpload` `PhotoFrame` `StateKeepsakeBox` בצעדים, `AiPill` על הנגן, רצועת `Skyline*` | ציור פעם אחת 1800ms, סיכות 700ms + 90ms stagger, mk-reveal |
| 2.1 פרסונה          | `PersonaParent` `PersonaGrandparent` `PersonaSelf` `PersonaGift` ב־`Card interactive`                                                                                        | fade 320ms                                                 |
| 2.2 שפה             | `LanguageSwitch`                                                                                                                                                             | 180ms                                                      |
| 2.x טופס            | `StateEmpty`, `Pin`                                                                                                                                                          | —                                                          |
| 3.1/3.2 מפה         | `MapCanvas` `Route` (+`secondOrigin`) `Pin` `CityMark` `Compass` `Cartouche`; `WaitingState kind="route"`                                                                    | דיו 2400 → מסלול 1800 → שני 1800 → סיכות 700               |
| 4.1 העלאה           | `UploadDropzone`                                                                                                                                                             | CrawlLine                                                  |
| 4.2 שחזור           | `WaitingState kind="restore"`                                                                                                                                                | לולאת דיו; שורה ארוכה אחרי 20 ש׳                           |
| 4.3 שיוך            | `PlaceCard`, `PinWaypoint`, `CityMark`                                                                                                                                       | photo-enter 700ms                                          |
| 5.1 הזמנה           | `InviteLetter`                                                                                                                                                               | —                                                          |
| 5.3 זיכרון קולי     | `MicrophoneArchival`                                                                                                                                                         | —                                                          |
| 6.1/7.2/11.2        | `PhotoFrame aiAnimated` / `AiPill`                                                                                                                                           | —                                                          |
| 7.x סרט             | `FilmTitleCard`, `ChapterTransition`                                                                                                                                         | 2400 / 700                                                 |
| 8.1 מזכרת           | `KeepsakeReveal`                                                                                                                                                             | 1400ms סיבוב                                               |
| 10.1 תשלום          | `StateCheckoutParcel`                                                                                                                                                        | —                                                          |
| שגיאה / ריק / הצלחה | `ErrorState` `EmptyState` `SuccessState`                                                                                                                                     | —                                                          |

תמונות הדוגמה בפלייגראונד (נהלל 1937, האונייה נגבה בחיפה) הן מארכיון בנחלת הכלל (PD-Israel), לדמו בלבד.
