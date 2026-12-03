"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { duration } from "../../tokens";
import { useReducedMotion } from "../../motion";

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  /** Closing label (Hebrew default). */
  closeLabel?: string;
}

function useOverlay(open: boolean, onClose: () => void, exitMs: number) {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    if (open) {
      opener.current = document.activeElement;
      setMounted(true);
      const r = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(r);
    }
    setShown(false);
    const t = window.setTimeout(() => setMounted(false), reduce ? 0 : exitMs);
    (opener.current as HTMLElement | null)?.focus?.();
    return () => clearTimeout(t);
  }, [open, reduce, exitMs]);
  useEffect(() => {
    if (!mounted) return;
    const el = panel.current;
    el?.querySelector<HTMLElement>("[data-autofocus], button, a, input, textarea, select")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && el) {
        const f = Array.from(
          el.querySelectorAll<HTMLElement>(
            "button, a[href], input, textarea, select, [tabindex]:not([tabindex='-1'])",
          ),
        );
        if (!f.length) return;
        const first = f[0],
          last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mounted, onClose]);
  return { mounted, shown, panel };
}

/** Centered dialog. Fades in 320ms (short), exits on ease-exit. */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  closeLabel = "סגירה",
}: OverlayProps) {
  const { mounted, shown, panel } = useOverlay(open, onClose, duration.short);
  const id = useId().replace(/:/g, "");
  if (!mounted) return null;
  return (
    <div
      className={cx("mkds-overlay", "mkds-overlay--modal", shown && "is-open")}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        className="mkds-modal mkds-frame mkds-frame--paper mkds-frame--double"
      >
        <header className="mkds-modal__head">
          <h2 id={`${id}-t`} className="mkds-modal__title">
            {title}
          </h2>
          <button type="button" className="mkds-close" onClick={onClose} aria-label={closeLabel}>
            <span aria-hidden="true">{closeLabel}</span>
          </button>
        </header>
        <div className="mkds-modal__body">{children}</div>
        {footer ? <footer className="mkds-modal__foot">{footer}</footer> : null}
      </div>
    </div>
  );
}

/** Bottom sheet (package choice, 1.2). Rises in 700ms ease-paper; reduced motion just appears. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  closeLabel = "סגירה",
}: OverlayProps) {
  const { mounted, shown, panel } = useOverlay(open, onClose, duration.short);
  const id = useId().replace(/:/g, "");
  if (!mounted) return null;
  return (
    <div
      className={cx("mkds-overlay", "mkds-overlay--sheet", shown && "is-open")}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        className="mkds-sheet"
      >
        <span className="mkds-sheet__grip" aria-hidden="true" />
        <header className="mkds-modal__head">
          <h2 id={`${id}-t`} className="mkds-modal__title">
            {title}
          </h2>
          <button type="button" className="mkds-close" onClick={onClose} aria-label={closeLabel}>
            <span aria-hidden="true">{closeLabel}</span>
          </button>
        </header>
        <div className="mkds-modal__body">{children}</div>
        {footer ? <footer className="mkds-modal__foot">{footer}</footer> : null}
      </div>
    </div>
  );
}
