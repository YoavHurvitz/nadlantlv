"use client";

/* eslint-disable @next/next/no-img-element -- family photos are local or storage URLs */

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { restoredStill } from "@/lib/photo-view";

import { usePhoto } from "./use-photo";

import "@/styles/photos.css";

export function PhotoRestore({ id }: { id: string }) {
  const t = useTranslations("Photos");
  const { photo, missing } = usePhoto(id);
  const [original, setOriginal] = useState(false);

  if (missing) {
    return (
      <section className="photo-stage">
        <div className="photo-error">
          <img className="photo-mark" src="/brand/states/error.svg" alt="" />
          <p>{t("error")}</p>
        </div>
      </section>
    );
  }
  if (!photo?.restoredUrl) {
    return (
      <section className="photo-stage">
        <p className="photo-body">{t("stillRestoring")}</p>
        <Link href={`/photos/${id}/wait`}>{t("backToWait")}</Link>
      </section>
    );
  }

  const after = restoredStill(photo, original);
  return (
    <section className="photo-stage">
      <h1>{t("restoreTitle")}</h1>
      <p className="photo-body">{t("restoreBody")}</p>
      <div className="photo-pair">
        <figure>
          <div className="mk-frame photo-card">
            <img src={photo.originalUrl} alt={t("before")} />
          </div>
          <figcaption className="photo-caption">{t("before")}</figcaption>
        </figure>
        <figure>
          <div className="mk-frame photo-card">
            <img className="mk-photo-enter is-play" src={after} alt={t("after")} />
          </div>
          <figcaption className="photo-caption">{t("after")}</figcaption>
        </figure>
      </div>
      <div className="photo-actions">
        <Link className="mk-btn-primary" href={`/photos/${id}/animate`}>
          {t("looksRight")}
        </Link>
        <button type="button" className="photo-ghost" onClick={() => setOriginal(true)}>
          {t("backToOriginal")}
        </button>
      </div>
    </section>
  );
}
