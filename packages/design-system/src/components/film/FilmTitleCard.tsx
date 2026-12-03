"use client";

import { useEffect, useState } from "react";
import { cx } from "../../lib/cx";
import { duration, ease } from "../../tokens";
import { useReducedMotion } from "../../motion";

export interface FilmTitleCardProps {
  /** «המסע של משפחת כהן» — Frank Ruhl on night. */
  title: string;
  /** Place line: the only gold on the card. */
  place?: string;
  years?: string;
  /** Dedication, e.g. «הוכן באהבה על ידי מאיה». */
  dedication?: string;
  /** The first still the card dissolves into. */
  stillSrc?: string;
  stillAlt?: string;
  play?: boolean;
  /** Called when the intro has finished (2400ms). */
  onDone?: () => void;
  className?: string;
}

/** Film intro: title on --mk-night, hold, then dissolve to the first frame. 2400ms total. No wipe, no flash. */
export function FilmTitleCard({
  title,
  place,
  years,
  dedication,
  stillSrc,
  stillAlt = "",
  play = true,
  onDone,
  className,
}: FilmTitleCardProps) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"pre" | "title" | "still">(
    reduce ? (stillSrc ? "still" : "title") : "pre",
  );
  useEffect(() => {
    if (reduce) {
      setPhase(stillSrc ? "still" : "title");
      onDone?.();
      return;
    }
    if (!play) return;
    setPhase("pre");
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setPhase("title")));
    const t1 = stillSrc ? window.setTimeout(() => setPhase("still"), duration.long) : 0;
    const t2 = window.setTimeout(() => onDone?.(), duration.reveal);
    return () => {
      cancelAnimationFrame(r);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [play, reduce, stillSrc, onDone]);
  const fade = reduce ? "none" : `opacity ${duration.long - 400}ms ${ease.paper}`;
  return (
    <section className={cx("mkds-titlecard", className)} aria-label={title}>
      <div
        className="mkds-titlecard__card"
        style={{ opacity: phase === "title" ? 1 : 0, transition: fade }}
      >
        <h2 className="mkds-titlecard__title">{title}</h2>
        {place || years ? (
          <p className="mkds-titlecard__place">
            {place}
            {place && years ? " · " : ""}
            {years ? <bdi>{years}</bdi> : null}
          </p>
        ) : null}
        {dedication ? <p className="mkds-titlecard__dedication">{dedication}</p> : null}
      </div>
      {stillSrc ? (
        <img
          className="mkds-titlecard__still"
          src={stillSrc}
          alt={stillAlt}
          style={{
            opacity: phase === "still" ? 1 : 0,
            transition: reduce
              ? "none"
              : `opacity ${duration.reveal - duration.long}ms ${ease.ink}`,
          }}
        />
      ) : null}
    </section>
  );
}
