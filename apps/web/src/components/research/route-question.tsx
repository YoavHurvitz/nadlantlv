"use client";

/**
 * q3 on screen 3.1, only when this browser already has the family's places.
 * The drawn atlas stays the sample route. The question is about the place they wrote.
 */

import { useLocale, useTranslations } from "next-intl";
import { questionByKey, type QuestionLang } from "@fj/research";

import { Link } from "@/i18n/navigation";
import {
  answersForSave,
  blankAnswer,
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

export function RouteQuestion() {
  const t = useTranslations("Research");
  const lang = asLang(useLocale());
  const draft = useJourneyDraft();

  if (!draft?.origin) return null;
  const answer =
    draft.answers.find(
      (item) => item.questionKey === "q3_what_people_did" && item.source === "buyer",
    ) ??
    blankAnswer("q3_what_people_did", lang, "buyer", draft.origin, yearOrNull(draft.originYear));

  return (
    <div className="rq" data-screen="3.1">
      <p className="rq-note">{t("aboutYourPlace", { place: draft.origin })}</p>
      <QuestionFields
        question={questionByKey("q3_what_people_did")}
        lang={lang}
        answer={answer}
        onChange={(next) => {
          const answers = upsertAnswer(draft.answers, {
            ...next,
            source: "buyer",
            lang,
            placeId: draft.origin,
          });
          writeDraft({ ...draft, answers });
          const saved = answersForSave(
            answers.filter((item) => item.questionKey === "q3_what_people_did"),
          );
          if (draft.familyId && saved.length) {
            void fetch("/api/journey/answers", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ familyId: draft.familyId, answers: saved }),
            });
          }
        }}
      />
      {draft.familyId ? (
        <Link className="rq-ghost" href={`/journey/findings?family=${draft.familyId}`}>
          {t("toFindings")}
        </Link>
      ) : null}
    </div>
  );
}
