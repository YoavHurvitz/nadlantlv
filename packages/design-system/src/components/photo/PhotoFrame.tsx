"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { useReducedMotion } from "../../motion";
import { AiPill } from "../primitives/Badge";

export interface PhotoFrameProps {
  src: string;
  /** Describe the photo itself (who/where/when if known). */
  alt: string;
  /** frame = double frame (ink outside, gold inside). corners = album corner mounts. */
  mount?: "frame" | "corners";
  size?: "sm" | "md" | "lg";
  /** enter = the real photo arrives into the frame (700ms ease-ink, from a small tilt). static = already there. */
  settle?: "enter" | "static";
  play?: boolean;
  /** Gentle sepia on the print, 0–1 (spec ~0.5 after entry). */
  sepia?: number;
  /** The image/video is AI-animated: the «הנפשה מלאכותית» pill is shown and cannot be hidden. */
  aiAnimated?: boolean;
  aiLabel?: string;
  /** Replace the <img> with media (e.g. a <video>), still inside the well. */
  media?: ReactNode;
  caption?: ReactNode;
  className?: string;
}

/** The photograph is the hero. The frame only holds it: nothing is drawn over a face. */
export function PhotoFrame({
  src,
  alt,
  mount = "frame",
  size = "md",
  settle = "enter",
  play = true,
  sepia = 0.5,
  aiAnimated,
  aiLabel,
  media,
  caption,
  className,
}: PhotoFrameProps) {
  const reduce = useReducedMotion();
  const animate = settle === "enter" && !reduce;
  const [inFrame, setInFrame] = useState(!animate);
  useEffect(() => {
    if (!animate) {
      setInFrame(true);
      return;
    }
    if (!play) return;
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setInFrame(true)));
    return () => cancelAnimationFrame(r);
  }, [animate, play]);
  return (
    <figure
      className={cx(
        "mkds-photo",
        `mkds-photo--${mount}`,
        `mkds-photo--${size}`,
        animate && "is-animated",
        inFrame && "is-in",
        className,
      )}
    >
      <div className="mkds-photo__well">
        <div
          className="mkds-photo__print"
          style={{ filter: sepia ? `sepia(${sepia})` : undefined }}
        >
          {media ?? <img src={src} alt={alt} loading="lazy" decoding="async" />}
        </div>
        {mount === "corners" ? (
          <>
            <span className="mkds-photo__corner is-ts" aria-hidden="true" />
            <span className="mkds-photo__corner is-te" aria-hidden="true" />
            <span className="mkds-photo__corner is-bs" aria-hidden="true" />
            <span className="mkds-photo__corner is-be" aria-hidden="true" />
          </>
        ) : null}
        {aiAnimated ? <AiPill label={aiLabel} /> : null}
      </div>
      {caption ? <figcaption className="mkds-photo__caption">{caption}</figcaption> : null}
    </figure>
  );
}
