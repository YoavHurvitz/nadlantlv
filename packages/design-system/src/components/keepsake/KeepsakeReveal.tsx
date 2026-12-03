"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { StateKeepsakePackage } from "../../illustrations";
import { usePlayOnce, type PlayTrigger } from "../../motion";

export interface KeepsakeRevealProps {
  /** mount / view (scrolls in, once) / manual (set `open`). */
  trigger?: PlayTrigger;
  open?: boolean;
  size?: number;
  /** What lies under the lid, shown under the package once it is open (e.g. the cover preview). */
  children?: ReactNode;
  label?: string;
  replayKey?: number;
  className?: string;
}

/**
 * FINAL: the lid rotates back (rotateX(-118deg), origin 50% 43%) in 1400ms ease-paper. Rotation ONLY:
 * no fade, no opacity on the lid, no page-turn, no light following the finger, no confetti.
 * The lid stays visible and open. Reduced motion: shown open, no transition.
 */
export function KeepsakeReveal({
  trigger = "view",
  open = false,
  size = 240,
  children,
  label = "חבילת המזכרת נפתחת",
  replayKey = 0,
  className,
}: KeepsakeRevealProps) {
  const { ref, playing, reduce } = usePlayOnce<HTMLDivElement>(trigger, {
    manual: open,
    replayKey,
  });
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    setSettled(false);
    if (!playing) return;
    const t = window.setTimeout(() => setSettled(true), reduce ? 0 : 1400);
    return () => clearTimeout(t);
  }, [playing, reduce]);
  return (
    <div
      ref={ref}
      className={cx("mkds-keepsake", playing && "is-open", reduce && "is-reduced", className)}
      role="img"
      aria-label={label}
    >
      <div className="mkds-keepsake__scene" style={{ width: size }}>
        <StateKeepsakePackage size={size} />
      </div>
      {children ? (
        <div className={cx("mkds-keepsake__inside", settled && "is-shown")}>{children}</div>
      ) : null}
    </div>
  );
}
