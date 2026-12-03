"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { AiPill, useReducedMotion } from "@fj/design-system";

import { Link } from "@/i18n/navigation";

import { FramedPhoto } from "./framed-photo";
import { KitMark } from "./kit-mark";
import { displayUrl, isVideo, type AlbumMarks, type AlbumPhoto } from "./types";

function openForMotion(photo: AlbumPhoto): boolean {
  if (photo.restoreChoice === "original") return false;
  if (photo.motion === "still" || photo.motion === "approved") return false;
  return true;
}

export function AnimateScreen({
  marks,
  photos,
  loaded,
  familyId,
  onAnimate,
  onMotion,
}: {
  marks: AlbumMarks;
  photos: AlbumPhoto[];
  loaded: boolean;
  familyId: string | null;
  onAnimate: (id: string, retry: boolean) => Promise<void>;
  onMotion: (id: string, motion: "still" | "approved") => void;
}) {
  const t = useTranslations("Album");
  const reduce = useReducedMotion();
  const asked = useRef(new Set<string>());
  const [uneasy, setUneasy] = useState(false);
  const [held, setHeld] = useState(false);

  const current = photos.find((photo) => openForMotion(photo));

  useEffect(() => {
    if (!loaded || reduce || !current) return;
    if (current.animatedUrl || current.animateAttempts > 0) return;
    if (
      current.status === "queued" ||
      current.status === "processing" ||
      current.status === "failed"
    ) {
      return;
    }
    if (asked.current.has(current.id)) return;
    asked.current.add(current.id);
    void onAnimate(current.id, false);
  }, [current, loaded, onAnimate, reduce]);

  if (!loaded) {
    return (
      <div className="album">
        <div className="album-wait" role="status" aria-live="polite">
          <KitMark svg={marks.processing} className="kit-svg" />
          <h1 className="album-title">{t("waitAnimate")}</h1>
        </div>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="album">
        <h1 className="album-title">{t("saved")}</h1>
        <p className="album-body">{t("savedBody")}</p>
        <div className="album-stage">
          <KitMark svg={marks.success} className="kit-svg" />
        </div>
        <Link
          className="album-primary"
          href={familyId ? `/checkout?family=${familyId}` : "/checkout"}
        >
          {t("toCheckout")}
        </Link>
      </div>
    );
  }

  const still = displayUrl(current);
  const clip = current.animatedUrl;
  const waiting =
    !reduce &&
    !clip &&
    current.status !== "failed" &&
    (current.animateAttempts > 0 || current.status === "processing" || current.status === "queued");
  const showClip = !reduce && !uneasy && !held && clip && current.motion === "pending";
  const attemptsLeft = Math.max(0, 2 - current.animateAttempts);

  return (
    <div className="album">
      {waiting ? (
        <div className="album-wait" role="status" aria-live="polite">
          <KitMark svg={marks.processing} className="kit-svg" />
          <h1 className="album-title">{t("waitAnimate")}</h1>
        </div>
      ) : null}

      {!waiting && uneasy ? (
        <>
          <h1 className="album-title">{attemptsLeft > 0 ? t("uneasyTitle") : t("exhausted")}</h1>
          <FramedPhoto src={current.originalUrl} alt={t("originalAlt")} frame={marks.frame} />
          <KitMark svg={marks.error} className="album-mark-sm" />
          {attemptsLeft === 1 ? <p className="album-note">{t("oneTry")}</p> : null}
          <div className="album-actions">
            {attemptsLeft > 0 ? (
              <button
                type="button"
                className="album-primary"
                onClick={() => {
                  setUneasy(false);
                  void onAnimate(current.id, true);
                }}
              >
                {t("tryAgain")}
              </button>
            ) : null}
            <button
              type="button"
              className="album-ghost"
              onClick={() => onMotion(current.id, "still")}
            >
              {t("still")}
            </button>
          </div>
        </>
      ) : null}

      {!waiting && !uneasy ? (
        <>
          <h1 className="album-title">{t("animateTitle")}</h1>
          <p className="album-body">{reduce ? t("reduced") : t("animateBody")}</p>
          <div
            className="album-stage"
            onPointerDown={() => setHeld(true)}
            onPointerUp={() => setHeld(false)}
            onPointerLeave={() => setHeld(false)}
            onPointerCancel={() => setHeld(false)}
          >
            {showClip && clip && isVideo(clip) ? (
              // Every animated face carries «הנפשה מלאכותית» (brand rule), on the clip itself.
              <div className="album-clip-frame">
                <video className="album-clip" src={clip} controls playsInline muted />
                <AiPill label={t("aiPill")} />
              </div>
            ) : (
              <FramedPhoto
                src={held ? current.originalUrl : still}
                alt={held ? t("originalAlt") : t("photoAlt")}
                frame={marks.frame}
              />
            )}
          </div>
          <p className="album-note">{t("disclosure")}</p>
          {!reduce && clip ? <p className="album-note">{t("hold")}</p> : null}
          {current.status === "failed" ? (
            <div className="album-stage">
              <KitMark svg={marks.error} className="kit-svg" />
              <p className="album-body">{t("animateError")}</p>
            </div>
          ) : null}
          <div className="album-row">
            {!reduce ? (
              <button type="button" className="album-chip" onClick={() => setUneasy(true)}>
                {t("gentler")}
              </button>
            ) : null}
            <button
              type="button"
              className="album-chip"
              aria-pressed={reduce || current.motion === "still"}
              onClick={() => onMotion(current.id, "still")}
            >
              {t("still")}
            </button>
          </div>
          <button
            type="button"
            className="album-primary"
            onClick={() => onMotion(current.id, reduce ? "still" : "approved")}
          >
            {t("approve")}
          </button>
        </>
      ) : null}
    </div>
  );
}
