"use client";

/* eslint-disable @next/next/no-img-element -- brand-kit SVG marks, same as the atlas */

/**
 * One research question, in the family's language.
 * Russian strings come from packages/research/src/questions.ts and still need
 * a native-speaker proofread (needs_native_review on every ru block).
 * Screen 2.25 file upload is not rendered.
 */

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  LANGUAGE_CHIPS,
  chipsFor,
  copyFor,
  isQuestionKey,
  questionByKey,
  type FamilyAnswer,
  type QuestionLang,
  type ResearchQuestion,
} from "@fj/research";

import { PLACE_SUGGESTIONS } from "@/lib/journey-draft";

const LIST_ID = "rq-places";

export function QuestionFields({
  question,
  lang,
  answer,
  onChange,
}: {
  question: ResearchQuestion;
  lang: QuestionLang;
  answer: FamilyAnswer;
  onChange: (next: FamilyAnswer) => void;
}) {
  const t = useTranslations("Research");
  const copy = copyFor(question, lang);
  const types = new Set(question.input_type);
  const sensitive = question.sensitive === true;
  const [preview, setPreview] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [yearText, setYearText] = useState(answer.year ? String(answer.year) : "");
  const recorder = useRef<MediaRecorder | null>(null);

  function patch(partial: Partial<FamilyAnswer>) {
    onChange({ ...answer, ...partial, skipped: partial.skipped ?? false });
  }

  function toggleChip(chip: string) {
    const chips = answer.chips ?? [];
    const next = chips.includes(chip) ? chips.filter((item) => item !== chip) : [...chips, chip];
    patch({ chips: next });
  }

  async function toggleVoice() {
    if (recorder.current && recorder.current.state === "recording") {
      recorder.current.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const media = new MediaRecorder(stream);
      recorder.current = media;
      media.addEventListener("stop", () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        patch({ audioAsset: "voice-memo" });
      });
      media.start();
      setRecording(true);
    } catch {
      setRecording(false);
    }
  }

  const showText =
    types.has("free_text") ||
    types.has("read_finding") ||
    types.has("confirm_finding") ||
    question.key === "q10_register_implications";

  if (answer.skipped) {
    return (
      <fieldset className="rq-card">
        <legend className="rq-q">{copy.q}</legend>
        <p className="rq-help">{copy.helper}</p>
        <button type="button" className="rq-skip" disabled>
          {t("skip")}
        </button>
        <button type="button" className="rq-ghost" onClick={() => patch({ skipped: false })}>
          {t("tell")}
        </button>
      </fieldset>
    );
  }

  return (
    <fieldset className="rq-card">
      <legend className="rq-q">{copy.q}</legend>
      <p className="rq-help">{copy.helper}</p>
      <>
        {types.has("gedcom_upload") || types.has("document_photo") ? (
          <p className="rq-note">{t("uploadLater")}</p>
        ) : null}
        {types.has("place_autocomplete") ? (
          <>
            <label className="rq-label">
              <input
                className="rq-field"
                list={`${LIST_ID}-${question.key}`}
                aria-label={copy.q}
                value={answer.placeId ?? ""}
                placeholder={copy.placeholder}
                onChange={(event) =>
                  patch({
                    placeId: event.target.value,
                    stopId: event.target.value || answer.stopId,
                  })
                }
              />
            </label>
            <datalist id={`${LIST_ID}-${question.key}`}>
              {PLACE_SUGGESTIONS.map((place) => (
                <option key={place} value={place} />
              ))}
            </datalist>
          </>
        ) : null}
        {types.has("language_chips") ? (
          <div className="rq-chips">
            {LANGUAGE_CHIPS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                className="rq-chip"
                aria-pressed={(answer.chips ?? []).includes(chip.label)}
                onClick={() => toggleChip(chip.label)}
              >
                {chip.label}
              </button>
            ))}
          </div>
        ) : null}
        {types.has("chips") && isQuestionKey(question.key) ? (
          <div className="rq-chips">
            {chipsFor(questionByKey(question.key), lang).map((chip) => (
              <button
                key={chip}
                type="button"
                className="rq-chip"
                aria-pressed={(answer.chips ?? []).includes(chip)}
                onClick={() => toggleChip(chip)}
              >
                {chip}
              </button>
            ))}
          </div>
        ) : null}
        {types.has("year_picker") ? (
          <label className="rq-label">
            <input
              className="rq-field"
              inputMode="numeric"
              aria-label={copy.q}
              value={yearText}
              placeholder="1991"
              onChange={(event) => {
                const raw = event.target.value.replace(/\D/g, "").slice(0, 4);
                setYearText(raw);
                patch({ year: /^\d{4}$/.test(raw) ? Number(raw) : null });
              }}
            />
          </label>
        ) : null}
        {types.has("confirm_finding") ? (
          <button type="button" className="rq-ghost" onClick={() => toggleChip(t("confirm"))}>
            {t("confirm")}
          </button>
        ) : null}
        {showText ? (
          <label className="rq-label">
            {question.key === "q5_migrations" ? <span>{t("why")}</span> : null}
            <textarea
              aria-label={copy.q}
              value={answer.text ?? ""}
              placeholder={copy.placeholder}
              onChange={(event) => patch({ text: event.target.value })}
            />
          </label>
        ) : null}
        {question.key === "q5_migrations" ? (
          <button type="button" className="rq-skip" onClick={() => patch({ text: null })}>
            {t("whySkip")}
          </button>
        ) : null}
        {types.has("voice_memo") ? (
          <button type="button" className="rq-mic" onClick={toggleVoice} aria-pressed={recording}>
            <img src="/brand/illustrations/objects/microphone-archival.svg" alt="" />
            {recording ? <span className="rq-rec" aria-hidden="true" /> : null}
            <span>{t("voice")}</span>
          </button>
        ) : null}
        {types.has("photo") ? (
          <label className="rq-photo">
            <img src="/brand/illustrations/objects/photo-frame.svg" alt="" width={72} height={56} />
            <span>{answer.photoAsset ? `${t("photo")}: ${answer.photoAsset}` : t("photo")}</span>
            <input
              type="file"
              accept="image/*"
              aria-label={t("photo")}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setPreview(URL.createObjectURL(file));
                patch({ photoAsset: file.name });
              }}
            />
            {preview ? <img className="rq-shot" src={preview} alt="" /> : null}
          </label>
        ) : null}
        {types.has("exclude_from_film") || sensitive ? (
          <label className="rq-check">
            <input
              type="checkbox"
              checked={answer.includeInFilm === true}
              onChange={(event) => onChange({ ...answer, includeInFilm: event.target.checked })}
            />
            <span>{t("include")}</span>
          </label>
        ) : null}
        <button
          type="button"
          className="rq-skip"
          onClick={() => onChange({ ...answer, skipped: true, text: null, chips: [] })}
        >
          {t("skip")}
        </button>
      </>
    </fieldset>
  );
}
