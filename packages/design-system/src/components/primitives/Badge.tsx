import type { HTMLAttributes } from "react";
import { cx } from "../../lib/cx";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: "ink" | "wine" | "gold" | "sepia";
  /** chip = Amatic SC filter chip (cities, years). label = small Assistant label. */
  kind?: "label" | "chip";
  selected?: boolean;
}

export function Badge({ tone = "ink", kind = "label", selected, className, ...rest }: BadgeProps) {
  return (
    <span
      className={cx(
        "mkds-badge",
        `mkds-badge--${tone}`,
        `mkds-badge--${kind}`,
        selected && "is-selected",
        className,
      )}
      {...rest}
    />
  );
}

export interface AiPillProps extends HTMLAttributes<HTMLSpanElement> {
  /** Defaults to the locked Hebrew label. Pass a reviewed translation for ru/en. */
  label?: string;
  /** "overlay" sits in the frame corner (on photos/video); "inline" sits in text. */
  placement?: "overlay" | "inline";
  surface?: "night" | "paper";
}

/** «הנפשה מלאכותית». REQUIRED on every animated face: clip, film frame, ad, thumbnail. */
export function AiPill({
  label = "הנפשה מלאכותית",
  placement = "overlay",
  surface = "night",
  className,
  ...rest
}: AiPillProps) {
  return (
    <span
      className={cx(
        "mkds-ai-pill",
        `mkds-ai-pill--${placement}`,
        `mkds-ai-pill--${surface}`,
        className,
      )}
      data-ai-pill=""
      {...rest}
    >
      <span className="mkds-ai-pill__dot" aria-hidden="true" />
      {label}
    </span>
  );
}
