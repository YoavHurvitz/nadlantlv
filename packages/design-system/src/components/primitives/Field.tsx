"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { cx } from "../../lib/cx";

interface FieldShellProps {
  label: ReactNode;
  hint?: ReactNode;
  /** A written error. Sepia text, never system red, never colour alone. */
  error?: ReactNode;
  required?: boolean;
  id: string;
  children: ReactNode;
}

function FieldShell({ label, hint, error, required, id, children }: FieldShellProps) {
  return (
    <div className={cx("mkds-field", error ? "is-error" : undefined)}>
      <label className="mkds-field__label" htmlFor={id}>
        {label}
        {required ? <span className="mkds-field__req"> (חובה)</span> : null}
      </label>
      {children}
      {hint && !error ? (
        <p className="mkds-field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="mkds-field__error" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
}

/** 18px minimum, ink rule, ink focus outline. Use dir="ltr" for email/phone; text stays dir="auto". */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, id, required, className, dir, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? `mk${auto.replace(/:/g, "")}`;
  return (
    <FieldShell label={label} hint={hint} error={error} required={required} id={fid}>
      <input
        ref={ref}
        id={fid}
        dir={dir ?? "auto"}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fid}-error` : hint ? `${fid}-hint` : undefined}
        className={cx("mkds-input", className)}
        {...rest}
      />
    </FieldShell>
  );
});

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { label, hint, error, id, required, className, rows = 4, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? `mk${auto.replace(/:/g, "")}`;
  return (
    <FieldShell label={label} hint={hint} error={error} required={required} id={fid}>
      <textarea
        ref={ref}
        id={fid}
        rows={rows}
        dir="auto"
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${fid}-error` : hint ? `${fid}-hint` : undefined}
        className={cx("mkds-input", "mkds-textarea", className)}
        {...rest}
      />
    </FieldShell>
  );
});
