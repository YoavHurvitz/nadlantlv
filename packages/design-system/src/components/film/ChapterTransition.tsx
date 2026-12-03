"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { duration, ease } from "../../tokens";
import { useReducedMotion } from "../../motion";

export interface Chapter {
  id: string;
  /** The frame: a PhotoFrame, a still, a clip. */
  media: ReactNode;
  /** Caption next to the frame, never on it: place + year. */
  caption: ReactNode;
}

export interface ChapterTransitionProps {
  chapter: Chapter;
  /** Mini-map beside the frame; pass a MapCanvas whose Route draws to the next stop. */
  miniMap?: ReactNode;
  className?: string;
}

/** Chapter change: ~700ms crossfade of frame and caption, while the mini-map line draws to the next stop. No wipe, no flash. */
export function ChapterTransition({ chapter, miniMap, className }: ChapterTransitionProps) {
  const reduce = useReducedMotion();
  const [layers, setLayers] = useState<Chapter[]>([chapter]);
  const [fresh, setFresh] = useState(false);
  const last = useRef(chapter.id);
  useEffect(() => {
    if (chapter.id === last.current) {
      setLayers((l) => (l.length === 1 ? [chapter] : l));
      return;
    }
    last.current = chapter.id;
    if (reduce) {
      setLayers([chapter]);
      return;
    }
    setLayers((l) => [l[l.length - 1], chapter]);
    setFresh(false);
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setFresh(true)));
    const t = window.setTimeout(() => setLayers([chapter]), duration.medium + 40);
    return () => {
      cancelAnimationFrame(r);
      clearTimeout(t);
    };
  }, [chapter, reduce]);
  const fade = `opacity ${duration.medium}ms ${ease.ink}`;
  return (
    <div className={cx("mkds-chapter", className)}>
      <div className="mkds-chapter__stage" aria-live="polite">
        {layers.map((c, i) => {
          const incoming = layers.length === 2 && i === 1;
          const outgoing = layers.length === 2 && i === 0;
          const opacity = outgoing ? (fresh ? 0 : 1) : incoming ? (fresh ? 1 : 0) : 1;
          return (
            <div
              key={c.id}
              className="mkds-chapter__layer"
              aria-hidden={outgoing || undefined}
              style={{ opacity, transition: reduce ? "none" : fade }}
            >
              <div className="mkds-chapter__media">{c.media}</div>
              <p className="mkds-chapter__caption">{c.caption}</p>
            </div>
          );
        })}
      </div>
      {miniMap ? <div className="mkds-chapter__map">{miniMap}</div> : null}
    </div>
  );
}
