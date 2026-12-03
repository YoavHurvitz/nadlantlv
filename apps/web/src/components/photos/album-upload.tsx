"use client";

/* eslint-disable @next/next/no-img-element -- kit SVGs and family uploads are not next/image assets */

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { PhotoView } from "@/lib/photo-view";

import "@/styles/photos.css";

export function AlbumUpload() {
  const t = useTranslations("Photos");
  const [photos, setPhotos] = useState<PhotoView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    setSending(true);
    setError(null);
    const next = [...photos];
    for (const file of list) {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/photos", { method: "POST", body });
      const payload = (await response.json().catch(() => null)) as
        (PhotoView & { error?: string }) | null;
      if (!response.ok || !payload || !("id" in payload)) {
        setError(payload && "error" in payload && payload.error ? payload.error : t("error"));
        break;
      }
      next.push(payload);
    }
    setPhotos(next);
    setSending(false);
  }

  return (
    <section className="photo-stage">
      <h1>{t("uploadTitle")}</h1>
      <p className="photo-body">{t("uploadBody")}</p>
      {photos.length === 0 ? (
        <img className="photo-mark" src="/brand/states/upload.svg" alt="" />
      ) : (
        <div className="photo-grid">
          {photos.map((photo) => (
            <figure key={photo.id} className="mk-frame photo-card">
              <img className="mk-photo-enter is-play" src={photo.originalUrl} alt="" />
              <img className="photo-ok" src="/brand/states/success.svg" alt="" />
            </figure>
          ))}
        </div>
      )}
      <div className="photo-actions">
        <label className="photo-ghost">
          {t("camera")}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            capture="environment"
            onChange={(event) => void upload(event.target.files)}
          />
        </label>
        <label className="photo-ghost">
          {t("gallery")}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            onChange={(event) => void upload(event.target.files)}
          />
        </label>
        {photos[0] ? (
          <Link className="mk-btn-primary" href={`/photos/${photos[0].id}/wait`}>
            {t("continue", { count: photos.length })}
          </Link>
        ) : null}
      </div>
      {sending ? <p className="photo-body">{t("settling")}</p> : null}
      {error ? (
        <div className="photo-error">
          <img className="photo-mark" src="/brand/states/error.svg" alt="" />
          <p>{error}</p>
        </div>
      ) : null}
    </section>
  );
}
