"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { duration } from "../../tokens";

export interface ToastProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** success closes the route ring; error is sepia with a pause mark — never a red X or a green tick. */
  tone?: "neutral" | "success" | "error";
  /** Auto-dismiss after ms (0 = stay). Errors stay by default. */
  autoHideMs?: number;
  action?: ReactNode;
  closeLabel?: string;
}

/** Quiet status message at the bottom, polite live region, 320ms fade. */
export function Toast({
  open,
  onClose,
  children,
  tone = "neutral",
  autoHideMs,
  action,
  closeLabel = "סגירה",
}: ToastProps) {
  const hide = autoHideMs ?? (tone === "error" ? 0 : 5000);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!open) {
      setShown(false);
      return;
    }
    const r = requestAnimationFrame(() => setShown(true));
    const t = hide ? window.setTimeout(onClose, hide) : 0;
    return () => {
      cancelAnimationFrame(r);
      if (t) clearTimeout(t);
    };
  }, [open, hide, onClose]);
  return (
    <div
      className="mkds-toast-region"
      role="status"
      aria-live={tone === "error" ? "assertive" : "polite"}
    >
      {open ? (
        <div
          className={cx("mkds-toast", `mkds-toast--${tone}`, shown && "is-open")}
          style={{ transitionDuration: `${duration.short}ms` }}
        >
          <span className="mkds-toast__mark" aria-hidden="true" />
          <div className="mkds-toast__body">{children}</div>
          {action}
          <button type="button" className="mkds-close" onClick={onClose} aria-label={closeLabel}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
