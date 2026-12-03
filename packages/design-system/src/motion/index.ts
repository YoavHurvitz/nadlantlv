"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { duration, ease, type DurationToken, type EaseToken } from "../tokens";
import { useReducedMotion } from "./useReducedMotion";

export { useReducedMotion };

/** `transition` value from tokens, e.g. transition("transform", "medium", "ink"). */
export function transition(
  property: string,
  d: DurationToken = "medium",
  e: EaseToken = "ink",
  delayMs = 0,
): string {
  return `${property} ${duration[d]}ms ${ease[e]}${delayMs ? ` ${delayMs}ms` : ""}`;
}

/** Sibling delay: index × --mk-stagger (90ms). */
export const stagger = (index: number): number => index * duration.stagger;

/** True once the element has entered the viewport. IntersectionObserver only, no scroll listeners. */
export function useInView<T extends Element>(
  ref: RefObject<T | null>,
  { threshold = 0.2, enabled = true } = {},
): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!enabled || seen || !el) return;
    if (!("IntersectionObserver" in window)) {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold, enabled, seen]);
  return seen;
}

export type PlayTrigger = "mount" | "view" | "manual";

/**
 * One-shot play state. Returns `playing` = false on the first paint, then true once — on mount (next frame),
 * when scrolled into view, or when `manual` becomes true. It never flips back on its own: no loops.
 * Bump `replayKey` to replay deliberately (docs / a «שוב» button).
 */
export function usePlayOnce<T extends Element>(
  trigger: PlayTrigger = "mount",
  { manual = false, replayKey = 0, delayMs = 0 } = {},
) {
  const ref = useRef<T | null>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { enabled: trigger === "view" });
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    setPlaying(false);
  }, [replayKey]);
  const ready =
    trigger === "mount" || (trigger === "view" && inView) || (trigger === "manual" && manual);
  useEffect(() => {
    if (!ready || playing) return;
    if (reduce) {
      setPlaying(true);
      return;
    }
    let raf2 = 0;
    const timer = window.setTimeout(() => {
      raf2 = requestAnimationFrame(() => requestAnimationFrame(() => setPlaying(true)));
    }, delayMs);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf2);
    };
  }, [ready, playing, reduce, delayMs, replayKey]);
  return { ref, playing, reduce };
}
