/**
 * Customer-facing prices from Noa's UX spec, approved 3 Dec 2026.
 * Film ₪299. Film plus a printed 24-page cloth album with a QR to the film ₪599.
 * Shipping in Israel is included in the album. Heirloom ₪899 is not offered.
 * There is no approved price for shipping outside Israel.
 */

export const OFFER_IDS = ["film", "album"] as const;

export type OfferId = (typeof OFFER_IDS)[number];

export type Offer = {
  id: OfferId;
  shekel: 299 | 599;
  /** Printed pages. The film-only offer has none. */
  pages: number | null;
  shippingIsraelIncluded: boolean;
};

export const OFFERS: readonly Offer[] = [
  { id: "film", shekel: 299, pages: null, shippingIsraelIncluded: false },
  { id: "album", shekel: 599, pages: 24, shippingIsraelIncluded: true },
];

/** Spec: if nobody picks, the album stays selected and can be removed at the summary. */
export const DEFAULT_OFFER_ID: OfferId = "album";

export function offerById(id: string | undefined | null): Offer {
  return OFFERS.find((offer) => offer.id === id) ?? OFFERS[1]!;
}

export function isOfferId(id: string | undefined | null): id is OfferId {
  return id === "film" || id === "album";
}
