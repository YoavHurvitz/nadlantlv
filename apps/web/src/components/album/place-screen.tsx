"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { PinWaypoint } from "@fj/design-system";
import { copyFor, questionByKey, type QuestionLang } from "@fj/research";

import { Link } from "@/i18n/navigation";

import { FramedPhoto } from "./framed-photo";
import { CrawlLine, KitMark } from "./kit-mark";
import { displayUrl, type AlbumMarks, type AlbumPhoto } from "./types";

export function PlaceScreen({
  marks,
  photos,
  familyId,
  onSave,
  onAudio,
}: {
  marks: AlbumMarks;
  photos: AlbumPhoto[];
  familyId: string;
  onSave: (id: string, patch: { placeName: string; caption: string }) => void;
  onAudio: (id: string, blob: Blob) => Promise<void>;
}) {
  const t = useTranslations("Album");
  const locale = useLocale();
  const lang: QuestionLang = locale === "en" || locale === "ru" ? locale : "he";
  // q9 on screen 4.3. Russian wording in the question module still needs a native proofread.
  const remains = copyFor(questionByKey("q9_what_is_still_there"), lang);

  return (
    <div className="album" data-screen="4.3">
      <h1 className="album-title">{t("placeTitle")}</h1>
      <p className="album-body">{t("placeBody")}</p>
      <p className="album-body">{remains.q}</p>
      <p className="album-body">{remains.helper}</p>
      {photos.map((photo) => (
        <PlaceCard key={photo.id} photo={photo} marks={marks} onSave={onSave} onAudio={onAudio} />
      ))}
      <Link className="album-primary" href={`/upload/animate?family=${familyId}`}>
        {t("next")}
      </Link>
    </div>
  );
}

function PlaceCard({
  photo,
  marks,
  onSave,
  onAudio,
}: {
  photo: AlbumPhoto;
  marks: AlbumMarks;
  onSave: (id: string, patch: { placeName: string; caption: string }) => void;
  onAudio: (id: string, blob: Blob) => Promise<void>;
}) {
  const t = useTranslations("Album");
  const [place, setPlace] = useState(photo.placeName ?? "");
  const [caption, setCaption] = useState(photo.caption ?? "");
  const [recording, setRecording] = useState(false);
  const [sending, setSending] = useState(false);
  const [micError, setMicError] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    if (place === (photo.placeName ?? "") && caption === (photo.caption ?? "")) return;
    const timer = setTimeout(() => {
      onSave(photo.id, { placeName: place, caption });
    }, 400);
    return () => clearTimeout(timer);
  }, [place, caption, photo.id, photo.placeName, photo.caption, onSave]);

  async function toggleRecord() {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        setRecording(false);
        setSending(true);
        void onAudio(photo.id, blob).finally(() => setSending(false));
      };
      recorder.start();
      setRecording(true);
      setMicError(false);
      window.setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 20000);
    } catch {
      setMicError(true);
    }
  }

  return (
    <article className="album-card">
      <FramedPhoto src={displayUrl(photo)} alt={t("photoAlt")} frame={marks.frame} />
      {photo.placeName ? (
        <p className="album-place">
          {/* 4.3: the photo becomes a stop on the route; the waypoint pin settles once. */}
          <PinWaypoint className="album-place-pin" size={28} />
          {photo.placeName}
        </p>
      ) : null}
      <label className="album-field">
        <span>{t("place")}</span>
        <input
          className="studio-field"
          value={place}
          maxLength={80}
          onChange={(event) => setPlace(event.target.value)}
        />
      </label>
      <label className="album-field">
        <span>{t("caption")}</span>
        <input
          className="studio-field"
          value={caption}
          maxLength={280}
          onChange={(event) => setCaption(event.target.value)}
        />
      </label>
      <button type="button" className="album-record" onClick={() => void toggleRecord()}>
        <KitMark svg={marks.mic} className="album-mic" />
        <span>{recording ? t("recording") : t("record")}</span>
        {recording ? <span className="album-rec-dot" aria-hidden="true" /> : null}
      </button>
      {sending ? <CrawlLine /> : null}
      {photo.audioUrl ? <audio src={photo.audioUrl} controls preload="none" /> : null}
      {micError ? <p className="album-note">{t("micError")}</p> : null}
    </article>
  );
}
