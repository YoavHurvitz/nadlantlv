"use client";

/* eslint-disable @next/next/no-img-element -- brand-kit SVG marks, same as the atlas */

/**
 * Screen 3.3. Family answers on the user's stops, sensitive questions last.
 * Archive research stays a quiet crawl. This screen does not invent a finding.
 * Russian question text still needs a native proofread.
 */

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { findingsQuestions, type FamilyAnswer, type QuestionLang } from "@fj/research";

import { Link, useRouter } from "@/i18n/navigation";
import {
  answersForSave,
  blankAnswer,
  emptyDraft,
  readDraft,
  skylineForPlace,
  upsertAnswer,
  useJourneyDraft,
  writeDraft,
  yearOrNull,
} from "@/lib/journey-draft";

import { QuestionFields } from "./question-fields";

import "@/styles/research.css";

function asLang(locale: string): QuestionLang {
  if (locale === "en" || locale === "ru") return locale;
  return "he";
}

export function Findings({ familyId }: { familyId: string | null }) {
  const t = useTranslations("Research");
  const lang = asLang(useLocale());
  const router = useRouter();
  const draft = useJourneyDraft();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!familyId) return;
    let cancelled = false;
    void fetch(`/api/journey/answers?family=${familyId}`)
      .then((response) => response.json())
      .then((body: { answers?: FamilyAnswer[] }) => {
        if (cancelled || !body.answers?.length) return;
        const current = readDraft() ?? { ...emptyDraft(lang), familyId };
        const merged = body.answers!.reduce(
          (list, answer) => upsertAnswer(list, answer),
          current.answers,
        );
        writeDraft({ ...current, answers: merged, familyId });
      })
      .catch(() => {
        if (!cancelled) setError(t("error"));
      });
    return () => {
      cancelled = true;
    };
  }, [familyId, lang, t]);

  if (!draft?.origin.trim()) {
    return (
      <section className="rq" data-screen="3.3">
        <h1 className="rq-title">{t("findingsTitle")}</h1>
        <img className="rq-mark" src="/brand/states/empty.svg" alt="" />
        <p className="rq-help">{t("empty")}</p>
        <Link className="rq-primary" href="/journey">
          {t("backRoute")}
        </Link>
      </section>
    );
  }

  const place = draft.origin.trim();
  const questions = findingsQuestions();

  async function save(): Promise<boolean> {
    if (!draft) return false;
    setError(null);
    setSaved(false);
    setSaving(true);
    const answers = answersForSave(
      questions.map((question) => {
        const existing = draft.answers.find(
          (answer) => answer.questionKey === question.key && answer.source === "buyer",
        );
        return (
          existing ??
          blankAnswer(question.key, lang, "buyer", place || null, yearOrNull(draft.originYear))
        );
      }),
    );
    const next = {
      ...draft,
      answers: answers.reduce((list, answer) => upsertAnswer(list, answer), draft.answers),
    };
    writeDraft(next);
    if (!draft.familyId) {
      setSaving(false);
      setSaved(true);
      return true;
    }
    const response = await fetch("/api/journey/answers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ familyId: draft.familyId, answers }),
    });
    setSaving(false);
    if (!response.ok) {
      setError(t("error"));
      return false;
    }
    setSaved(true);
    return true;
  }

  return (
    <section className="rq" data-screen="3.3">
      <p className="rq-kicker">{t("screenFindings")}</p>
      <h1 className="rq-title">{t("findingsTitle")}</h1>
      <p className="rq-help">{t("drawing")}</p>
      <img className="rq-mark" src="/brand/illustrations/states/processing.svg" alt="" />
      <div className="rq-crawl" aria-hidden="true">
        <svg viewBox="0 0 160 10">
          <path className="mk-process-route" d="M4 5 H156" pathLength="100" />
        </svg>
      </div>
      <div className="rq-stop">
        <img src={`/brand/cities/${skylineForPlace(place)}`} alt="" />
        <div>
          <strong>{place}</strong>
          {draft.originYear ? <div className="rq-note">{draft.originYear}</div> : null}
        </div>
      </div>
      {error ? (
        <div>
          <img className="rq-mark" src="/brand/states/error.svg" alt="" />
          <p className="rq-error">{t("archiveError")}</p>
          <button type="button" className="rq-ghost" onClick={() => void save()}>
            {t("retry")}
          </button>
        </div>
      ) : null}
      {(() => {
        const question = questions[index];
        if (!question) return null;
        const existing =
          draft.answers.find(
            (answer) => answer.questionKey === question.key && answer.source === "buyer",
          ) ?? blankAnswer(question.key, lang, "buyer", place, yearOrNull(draft.originYear));
        const last = index >= questions.length - 1;
        return (
          <>
            <QuestionFields
              key={question.key}
              question={question}
              lang={lang}
              answer={existing}
              onChange={(next) => {
                const answers = upsertAnswer(draft.answers, { ...next, lang, source: "buyer" });
                writeDraft({ ...draft, answers });
              }}
            />
            <button
              type="button"
              className="rq-primary"
              disabled={saving}
              onClick={() => {
                if (!last) {
                  setIndex((value) => value + 1);
                  return;
                }
                void save().then((ok) => {
                  if (!ok) return;
                  router.push(
                    draft.familyId ? `/journey/map?family=${draft.familyId}` : "/journey",
                  );
                });
              }}
            >
              {last ? t("saveAndMap") : t("next")}
            </button>
            <Link
              className="rq-skip"
              href={draft.familyId ? `/journey/invite?family=${draft.familyId}` : "/journey/more"}
            >
              אפשר לדלג
            </Link>
          </>
        );
      })()}
      {saved ? <p className="rq-note">{t("saved")}</p> : null}
    </section>
  );
}
