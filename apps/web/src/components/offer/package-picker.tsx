"use client";

import { PhotoFrameMark, StateKeepsakeBox, Card } from "@fj/design-system";
import { useTranslations } from "next-intl";

import { OFFERS, type OfferId } from "@/lib/offers";

import "@/styles/research.css";

export function PackagePicker({
  value,
  abroad,
  onChange,
}: {
  value: OfferId;
  abroad: boolean;
  onChange: (id: OfferId) => void;
}) {
  const t = useTranslations("Offer");

  return (
    <div className="offer-grid">
      {OFFERS.map((offer) => {
        const locked = abroad && offer.id === "album";
        const selected = value === offer.id;
        const title = offer.id === "film" ? t("filmTitle") : t("albumTitle");
        const body = offer.id === "film" ? t("filmBody") : t("albumBody");
        return (
          <Card
            key={offer.id}
            selected={selected}
            rule={selected ? "double" : "single"}
            interactive={!locked}
            className={locked ? "is-locked" : undefined}
            role="button"
            tabIndex={locked ? -1 : 0}
            aria-pressed={selected}
            aria-disabled={locked || undefined}
            data-offer={offer.id}
            media={
              offer.id === "film" ? (
                <PhotoFrameMark className="offer-mark" size={88} />
              ) : (
                <StateKeepsakeBox className="offer-mark" size={88} />
              )
            }
            title={title}
            onClick={() => {
              if (!locked) onChange(offer.id);
            }}
            onKeyDown={(event) => {
              if (locked) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onChange(offer.id);
              }
            }}
          >
            <p className="offer-price">{t("price", { amount: offer.shekel })}</p>
            <p>{body}</p>
          </Card>
        );
      })}
    </div>
  );
}
