"use client";

/* eslint-disable @next/next/no-img-element -- brand-kit SVG marks, same as the atlas */

/**
 * Screen 5.1. The link is wa.me. The buyer sends it. This page does not.
 * The suitcase question stays oral history. Russian text needs a native proofread.
 */

import { useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { copyFor, grandmaPrompts, whatsAppInvite, type QuestionLang } from "@fj/research";

import { Link } from "@/i18n/navigation";
import { useJourneyDraft } from "@/lib/journey-draft";

import "@/styles/research.css";

function asLang(locale: string): QuestionLang {
  if (locale === "en" || locale === "ru") return locale;
  return "he";
}

export function InviteCard({ familyId }: { familyId: string | null }) {
  const t = useTranslations("Research");
  const lang = asLang(useLocale());
  const locale = useLocale();
  const [phone, setPhone] = useState("");
  const [copied, setCopied] = useState(false);
  const draft = useJourneyDraft();
  const surprise = draft?.surprise === true;
  const place = draft?.origin ?? "";
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "",
  );
  const tellUrl = familyId && origin ? `${origin}/${locale}/journey/tell?family=${familyId}` : null;

  const invite = whatsAppInvite({
    lang,
    phone,
    tellUrl,
    place,
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(invite.text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="rq" data-screen="5.1">
      <p className="rq-kicker">{t("screenInvite")}</p>
      <h1 className="rq-title">{t("inviteTitle")}</h1>
      <p className="rq-help">{t("inviteBody")}</p>
      <img className="rq-mark" src="/brand/illustrations/objects/suitcase.svg" alt="" />
      <ol>
        {grandmaPrompts().map((prompt, index) => (
          <li key={prompt.key}>
            {index + 1}. {copyFor(prompt, lang).q}
          </li>
        ))}
      </ol>
      {surprise ? <p className="rq-note">{t("surpriseNote")}</p> : null}
      {surprise ? null : (
        <label className="rq-label">
          <span>{t("phone")}</span>
          <input
            className="rq-field"
            inputMode="tel"
            value={phone}
            placeholder={t("phoneHint")}
            onChange={(event) => setPhone(event.target.value)}
          />
        </label>
      )}
      {surprise ? null : (
        <a className="rq-primary" href={invite.url} target="_blank" rel="noopener noreferrer">
          {t("openWhatsApp")}
        </a>
      )}
      <button type="button" className="rq-ghost" onClick={() => void copy()}>
        {copied ? t("copied") : t("copyText")}
      </button>
      <p className="rq-note">{t("youSend")}</p>
      {familyId ? (
        <Link className="rq-ghost" href={`/journey/tell?family=${familyId}`}>
          {t("tellPage")}
        </Link>
      ) : (
        <p className="rq-note">{t("saveFirst")}</p>
      )}
      <Link
        className={surprise ? "rq-primary" : "rq-ghost"}
        href={`/journey/map?family=${familyId ?? ""}`}
      >
        {t("toMap")}
      </Link>
    </section>
  );
}
