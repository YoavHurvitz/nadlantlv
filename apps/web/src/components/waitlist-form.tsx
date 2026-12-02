"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { submitWaitlist } from "@/lib/waitlist-action";

type WaitlistError = "missing_config" | "invalid_email" | "request_failed";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const invalidEmail = "נראה שהאימייל לא תקין. בדקו ושלחו שוב.";
const missingConfig = "רשימת ההמתנה עדיין לא מחוברת לשרת.";
const requestFailed = "לא הצלחנו לשמור את הכתובת. נסו שוב.";
const saved = "תודה. שמרנו את הכתובת. כשהמפות ייפתחו, נכתוב אליכם.";

function statusText(error: WaitlistError): string {
  if (error === "invalid_email") return invalidEmail;
  if (error === "missing_config") return missingConfig;
  return requestFailed;
}

export function WaitlistForm({ connected }: { connected: boolean }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [clientError, setClientError] = useState(false);
  const [state, formAction, pending] = useActionState(submitWaitlist, null);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  useEffect(() => {
    if (clientError || (state?.ok === false && state.error === "invalid_email")) {
      const field = formRef.current?.elements.namedItem("email");
      if (field instanceof HTMLInputElement) field.focus();
    }
  }, [clientError, state]);

  const showInvalid = clientError || (state?.ok === false && state.error === "invalid_email");
  const serverError = state?.ok === false && state.error !== "invalid_email" ? state.error : null;

  return (
    <form
      ref={formRef}
      className="form"
      id="wait-form"
      noValidate
      action={formAction}
      onSubmit={(event) => {
        const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
        if (!EMAIL.test(email)) {
          event.preventDefault();
          setClientError(true);
          return;
        }
        setClientError(false);
      }}
    >
      <div className="field">
        <label htmlFor="name">השם</label>
        <input type="text" id="name" name="name" autoComplete="name" placeholder="יעל כהן" />
      </div>
      <div className="field">
        <label htmlFor="email">
          האימייל <span className="req">(חובה)</span>
        </label>
        <input
          type="email"
          id="email"
          name="email"
          autoComplete="email"
          required
          placeholder="yael@example.com"
          inputMode="email"
          dir="ltr"
          aria-invalid={showInvalid || undefined}
        />
      </div>
      <button
        className="btn btn-primary btn-block"
        type="submit"
        disabled={pending}
        aria-busy={pending}
      >
        לשמור מקום
      </button>
      <p className="form-note">
        {connected
          ? "רשימת ההמתנה שומרת את האימייל. כשהמפות ייפתחו, נכתוב אליכם. בלי רעש, בלי הבטחות מיותרות."
          : "רשימת ההמתנה עדיין לא מחוברת לשרת."}
      </p>
      <p
        className="form-status"
        id="form-status"
        role="status"
        aria-live="polite"
        data-state={showInvalid || serverError ? "error" : state?.ok ? "ok" : undefined}
      >
        {showInvalid
          ? invalidEmail
          : state?.ok
            ? saved
            : serverError
              ? statusText(serverError)
              : ""}
      </p>
    </form>
  );
}
