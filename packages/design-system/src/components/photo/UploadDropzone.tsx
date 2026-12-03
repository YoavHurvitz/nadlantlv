"use client";

import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { StateError, StateUpload } from "../../illustrations";
import { CrawlLine } from "../primitives/States";

export interface UploadDropzoneProps {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  title?: ReactNode;
  hint?: ReactNode;
  /** idle | busy (a dot crawls on a short line, no progress bar) | error (written, sepia). */
  state?: "idle" | "busy" | "error";
  busyLabel?: ReactNode;
  errorLabel?: ReactNode;
  buttonLabel?: ReactNode;
  className?: string;
}

/** The photo arrives: states/upload.svg, a real <input type=file> behind a big target. No cloud-upload icon. */
export function UploadDropzone({
  onFiles,
  accept = "image/*",
  multiple = true,
  title = "מעלים תמונות מהאלבום",
  hint = "גם תמונה קרועה או דהויה. עובדים עם מה שנשאר.",
  state = "idle",
  busyLabel = "התמונות נכנסות למסגרת",
  errorLabel = "לא הצלחנו לקרוא את הקובץ. אפשר לנסות שוב, או תמונה אחרת.",
  buttonLabel = "בחירת תמונות",
  className,
}: UploadDropzoneProps) {
  const id = `mku${useId().replace(/:/g, "")}`;
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const take = (list: FileList | null) => {
    if (list?.length) onFiles(Array.from(list));
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files);
  };
  return (
    <div
      className={cx("mkds-drop", over && "is-over", `is-${state}`, className)}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <div className="mkds-drop__mark">
        {state === "error" ? <StateError size={180} /> : <StateUpload size={180} />}
      </div>
      <p className="mkds-drop__title">{title}</p>
      {state === "error" ? (
        <p className="mkds-drop__error" role="alert">
          {errorLabel}
        </p>
      ) : (
        <p className="mkds-drop__hint">{hint}</p>
      )}
      {state === "busy" ? (
        <div className="mkds-drop__busy" role="status" aria-live="polite">
          <CrawlLine />
          <span>{busyLabel}</span>
        </div>
      ) : (
        <label htmlFor={id} className="mkds-btn mkds-btn--secondary mkds-btn--md mkds-drop__button">
          {buttonLabel}
        </label>
      )}
      <input
        ref={input}
        id={id}
        className="mkds-visually-hidden"
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => take(e.target.files)}
      />
    </div>
  );
}
