"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { usePlayOnce, type PlayTrigger } from "../../motion";

export interface KeepsakeRevealProps {
  /** mount / view (scrolls in, once) / manual (set `open`). */
  trigger?: PlayTrigger;
  open?: boolean;
  /** Scene width in px. The cloth box scales with it. */
  size?: number;
  /** What lies under the lid, shown once the lid has finished opening. */
  children?: ReactNode;
  label?: string;
  replayKey?: number;
  className?: string;
  /** Fires once the lid has finished its 1400ms rotation (immediately when motion is reduced). */
  onSettled?: () => void;
}

/**
 * The lid is a real CSS 3D box (divs, preserve-3d). Chrome flattens 3D on SVG children, so rotating
 * an SVG group never read as the lid opening. Rotation only, 1400ms ease-paper, no fade.
 * Reduced motion: shown open, no transition.
 */
export function KeepsakeReveal({
  trigger = "view",
  open = false,
  size = 240,
  children,
  label = "חבילת המזכרת נפתחת",
  replayKey = 0,
  className,
  onSettled,
}: KeepsakeRevealProps) {
  const { ref, playing, reduce } = usePlayOnce<HTMLDivElement>(trigger, {
    manual: open,
    replayKey,
  });
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    setSettled(false);
    if (!playing) return;
    const t = window.setTimeout(
      () => {
        setSettled(true);
        onSettledRef.current?.();
      },
      reduce ? 0 : 1400,
    );
    return () => clearTimeout(t);
  }, [playing, reduce, replayKey]);
  const style = { "--box": `${size}px` } as CSSProperties;
  return (
    <div
      ref={ref}
      className={cx("mkds-keepsake", playing && "is-open", reduce && "is-reduced", className)}
      style={style}
      role="img"
      aria-label={label}
    >
      <div className="mkds-keepsake__scene" aria-hidden="true">
        <div className="mkds-keepsake__cube">
          <div className="mkds-face mkds-face--back" />
          <div className="mkds-face mkds-face--left" />
          <div className="mkds-face mkds-face--bottom" />
          <div className="mkds-face mkds-face--content">
            <span className="mkds-face__ring" />
          </div>
          <div className="mkds-face mkds-face--right" />
          <div className="mkds-face mkds-face--front">
            <span className="mkds-face__twine" />
          </div>
          <div className="mkds-keepsake__hinge mk-box-lid">
            <div className="mkds-face mkds-face--lid">
              <span className="mkds-face__twine mkds-face__twine--h" />
              <span className="mkds-face__twine mkds-face__twine--v" />
              <span className="mkds-face__seal" />
            </div>
            <div className="mkds-face mkds-face--lid-in" />
          </div>
        </div>
      </div>
      {children ? (
        <div className={cx("mkds-keepsake__inside", settled && "is-shown")}>{children}</div>
      ) : null}
    </div>
  );
}
