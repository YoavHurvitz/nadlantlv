import { cx } from "../../lib/cx";

export interface StepperStep {
  id: string;
  label: string;
}

export interface StepperProps {
  steps: StepperStep[];
  /** Index of the current step. */
  current: number;
  label?: string;
  /** "route": the progress is a dotted wine route from a filled origin to a ring (default). "compact": text only. */
  variant?: "route" | "compact";
  className?: string;
}

/** Creation-flow progress. Done = filled wine dot, current = open stop, ahead = hairline ring, last = the arrival ring. */
export function Stepper({
  steps,
  current,
  label = "שלבי היצירה",
  variant = "route",
  className,
}: StepperProps) {
  const pct =
    steps.length > 1 ? (Math.min(current, steps.length - 1) / (steps.length - 1)) * 100 : 100;
  return (
    <nav aria-label={label} className={cx("mkds-stepper", `mkds-stepper--${variant}`, className)}>
      {variant === "route" ? (
        <div className="mkds-stepper__track" aria-hidden="true">
          <span className="mkds-stepper__fill" style={{ inlineSize: `${pct}%` }} />
        </div>
      ) : null}
      <ol className="mkds-stepper__list">
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "ahead";
          return (
            <li
              key={s.id}
              className={cx(
                "mkds-stepper__step",
                `is-${state}`,
                i === steps.length - 1 && "is-last",
              )}
              aria-current={state === "current" ? "step" : undefined}
            >
              <span className="mkds-stepper__mark" aria-hidden="true" />
              <span className="mkds-stepper__label">{s.label}</span>
              <span className="mkds-visually-hidden">
                {state === "done" ? " (הושלם)" : state === "current" ? " (כאן עכשיו)" : ""}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="mkds-stepper__count">
        שלב {Math.min(current + 1, steps.length)} מתוך {steps.length}
      </p>
    </nav>
  );
}
