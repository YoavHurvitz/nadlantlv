"use client";

/* eslint-disable @next/next/no-img-element -- brand-kit SVG marks, same as the atlas */

/**
 * Screen 7.3. The family's claims, with a source line, and skips left untold.
 * Sensitive passages stay out of the film until the box is checked.
 * This is not the example family. Russian wording still needs a native proofread.
 */

import { useLocale, useTranslations } from "next-intl";
import {
  claimsFromAnswers,
  copyFor,
  foldAnswersIntoTree,
  questionsInAskOrder,
  skippedLines,
  type FamilyAnswer,
  type QuestionLang,
} from "@fj/research";

import { Link } from "@/i18n/navigation";
import { upsertAnswer, useJourneyDraft, writeDraft } from "@/lib/journey-draft";

import "@/styles/research.css";

function asLang(locale: string): QuestionLang {
  if (locale === "en" || locale === "ru") return locale;
  return "he";
}

export function ResearchReport({ familyId }: { familyId: string | null }) {
  const t = useTranslations("Research");
  const lang = asLang(useLocale());
  const stored = useJourneyDraft();
  const draft = stored ? { ...stored, familyId: familyId ?? stored.familyId } : null;

  if (!draft?.origin.trim()) {
    return (
      <section className="rq" data-screen="7.3">
        <h1 className="rq-title">{t("reportTitle")}</h1>
        <img className="rq-mark" src="/brand/states/empty.svg" alt="" />
        <p className="rq-help">{t("empty")}</p>
        <Link className="rq-primary" href="/journey">
          {t("backRoute")}
        </Link>
      </section>
    );
  }

  const tree = foldAnswersIntoTree({
    subject: "p0",
    people: [
      {
        id: "p0",
        given: draft.given || null,
        surname: draft.surname || null,
        birth: { date: draft.originYear || null, place: draft.origin },
        living: true,
        residences: draft.arrival
          ? [{ type: "arrival", place: draft.arrival, date: draft.arrivalYear || null }]
          : [],
      },
    ],
    answers: draft.answers,
  });
  const claims = claimsFromAnswers(tree);
  const skipped = new Set(skippedLines(tree));
  const answered = new Set(claims.map((claim) => claim.questionKey));

  function setInclude(answer: FamilyAnswer, include: boolean) {
    if (!draft) return;
    const answers = upsertAnswer(draft.answers, { ...answer, includeInFilm: include });
    const next = { ...draft, answers };
    writeDraft(next);
    if (next.familyId) {
      void fetch("/api/journey/answers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          familyId: next.familyId,
          answers: [answers.find((item) => item.id === answer.id) ?? answer],
        }),
      });
    }
  }

  return (
    <section className="rq" data-screen="7.3">
      <p className="rq-kicker">{t("screenReport")}</p>
      <h1 className="rq-title">{t("reportTitle")}</h1>
      <p className="rq-help">{t("reportBody")}</p>
      <h2 className="rq-q">{t("thenAndNow")}</h2>
      <p>
        {draft.origin}
        {draft.originYear ? ` · ${draft.originYear}` : ""}
        {draft.arrival ? ` → ${draft.arrival}` : ""}
        {draft.arrivalYear ? ` · ${draft.arrivalYear}` : ""}
      </p>
      <h2 className="rq-q">{t("claims")}</h2>
      {claims.length ? (
        claims.map((claim) => {
          const answer = draft.answers.find(
            (item) => item.id === claim.id?.replace(/^c-answer-/, ""),
          );
          const label =
            claim.confidence === "documented"
              ? t("documented")
              : claim.confidence === "probable"
                ? t("probable")
                : claim.confidence === "speculative"
                  ? t("perhaps")
                  : t("tradition");
          const sentence =
            claim.confidence === "tradition"
              ? t("traditionLine", { text: claim.text.he })
              : claim.text.he;
          return (
            <article key={claim.id} className="rq-claim">
              <span className="rq-tag">{label}</span>
              <p>{sentence}</p>
              <p className="rq-note">
                {claim.place}
                {claim.when ? ` · ${claim.when}` : ""}
                {claim.sources?.length
                  ? ` · ${claim.sources.join(", ")}`
                  : ` · ${t("noExternalSource")}`}
              </p>
              {answer &&
              (claim.questionKey === "q4_wars_and_violence" ||
                claim.questionKey === "q6_other_side_of_mirror" ||
                claim.questionKey === "q7_disasters_and_disease") ? (
                <label className="rq-check">
                  <input
                    type="checkbox"
                    checked={answer.includeInFilm === true}
                    onChange={(event) => setInclude(answer, event.target.checked)}
                  />
                  <span>{t("include")}</span>
                </label>
              ) : null}
            </article>
          );
        })
      ) : (
        <p className="rq-note">{t("noClaims")}</p>
      )}
      <h2 className="rq-q">{t("open")}</h2>
      <ul>
        {questionsInAskOrder().map((question) => {
          if (answered.has(question.key)) return null;
          const line = `${question.topic}: לא סופר.`;
          if (skipped.has(line)) {
            return (
              <li key={question.key}>
                {copyFor(question, lang).q} — {t("notTold")}
              </li>
            );
          }
          return <li key={question.key}>{copyFor(question, lang).q}</li>;
        })}
      </ul>
      <Link className="rq-ghost" href={`/journey/findings?family=${draft.familyId ?? ""}`}>
        {t("backFindings")}
      </Link>
    </section>
  );
}
