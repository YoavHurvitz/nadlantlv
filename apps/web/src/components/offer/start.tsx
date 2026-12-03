"use client";

import { OliveBranch } from "@fj/design-system";
import { useTranslations } from "next-intl";

import { PackagePicker } from "@/components/offer/package-picker";
import { offerById, type OfferId } from "@/lib/offers";

const RELATIONS = ["grandmother", "grandfather", "mother", "father", "other"] as const;

export function OfferStep({
  value,
  onChange,
  onContinue,
}: {
  value: OfferId | undefined;
  onChange: (id: OfferId) => void;
  onContinue: () => void;
}) {
  const t = useTranslations("Offer");
  const selected = offerById(value).id;

  return (
    <section className="rq" data-screen="1.2">
      <p className="rq-kicker">{t("screen")}</p>
      <h1 className="rq-title">{t("title")}</h1>
      <PackagePicker value={selected} abroad={false} onChange={onChange} />
      <p className="rq-note">{t("later")}</p>
      <button type="button" className="rq-primary" onClick={onContinue}>
        {t("continue")}
      </button>
    </section>
  );
}

export function WhoStep({
  relation,
  occasion,
  surprise,
  onChange,
  onContinue,
}: {
  relation: string;
  occasion: string;
  surprise: boolean;
  onChange: (partial: { relation?: string; occasion?: string; surprise?: boolean }) => void;
  onContinue: () => void;
}) {
  const t = useTranslations("Offer");

  return (
    <form
      className="rq"
      data-screen="2.1"
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <OliveBranch className="offer-mark" size={72} />
      <h1 className="rq-title">{t("whoTitle")}</h1>
      <p className="rq-help">{t("whoBody")}</p>
      <div className="rq-row" role="group" aria-label={t("whoTitle")}>
        {RELATIONS.map((key) => (
          <button
            key={key}
            type="button"
            className="rq-chip"
            aria-pressed={relation === key}
            onClick={() => onChange({ relation: key })}
          >
            {t(`rel_${key}`)}
          </button>
        ))}
      </div>
      <label className="rq-label">
        <span>{t("whoWhen")}</span>
        <input
          className="rq-field"
          value={occasion}
          placeholder={t("whoWhenHint")}
          onChange={(event) => onChange({ occasion: event.target.value })}
        />
      </label>
      <label className="rq-check">
        <input
          type="checkbox"
          checked={surprise}
          onChange={(event) => onChange({ surprise: event.target.checked })}
        />
        <span>{t("whoSurprise")}</span>
      </label>
      <button className="rq-primary" type="submit">
        {t("whoNext")}
      </button>
    </form>
  );
}
