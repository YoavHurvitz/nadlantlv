"use client";

/* eslint-disable @next/next/no-img-element -- brand-kit SVG marks, same as the atlas */

/**
 * Screen 5.3, opened by the person the buyer invited.
 * One question at a time. Skip is always there. Nothing is sent to WhatsApp from here.
 * Russian copy still needs a native proofread.
 */

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  copyFor,
  grandmaPrompts,
  isQuestionKey,
  questionByKey,
  type FamilyAnswer,
  type QuestionLang,
} from "@fj/research";

import { answersForSave, blankAnswer } from "@/lib/journey-draft";

import { QuestionFields } from "./question-fields";

import "@/styles/research.css";

function asLang(locale: string): QuestionLang {
  if (locale === "en" || locale === "ru") return locale;
  return "he";
}

export function TellFlow({ familyId }: { familyId: string | null }) {
  const t = useTranslations("Research");
  const lang = asLang(useLocale());
  const prompts = grandmaPrompts();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<FamilyAnswer[]>([]);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const prompt = prompts[index];

  if (!familyId) {
    return (
      <section className="rq rq-tell" data-screen="5.3">
        <h1 className="rq-title">{t("tellTitle")}</h1>
        <p className="rq-help">{t("tellMissing")}</p>
      </section>
    );
  }

  if (!prompt || done) {
    return (
      <section className="rq rq-tell" data-screen="5.3">
        <img className="rq-mark" src="/brand/illustrations/states/success.svg" alt="" />
        <h1 className="rq-title">{t("tellThanks")}</h1>
        <p className="rq-help">{t("tellThanksBody")}</p>
      </section>
    );
  }

  const key = prompt.key;
  const current =
    answers.find((answer) => answer.questionKey === key) ??
    blankAnswer(key, lang, "grandparent", null, null);

  async function next(answer: FamilyAnswer) {
    const merged = answers.filter((item) => item.questionKey !== answer.questionKey).concat(answer);
    setAnswers(merged);
    if (index < prompts.length - 1) {
      setIndex(index + 1);
      return;
    }
    if (!familyId) return;
    const response = await fetch("/api/journey/answers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ familyId, answers: answersForSave(merged) }),
    });
    if (!response.ok) {
      setError(t("error"));
      return;
    }
    setDone(true);
  }

  return (
    <section className="rq rq-tell" data-screen="5.3" lang={lang}>
      <p className="rq-kicker">
        {index + 1} / {prompts.length}
      </p>
      <h1 className="rq-title">{t("tellTitle")}</h1>
      {isQuestionKey(key) ? (
        <QuestionFields
          question={questionByKey(key)}
          lang={lang}
          answer={current}
          onChange={(nextAnswer) =>
            setAnswers(
              answers
                .filter((item) => item.questionKey !== key)
                .concat({ ...nextAnswer, source: "grandparent", lang }),
            )
          }
        />
      ) : (
        <fieldset className="rq-card">
          <legend className="rq-q">{copyFor(prompt, lang).q}</legend>
          <p className="rq-help">{copyFor(prompt, lang).helper}</p>
          <textarea
            className="rq-field"
            value={current.text ?? ""}
            placeholder={copyFor(prompt, lang).placeholder}
            onChange={(event) =>
              setAnswers(
                answers
                  .filter((item) => item.questionKey !== key)
                  .concat({ ...current, text: event.target.value }),
              )
            }
          />
          <button
            type="button"
            className="rq-primary"
            onClick={() => void next({ ...current, skipped: false })}
          >
            {t("next")}
          </button>
          <button
            type="button"
            className="rq-skip"
            onClick={() => void next({ ...current, skipped: true, text: null, chips: [] })}
          >
            {t("skip")}
          </button>
        </fieldset>
      )}
      {isQuestionKey(key) ? (
        <button type="button" className="rq-primary" onClick={() => void next(current)}>
          {t("next")}
        </button>
      ) : null}
      {error ? <p className="rq-error">{error}</p> : null}
    </section>
  );
}
