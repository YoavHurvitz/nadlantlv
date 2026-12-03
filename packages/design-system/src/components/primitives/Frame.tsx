import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../lib/cx";

export interface FrameProps extends HTMLAttributes<HTMLDivElement> {
  /** paper: ink outer + gold inner rule. night: the film player. parchment: a muted well. */
  surface?: "paper" | "night" | "parchment";
  /** double = ink border + gold inset rule (default). single = ink only. */
  rule?: "double" | "single";
  padding?: "none" | "sm" | "md" | "lg";
  as?: "div" | "section" | "article" | "figure";
  children?: ReactNode;
}

/** The archival frame: nearly sharp corners (2px), a quiet panel shadow. */
export function Frame({
  surface = "paper",
  rule = "double",
  padding = "md",
  as: Tag = "div",
  className,
  ...rest
}: FrameProps) {
  return (
    <Tag
      className={cx(
        "mkds-frame",
        `mkds-frame--${surface}`,
        `mkds-frame--${rule}`,
        `mkds-pad--${padding}`,
        className,
      )}
      {...rest}
    />
  );
}

export interface CardProps extends Omit<FrameProps, "title"> {
  title?: ReactNode;
  kicker?: ReactNode;
  media?: ReactNode;
  footer?: ReactNode;
  /** Selected state for pickers (persona, package). */
  selected?: boolean;
  interactive?: boolean;
}

export function Card({
  title,
  kicker,
  media,
  footer,
  selected,
  interactive,
  children,
  className,
  ...rest
}: CardProps) {
  return (
    <Frame
      as="article"
      className={cx(
        "mkds-card",
        selected && "is-selected",
        interactive && "is-interactive",
        className,
      )}
      {...rest}
    >
      {media ? <div className="mkds-card__media">{media}</div> : null}
      {kicker ? <p className="mkds-card__kicker">{kicker}</p> : null}
      {title ? <h3 className="mkds-card__title">{title}</h3> : null}
      {children ? <div className="mkds-card__body">{children}</div> : null}
      {footer ? <div className="mkds-card__footer">{footer}</div> : null}
    </Frame>
  );
}
