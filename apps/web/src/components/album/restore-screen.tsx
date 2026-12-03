"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

import { FramedPhoto } from "./framed-photo";
import { KitMark } from "./kit-mark";
import { treatedUrl, type AlbumMarks, type AlbumPhoto } from "./types";

export function RestoreScreen({
  marks,
  photos,
  familyId,
  freshId,
  loaded,
  onChoose,
  onRetry,
}: {
  marks: AlbumMarks;
  photos: AlbumPhoto[];
  familyId: string;
  freshId: string | null;
  loaded: boolean;
  onChoose: (id: string, choice: "keep" | "original") => void;
  onRetry: (id: string) => void;
}) {
  const t = useTranslations("Album");
  if (!loaded) {
    return (
      <div className="album">
        <RestoreWait marks={marks} />
      </div>
    );
  }
  const pending = photos.filter((photo) => photo.restoreChoice === "pending");
  const current = pending[0];

  if (!current) {
    return (
      <div className="album">
        <h1 className="album-title">{t("restoreTitle")}</h1>
        <div className="album-stage">
          <KitMark svg={marks.success} className="kit-svg" />
        </div>
        <Link className="album-primary" href={`/upload/place?family=${familyId}`}>
          {t("next")}
        </Link>
      </div>
    );
  }

  const after = treatedUrl(current);
  const waiting = current.status !== "failed" && !after;
  const index = photos.findIndex((photo) => photo.id === current.id) + 1;

  return (
    <div className="album">
      <p className="album-note">{t("count", { index, total: photos.length })}</p>
      {waiting ? <RestoreWait marks={marks} /> : null}

      {!waiting && current.status === "failed" ? (
        <div className="album-stage">
          <KitMark svg={marks.error} className="kit-svg" />
          <h1 className="album-title">{t("restoreError")}</h1>
          <FramedPhoto src={current.originalUrl} alt={t("originalAlt")} frame={marks.frame} />
          <button type="button" className="album-primary" onClick={() => onRetry(current.id)}>
            {t("retry")}
          </button>
        </div>
      ) : null}

      {!waiting && current.status !== "failed" && after ? (
        <>
          <h1 className="album-title">
            {current.colorize ? t("restoreTitleColor") : t("restoreTitle")}
          </h1>
          <p className="album-body">{t("restoreBody")}</p>
          <div className="album-pair">
            <figure>
              <FramedPhoto src={current.originalUrl} alt={t("originalAlt")} frame={marks.frame} />
              <figcaption>{t("before")}</figcaption>
            </figure>
            <figure>
              <FramedPhoto
                src={after}
                alt={t("restoredAlt")}
                frame={marks.frame}
                entering={current.id === freshId}
              />
              <figcaption>{t("after")}</figcaption>
            </figure>
          </div>
          <div className="album-row">
            <KitMark svg={marks.success} className="album-mark-sm" />
          </div>
          <div className="album-actions">
            <button
              type="button"
              className="album-primary"
              onClick={() => onChoose(current.id, "keep")}
            >
              {t("keep")}
            </button>
            <button
              type="button"
              className="album-ghost"
              onClick={() => onChoose(current.id, "original")}
            >
              {t("revert")}
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}

/** 4.2 waiting: the locked line, then ONE quieter line after 20s. An ink loop, never a spinner. */
const LONG_WAIT_MS = 20000;

function RestoreWait({ marks }: { marks: AlbumMarks }) {
  const t = useTranslations("Album");
  const [long, setLong] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLong(true), LONG_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="album-wait" role="status" aria-live="polite">
      <KitMark svg={marks.processing} className="kit-svg" />
      <h1 className="album-title">{t("waitRestore")}</h1>
      {long ? <p className="album-note">{t("waitRestoreLong")}</p> : null}
    </div>
  );
}
