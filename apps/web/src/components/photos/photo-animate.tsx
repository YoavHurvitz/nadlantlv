"use client";

/* eslint-disable @next/next/no-img-element -- kit SVGs and restored stills are not next/image assets */

import { useTranslations } from "next-intl";

import { isVideo } from "@/lib/photo-view";

import { usePhoto, useReducedMotion } from "./use-photo";

import "@/styles/photos.css";

export function PhotoAnimate({ id }: { id: string }) {
  const t = useTranslations("Photos");
  const { photo, missing } = usePhoto(id);
  const reduced = useReducedMotion();
  const still = photo?.colorizedUrl || photo?.restoredUrl || photo?.originalUrl;
  const clip = photo?.animatedUrl;

  if (missing || photo?.status === "failed") {
    return (
      <section className="photo-stage">
        <div className="photo-error">
          <img className="photo-mark" src="/brand/states/error.svg" alt="" />
          <p>{photo?.error || t("error")}</p>
        </div>
      </section>
    );
  }

  if (!clip || photo.status !== "ready") {
    return (
      <section className="photo-stage">
        <h1>{t("animateTitle")}</h1>
        <img className="photo-mark" src="/brand/states/processing.svg" alt="" />
        <p className="photo-body">{t("animateWait")}</p>
      </section>
    );
  }

  const showStill = reduced || !isVideo(clip);
  return (
    <section className="photo-stage">
      <h1>{t("animateTitle")}</h1>
      <p className="photo-body">{t("animateBody")}</p>
      <div className="mk-frame photo-card">
        {showStill ? (
          <img src={still ?? clip} alt="" />
        ) : (
          <video src={clip} muted playsInline autoPlay={!reduced} />
        )}
      </div>
    </section>
  );
}
