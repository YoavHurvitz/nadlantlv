import { forwardRef, type AnchorHTMLAttributes } from "react";
import { cx } from "../../lib/cx";

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  tone?: "ink" | "sepia";
  /** Opens in a new tab with rel=noopener and an accessible hint. */
  external?: boolean;
}

/** Text link: ink, thin underline, wine on hover (180ms). */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { tone = "ink", external, className, children, ...rest },
  ref,
) {
  return (
    <a
      ref={ref}
      className={cx("mkds-link", `mkds-link--${tone}`, className)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      {...rest}
    >
      {children}
      {external ? <span className="mkds-visually-hidden"> (נפתח בחלון חדש)</span> : null}
    </a>
  );
});
