"use client";

import { useLocale, useTranslations } from "next-intl";
import type { QuestionLang } from "@fj/research";

import { PackagePicker } from "@/components/offer/package-picker";
import { RouteThumb } from "@/components/route/route-thumb";
import {
  emptyDraft,
  readDraft,
  useJourneyDraft,
  writeDraft,
  type JourneyDraft,
} from "@/lib/journey-draft";
import { offerById, type OfferId } from "@/lib/offers";

import "@/styles/research.css";

/**
 * Screen 10.1. Prices and a summary, with no card form and no charge.
 * The order stays in this browser until payment is wired.
 */
export function Checkout({ familyId }: { familyId: string | null }) {
  const t = useTranslations("Offer");
  const locale = asLang(useLocale());
  const stored = useJourneyDraft();
  const draft = withFamily(stored, familyId, locale);
  const abroad = draft.abroad === true;
  const offer = abroad ? offerById("film") : offerById(draft.offer);

  function commit(partial: Partial<JourneyDraft>) {
    const base = readDraft() ?? draft;
    writeDraft({ ...base, ...partial, familyId: familyId ?? base.familyId });
  }

  function choose(id: OfferId) {
    if (abroad && id === "album") return;
    commit({ offer: id });
  }

  function save() {
    commit({
      offer: offer.id,
      orderSavedAt: new Date().toISOString(),
    });
  }

  return (
    <section className="rq" data-screen="10.1">
      <p className="rq-kicker">{t("screen")}</p>
      <h1 className="rq-title">{t("summaryTitle")}</h1>
      <RouteThumb />
      <p className="rq-help">{t("summaryBody")}</p>
      <p className="rq-note">{t("noChargeNow")}</p>
      <p className="rq-note">{t("payClosed")}</p>
      <p className="rq-note">{t("noCard")}</p>
      <PackagePicker value={offer.id} abroad={abroad} onChange={choose} />
      <p className="offer-line" data-testid="offer-line">
        {offer.id === "film"
          ? t("filmLine", { amount: offer.shekel })
          : t("albumLine", { amount: offer.shekel })}
      </p>
      <p className="rq-note">{t("noExtras")}</p>
      <p className="rq-note">{t("later")}</p>
      {offer.id === "album" ? (
        <label className="rq-label">
          <span>{t("address")}</span>
          <textarea
            className="rq-field"
            value={draft.address ?? ""}
            placeholder={t("addressHint")}
            onChange={(event) => commit({ address: event.target.value })}
          />
        </label>
      ) : null}
      <label className="rq-check">
        <input
          type="checkbox"
          checked={abroad}
          onChange={(event) => {
            const next = event.target.checked;
            commit({ abroad: next, offer: next ? "film" : "album" });
          }}
        />
        <span>{t("abroad")}</span>
      </label>
      {abroad ? (
        <p className="offer-gap" data-price-gap="shipping-abroad">
          {t("abroadGap")}
        </p>
      ) : null}
      <button type="button" className="rq-primary" onClick={save}>
        {t("save")}
      </button>
      {draft.orderSavedAt ? <p className="rq-note">{t("saved")}</p> : null}
    </section>
  );
}

function asLang(locale: string): QuestionLang {
  if (locale === "en" || locale === "ru") return locale;
  return "he";
}

function withFamily(
  stored: JourneyDraft | null,
  familyId: string | null,
  lang: QuestionLang,
): JourneyDraft {
  const base = stored ?? emptyDraft(lang);
  if (!familyId) return base;
  return { ...base, familyId };
}
