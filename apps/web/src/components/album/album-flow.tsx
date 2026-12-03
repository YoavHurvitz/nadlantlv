"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import "@/styles/album.css";

import { AnimateScreen } from "./animate-screen";
import { PlaceScreen } from "./place-screen";
import { RestoreScreen } from "./restore-screen";
import type { AlbumMarks, AlbumStep } from "./types";
import { UploadScreen } from "./upload-screen";
import { useAlbum } from "./use-album";

export function AlbumFlow({
  step,
  familyId,
  marks,
}: {
  step: AlbumStep;
  familyId: string | null;
  marks: AlbumMarks;
}) {
  const t = useTranslations("Album");
  const album = useAlbum(familyId);
  const seen = useRef(new Set<string>());
  const [freshId, setFreshId] = useState<string | null>(null);

  useEffect(() => {
    const newest = album.photos.find((photo) => !seen.current.has(photo.id));
    if (!newest) return;
    seen.current.add(newest.id);
    setFreshId(newest.id);
  }, [album.photos]);

  if (step !== "upload" && !album.familyId) {
    return (
      <div className="album">
        <h1 className="album-title">{t("missing")}</h1>
        <Link className="album-primary" href="/upload">
          {t("backAlbum")}
        </Link>
      </div>
    );
  }

  if (step === "upload") {
    return (
      <UploadScreen
        marks={marks}
        photos={album.photos}
        familyId={album.familyId}
        uploading={album.uploading}
        error={album.error}
        freshId={freshId}
        onUpload={(files, colorize) => void album.uploadFiles(files, colorize)}
      />
    );
  }

  if (step === "restore" && album.familyId) {
    return (
      <RestoreScreen
        marks={marks}
        photos={album.photos}
        familyId={album.familyId}
        freshId={freshId}
        loaded={album.loaded}
        onChoose={(id, choice) => void album.patchPhoto(id, { restoreChoice: choice })}
        onRetry={(id) => void album.retryRestore(id)}
      />
    );
  }

  if (step === "place" && album.familyId) {
    return (
      <PlaceScreen
        marks={marks}
        photos={album.photos}
        familyId={album.familyId}
        onSave={(id, patch) => void album.patchPhoto(id, patch)}
        onAudio={(id, blob) => album.uploadAudio(id, blob)}
      />
    );
  }

  return (
    <AnimateScreen
      marks={marks}
      photos={album.photos}
      loaded={album.loaded}
      familyId={album.familyId}
      onAnimate={async (id, retry) => {
        await album.requestAnimate(id, retry);
      }}
      onMotion={(id, motion) => void album.patchPhoto(id, { motion })}
    />
  );
}
