"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { copy } from "../../tokens";
import { StateEmpty, StateError, StateProcessing, StateSuccess } from "../../illustrations";

interface StateShellProps {
  mark: ReactNode;
  title?: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
  role?: "status" | "alert";
}

function StateShell({ mark, title, body, action, className, role }: StateShellProps) {
  return (
    <div
      className={cx("mkds-state", className)}
      role={role}
      aria-live={role ? "polite" : undefined}
    >
      <div className="mkds-state__mark">{mark}</div>
      {title ? <p className="mkds-state__title">{title}</p> : null}
      {body ? <p className="mkds-state__body">{body}</p> : null}
      {action ? <div className="mkds-state__action">{action}</div> : null}
    </div>
  );
}

export interface EmptyStateProps {
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** The frame is already there, the route is pale: waiting for the first place or photo. */
export function EmptyState(props: EmptyStateProps) {
  return <StateShell mark={<StateEmpty size={200} />} {...props} />;
}

export interface ErrorStateProps {
  title: ReactNode;
  body?: ReactNode;
  /** Usually a «ניסיון חוזר» button. The original always stays available. */
  action?: ReactNode;
  className?: string;
}

/** A broken route in sepia with a pause mark. Gentle; never system red. */
export function ErrorState(props: ErrorStateProps) {
  return (
    <StateShell
      mark={<StateError size={200} />}
      role="alert"
      className={cx("mkds-state--error", props.className)}
      {...props}
    />
  );
}

export interface SuccessStateProps {
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** The route closes on its ring. No confetti. */
export function SuccessState(props: SuccessStateProps) {
  return <StateShell mark={<StateSuccess size={200} />} {...props} />;
}

export type WaitingKind = "route" | "animate" | "restore" | "custom";

export interface WaitingStateProps {
  /** Presets use the locked copy: route «מציירים את הדרך», animate «מנפישים את התמונות»,
   *  restore (4.2) «מעבירים יד קלה על הסדקים והכתמים.» */
  kind?: WaitingKind;
  /** Message slot (overrides the preset). One quiet sentence: no %, no «קסם», no exclamation mark. */
  message?: ReactNode;
  /** Shown ONCE after longAfterMs (restore preset: «התמונה מקבלת את הזמן שהיא צריכה.» after 20s). */
  longMessage?: ReactNode;
  longAfterMs?: number;
  /** Optional secondary slot under the line (e.g. "we'll message you on WhatsApp"). */
  detail?: ReactNode;
  size?: number;
  className?: string;
}

/** No spinners. Waiting = the dots crawl along the route loop (~8s/turn, linear), one CSS animation. */
export function WaitingState({
  kind = "route",
  message,
  longMessage,
  longAfterMs = 20000,
  detail,
  size = 200,
  className,
}: WaitingStateProps) {
  const presets: Record<Exclude<WaitingKind, "custom">, { line: string; long?: string }> = {
    route: { line: copy.waiting.route },
    animate: { line: copy.waiting.animate },
    restore: { line: copy.waiting.restore_4_2.line, long: copy.waiting.restore_4_2.longWait },
  };
  const preset = kind === "custom" ? undefined : presets[kind];
  const long = longMessage ?? preset?.long;
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!long) return;
    const t = window.setTimeout(() => setLate(true), longAfterMs);
    return () => clearTimeout(t);
  }, [long, longAfterMs]);
  const line = late && long ? long : (message ?? preset?.line);
  return (
    <div
      className={cx("mkds-state", "mkds-waiting", className)}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="mkds-state__mark">
        <StateProcessing size={size} />
      </div>
      <p className="mkds-state__title mkds-waiting__line">{line}</p>
      {detail ? <p className="mkds-state__body">{detail}</p> : null}
    </div>
  );
}

/** A short dotted line whose dots crawl: inline progress (buttons, uploads). Never a spinner. */
export function CrawlLine({ className, width = 120 }: { className?: string; width?: number }) {
  return (
    <svg
      className={cx("mkds-crawl", className)}
      viewBox="0 0 160 10"
      width={width}
      height={(width / 160) * 10}
      aria-hidden="true"
      focusable="false"
    >
      <path
        className="mk-process-route"
        d="M4 5 H156"
        pathLength="100"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
