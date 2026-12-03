"use client";

/* eslint-disable @next/next/no-img-element -- brand-kit SVG marks, same as the atlas */

/**
 * Screens 2.2 and 2.3 inside the journey.
 * Names and places first, then how the road was made. Why they left can be skipped.
 * Russian copy still needs a native proofread.
 */

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { questionByKey, type QuestionLang, type RouteHints } from "@fj/research";

import { OfferStep, WhoStep } from "@/components/offer/start";
import { Link, useRouter } from "@/i18n/navigation";
import {
  answersForSave,
  blankAnswer,
  emptyDraft,
  upsertAnswer,
  writeDraft,
  yearOrNull,
  type JourneyDraft,
} from "@/lib/journey-draft";
import { offerById } from "@/lib/offers";

import { QuestionFields } from "./question-fields";
import { TreeUpload } from "./tree-upload";

import "@/styles/research.css";

function asLang(locale: string): QuestionLang {
  if (locale === "en" || locale === "ru") return locale;
  return "he";
}

export function JourneyForm({ familyId }: { familyId?: string | null }) {
  const t = useTranslations("Research");
  const locale = asLang(useLocale());
  const router = useRouter();
  const [step, setStep] = useState<"offer" | "who" | "names" | "tree" | "route" | "done">(
    familyId ? "done" : "offer",
  );
  const [draft, setDraft] = useState<JourneyDraft>(() => ({
    ...emptyDraft(locale),
    familyId: familyId ?? undefined,
  }));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const q1 = ensure(draft, "q1_name_and_state", locale);
  const q5 = ensure(draft, "q5_migrations", locale);

  function update(partial: Partial<JourneyDraft>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  async function submit() {
    setBusy(true);
    setError(null);
    const originYear = yearOrNull(draft.originYear);
    const q1Answer = q1.skipped
      ? {
          ...q1,
          placeId: draft.origin,
          stopId: draft.origin,
          year: q1.year ?? originYear,
          text: null,
          chips: [],
          lang: locale,
          personIds: ["p0"],
        }
      : {
          ...q1,
          placeId: q1.placeId?.trim() || draft.origin,
          stopId: draft.origin,
          year: q1.year ?? originYear,
          text: q1.text?.trim() || q1.placeId?.trim() || draft.origin,
          lang: locale,
          personIds: ["p0"],
        };
    const q5Answer = {
      ...q5,
      placeId: q5.placeId || draft.origin,
      stopId: q5.placeId || draft.origin,
      year: q5.year ?? originYear,
      lang: locale,
      personIds: ["p0"],
    };
    const answers = answersForSave([q1Answer, q5Answer]);
    const payload = {
      preferredLang: locale,
      familyId: draft.familyId,
      consentNameSearch: draft.consent,
      person: {
        given: draft.given,
        surname: draft.surname,
        birthYear: draft.birthYear || undefined,
      },
      places: [
        { place: draft.origin, year: draft.originYear || undefined, kind: "origin" as const },
        { place: draft.arrival, year: draft.arrivalYear || undefined, kind: "arrival" as const },
      ].filter((place) => place.place.trim()),
      answers,
      tree: draft.treeConfirmed ? draft.tree : undefined,
    };
    const response = await fetch("/api/journey", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const body = (await response.json().catch(() => null)) as {
      error?: string;
      familyId?: string;
    } | null;
    setBusy(false);
    if (!response.ok || !body?.familyId) {
      setError(body?.error ?? t("error"));
      return;
    }
    const next = { ...draft, lang: locale, familyId: body.familyId, answers };
    writeDraft(next);
    setDraft(next);
    setStep("done");
    router.replace(`/journey?family=${body.familyId}`);
  }

  if (step === "offer") {
    return (
      <OfferStep
        value={draft.offer}
        onChange={(offer) => update({ offer })}
        onContinue={() => {
          const next = { ...draft, offer: offerById(draft.offer).id };
          writeDraft(next);
          setDraft(next);
          setStep("who");
        }}
      />
    );
  }

  if (step === "who") {
    return (
      <WhoStep
        relation={draft.relation ?? ""}
        occasion={draft.occasion ?? ""}
        surprise={draft.surprise === true}
        onChange={(partial) => update(partial)}
        onContinue={() => {
          writeDraft(draft);
          setStep("names");
        }}
      />
    );
  }

  if (step === "names") {
    return (
      <form
        className="rq"
        data-screen="2.2"
        onSubmit={(event) => {
          event.preventDefault();
          setStep("tree");
        }}
      >
        <p className="rq-kicker">{t("screenNames")}</p>
        <h1 className="rq-title">{t("namesTitle")}</h1>
        <p className="rq-help">{t("namesBody")}</p>
        <label className="rq-label">
          <span>{t("given")}</span>
          <input
            className="rq-field"
            required
            value={draft.given}
            onChange={(event) => update({ given: event.target.value })}
          />
        </label>
        <label className="rq-label">
          <span>{t("surname")}</span>
          <input
            className="rq-field"
            value={draft.surname}
            onChange={(event) => update({ surname: event.target.value })}
          />
        </label>
        <label className="rq-label">
          <span>{t("birthYear")}</span>
          <input
            className="rq-field"
            inputMode="numeric"
            value={draft.birthYear}
            onChange={(event) => update({ birthYear: event.target.value })}
          />
        </label>
        <button className="rq-primary" type="submit">
          {t("next")}
        </button>
      </form>
    );
  }

  if (step === "tree") {
    return (
      <TreeUpload
        familyId={draft.familyId}
        given={draft.given}
        surname={draft.surname}
        onSkip={() => {
          const next = { ...draft, tree: null, treeConfirmed: false };
          writeDraft(next);
          setDraft(next);
          setStep("route");
        }}
        onConfirmed={(result) => {
          const next = applyHints(
            { ...draft, familyId: result.familyId, tree: result.tree, treeConfirmed: true },
            result.hints,
          );
          writeDraft(next);
          setDraft(next);
          setStep("route");
        }}
      />
    );
  }

  if (step === "done") {
    return (
      <section className="rq" data-screen="2.3">
        <h1 className="rq-title">{t("queuedTitle")}</h1>
        <p className="rq-help">{t("queuedBody")}</p>
        <img className="rq-mark" src="/brand/illustrations/states/processing.svg" alt="" />
        <div className="rq-crawl" aria-hidden="true">
          <svg viewBox="0 0 160 10">
            <path className="mk-process-route" d="M4 5 H156" pathLength="100" />
          </svg>
        </div>
        <div className="rq-links">
          <Link className="rq-primary" href={`/journey/findings?family=${draft.familyId ?? ""}`}>
            {t("toQuestions")}
          </Link>
          <Link className="rq-ghost" href={`/journey/invite?family=${draft.familyId ?? ""}`}>
            {t("toInvite")}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <form
      className="rq"
      data-screen="2.3"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <p className="rq-kicker">{t("screenRoute")}</p>
      <h1 className="rq-title">{t("routeTitle")}</h1>
      {draft.treeConfirmed ? <p className="rq-note">{t("treeKept")}</p> : null}
      <label className="rq-label">
        <span>{t("origin")}</span>
        <input
          className="rq-field"
          required
          value={draft.origin}
          onChange={(event) => update({ origin: event.target.value })}
        />
      </label>
      <label className="rq-label">
        <span>{t("originYear")}</span>
        <input
          className="rq-field"
          inputMode="numeric"
          value={draft.originYear}
          onChange={(event) => update({ originYear: event.target.value })}
        />
      </label>
      <label className="rq-label">
        <span>{t("arrival")}</span>
        <input
          className="rq-field"
          value={draft.arrival}
          onChange={(event) => update({ arrival: event.target.value })}
        />
      </label>
      <label className="rq-label">
        <span>{t("arrivalYear")}</span>
        <input
          className="rq-field"
          inputMode="numeric"
          value={draft.arrivalYear}
          onChange={(event) => update({ arrivalYear: event.target.value })}
        />
      </label>
      <QuestionFields
        question={questionByKey("q1_name_and_state")}
        lang={locale}
        answer={{ ...q1, placeId: q1.placeId || draft.origin }}
        onChange={(next) => update({ answers: upsertAnswer(draft.answers, next) })}
      />
      <QuestionFields
        question={questionByKey("q5_migrations")}
        lang={locale}
        answer={q5}
        onChange={(next) => update({ answers: upsertAnswer(draft.answers, next) })}
      />
      <label className="rq-check">
        <input
          type="checkbox"
          checked={draft.consent}
          onChange={(event) => update({ consent: event.target.checked })}
        />
        <span>{t("consent")}</span>
      </label>
      {error ? <p className="rq-error">{error}</p> : null}
      <button className="rq-primary" type="submit" disabled={busy}>
        {t("saveRoute")}
      </button>
    </form>
  );
}

function applyHints(draft: JourneyDraft, hints: RouteHints): JourneyDraft {
  return {
    ...draft,
    origin: draft.origin || hints.origin,
    originYear: draft.originYear || hints.originYear,
    arrival: draft.arrival || hints.arrival,
    arrivalYear: draft.arrivalYear || hints.arrivalYear,
    birthYear: draft.birthYear || (hints.matched ? hints.birthYear : draft.birthYear),
    surname: draft.surname || (hints.matched ? hints.surname : draft.surname),
  };
}

function ensure(
  draft: JourneyDraft,
  key: "q1_name_and_state" | "q5_migrations",
  lang: QuestionLang,
) {
  return (
    draft.answers.find((answer) => answer.questionKey === key) ??
    blankAnswer(key, lang, "buyer", draft.origin || null, yearOrNull(draft.originYear))
  );
}
