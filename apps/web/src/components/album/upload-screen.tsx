"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

import { FramedPhoto } from "./framed-photo";
import { CrawlLine, KitMark } from "./kit-mark";
import type { AlbumMarks, AlbumPhoto } from "./types";

const MIN_PHOTOS = 4;

export function UploadScreen({
  marks,
  photos,
  familyId,
  uploading,
  error,
  freshId,
  onUpload,
}: {
  marks: AlbumMarks;
  photos: AlbumPhoto[];
  familyId: string | null;
  uploading: boolean;
  error: string | null;
  freshId: string | null;
  onUpload: (files: File[], colorize: boolean) => void;
}) {
  const t = useTranslations("Album");
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [colorize, setColorize] = useState(false);
  const count = photos.length;
  const ready = count >= MIN_PHOTOS && !uploading && familyId;

  function take(list: FileList | null) {
    if (!list || list.length === 0) return;
    onUpload(Array.from(list), colorize);
  }

  return (
    <div className="album">
      <header className="album-stage">
        <h1 className="album-title">{t("uploadTitle")}</h1>
        <p className="album-body">{t("uploadBody")}</p>
      </header>

      {count === 0 ? (
        <div className="album-stage">
          <KitMark svg={marks.upload} className="kit-svg" />
          <p className="album-note">{t("emptyHint")}</p>
          <KitMark svg={marks.suitcase} className="album-ornament" />
        </div>
      ) : (
        <div className="album-grid">
          {photos.map((photo) => (
            <div key={photo.id} className="album-stage">
              <FramedPhoto
                src={photo.originalUrl}
                alt={t("photoAlt")}
                frame={marks.frame}
                entering={photo.id === freshId}
              />
              <KitMark svg={marks.success} className="album-mark-sm" />
            </div>
          ))}
        </div>
      )}

      {uploading ? (
        <div className="album-stage">
          <CrawlLine />
          <p className="album-note">{t("entered")}</p>
        </div>
      ) : null}

      {error ? (
        <div className="album-stage">
          <KitMark svg={marks.error} className="kit-svg" />
          <p className="album-body">{t("uploadError")}</p>
          <p className="album-note">{t("fileHint")}</p>
        </div>
      ) : null}

      <label className="album-choice">
        <input
          type="checkbox"
          checked={colorize}
          onChange={(event) => setColorize(event.target.checked)}
        />
        <span>
          {t("colorize")}
          <span className="album-note" style={{ display: "block" }}>
            {t("colorizeHelp")}
          </span>
        </span>
      </label>

      <div className="album-actions">
        <input
          ref={cameraRef}
          className="album-file"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(event) => {
            take(event.target.files);
            event.target.value = "";
          }}
        />
        <input
          ref={galleryRef}
          className="album-file"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          onChange={(event) => {
            take(event.target.files);
            event.target.value = "";
          }}
        />
        <button type="button" className="album-ghost" onClick={() => cameraRef.current?.click()}>
          {t("camera")}
        </button>
        <button type="button" className="album-ghost" onClick={() => galleryRef.current?.click()}>
          {t("gallery")}
        </button>
        {ready ? (
          <Link className="album-primary" href={`/upload/restore?family=${familyId}`}>
            {t("continue", { count })}
          </Link>
        ) : (
          <button type="button" className="album-primary" disabled>
            {t("continue", { count })}
          </button>
        )}
      </div>
      {count < MIN_PHOTOS ? (
        <p className="album-note">{t("needMore", { count: MIN_PHOTOS - count })}</p>
      ) : null}
      <p className="album-note">{t("family")}</p>
      {familyId ? (
        <Link className="album-ghost" href={`/journey/invite?family=${familyId}`}>
          {t("askFamily")}
        </Link>
      ) : null}
    </div>
  );
}
