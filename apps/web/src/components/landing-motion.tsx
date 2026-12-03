"use client";

/* Landing motion (ILLUSTRATION_AND_MOTION.md §6), built on @fj/design-system.
   Marketing only: the hero shows three sample routes; each draws ONCE on load (1800ms ease-paper) and the
   pins settle after it. Nothing loops. At most three dashoffset draws run at the same time, so the
   ornament and the journey strip wait for the hero to finish. IntersectionObserver only, no scroll listeners.
   Reduced motion: everything is shown in its end state. */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import {
  CompassRose,
  Pin,
  Route,
  SkylineCasablanca,
  SkylineHaifa,
  duration,
  useInView,
  usePlayOnce,
  useReducedMotion,
} from "@fj/design-system";

/** When the hero's draw + pin settle ends (ms on the performance clock). Later draws wait for it. */
let heroDoneAt = 0;
const HERO_TOTAL = duration.route + duration.stagger * 4 + duration.medium;
const waitForHero = () =>
  typeof performance === "undefined" ? 0 : Math.max(0, heroDoneAt - performance.now());

const HERO_ROUTES = [
  { id: "casablanca", d: "M48 464 C 210 548, 520 540, 717 480", x: 48, y: 464 },
  { id: "marseille", d: "M253 269 C 400 300, 580 390, 717 480", x: 253, y: 269 },
  { id: "warsaw", d: "M499 61 C 570 170, 660 300, 717 480", x: 499, y: 61 },
] as const;
const HAIFA = { x: 717, y: 480 };

export function HeroMap() {
  const { ref, playing } = usePlayOnce<HTMLDivElement>("mount");
  useEffect(() => {
    // Runs before the ornament's and strip's mount effects (they come later in the tree).
    heroDoneAt = performance.now() + HERO_TOTAL + 50;
  }, []);
  return (
    <div ref={ref} className="hero-art">
      <img
        src="/landing/hero-map-base.png"
        alt="מפה חרוטה של הים התיכון ואירופה. שלושה מסלולי דוגמה מנוקדים ביין, מקזבלנקה, ממרסיי ומוורשה, נמשכים אל טבעת אחת בחיפה. אלה דוגמאות, לא מסע של משפחה אמיתית."
        width={838}
        height={908}
        fetchPriority="high"
      />
      <svg className="hero-route" viewBox="0 0 838 908" aria-hidden="true" focusable="false">
        {HERO_ROUTES.map((r) => (
          <Route key={r.id} d={r.d} width={3} play={playing} />
        ))}
        {HERO_ROUTES.map((r, i) => (
          <Pin
            key={r.id}
            x={r.x}
            y={r.y}
            kind="origin"
            scale={0.78}
            play={playing}
            delayMs={duration.route + duration.stagger * i}
          />
        ))}
        <Pin
          x={HAIFA.x}
          y={HAIFA.y}
          kind="destination"
          scale={0.85}
          play={playing}
          delayMs={duration.route + duration.stagger * 4}
        />
      </svg>
      <CompassRose className="hero-compass" size="auto" />
    </div>
  );
}

/** Plays once when it scrolls in, but never while the hero is still drawing (≤3 draws at a time). */
function useAfterHeroInView<T extends Element>() {
  const ref = useRef<T | null>(null);
  const inView = useInView(ref);
  const [heroDone, setHeroDone] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setHeroDone(true), waitForHero());
    return () => window.clearTimeout(timer);
  }, []);
  const { playing } = usePlayOnce<T>("manual", { manual: inView && heroDone });
  return { ref, playing };
}

export function Ornament() {
  const { ref, playing } = useAfterHeroInView<HTMLDivElement>();
  return (
    <div ref={ref} className="ornament" aria-hidden="true">
      <svg viewBox="0 0 120 28" fill="none">
        <Route
          d="M108 14 C 84 24, 36 24, 12 14"
          width={2}
          play={playing}
          durationMs={duration.reveal}
        />
        <circle cx="108" cy="14" r="5" fill="var(--mk-wine)" />
        <circle cx="12" cy="14" r="6" stroke="var(--mk-wine)" strokeWidth="2" />
        <circle cx="12" cy="14" r="2.2" fill="var(--mk-wine)" />
      </svg>
    </div>
  );
}

/** Example: ONE family route, Casablanca → Haifa, ending on Haifa's own ring. Drawn once on view. */
export function JourneyStrip() {
  const { ref, playing } = useAfterHeroInView<HTMLElement>();
  return (
    <figure
      ref={ref}
      className="journey-strip"
      aria-label="קו רקיע של קזבלנקה, מסלול מנוקד אחד, וקו רקיע של חיפה"
    >
      <SkylineCasablanca className="journey-strip__city is-origin" size="42.3%" />
      <SkylineHaifa className="journey-strip__city is-dest" size="42.3%" />
      <svg viewBox="0 0 520 150" overflow="visible" aria-hidden="true" focusable="false">
        <Route d="M326 118 C 290 -6, 90 -6, 37 96" width={2.2} play={playing} />
        <Pin x={326} y={118} kind="origin" scale={0.55} settle="static" />
      </svg>
    </figure>
  );
}

/** .mk-reveal: a short rise once, when the block scrolls in. */
export function LandingReveals() {
  const reduce = useReducedMotion();
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".landing .mk-reveal"));
    if (reduce || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { threshold: 0.15 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [reduce]);
  return null;
}
