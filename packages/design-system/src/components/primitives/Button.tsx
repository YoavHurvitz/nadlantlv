import {
  forwardRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { cx } from "../../lib/cx";
import { CrawlLine } from "./WaitingState";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Busy: the label stays, a short ink crawl replaces any spinner, and the button is disabled. */
  busy?: boolean;
  block?: boolean;
  icon?: ReactNode;
}

/** Ink button with a gold inner rule. Hover/focus change colour in 180ms only: no lift, no shadow, no scale. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    busy = false,
    block = false,
    icon,
    className,
    children,
    disabled,
    type = "button",
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(
        "mkds-btn",
        `mkds-btn--${variant}`,
        `mkds-btn--${size}`,
        block && "mkds-btn--block",
        busy && "is-busy",
        className,
      )}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...rest}
    >
      {icon ? (
        <span className="mkds-btn__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="mkds-btn__label">{children}</span>
      {busy ? <CrawlLine className="mkds-btn__crawl" /> : null}
    </button>
  );
});

export interface LinkButtonProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
}

/** Same look as Button for navigation (an <a>). */
export const LinkButton = forwardRef<HTMLAnchorElement, LinkButtonProps>(function LinkButton(
  { variant = "primary", size = "md", block, className, ...rest },
  ref,
) {
  return (
    <a
      ref={ref}
      className={cx(
        "mkds-btn",
        `mkds-btn--${variant}`,
        `mkds-btn--${size}`,
        block && "mkds-btn--block",
        className,
      )}
      {...rest}
    />
  );
});
