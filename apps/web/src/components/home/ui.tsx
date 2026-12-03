import type { CSSProperties, ReactNode } from "react";

import { OFFERS, type Offer } from "@/lib/offers";

export function delay(index: number): CSSProperties {
  return { "--i": String(index) } as CSSProperties;
}

export function DraftTag({ children }: { children: ReactNode }) {
  return <span className="draft-tag">{children}</span>;
}

export function ExampleTag({ children }: { children: ReactNode }) {
  return <span className="example-tag">{children}</span>;
}

export function homeOffers(): { film: Offer; album: Offer; pages: number } {
  const film = OFFERS.find((offer) => offer.id === "film");
  const album = OFFERS.find((offer) => offer.id === "album");
  if (!film || !album || album.pages == null) {
    throw new Error("Homepage offers are missing a film price, an album price, or a page count");
  }
  return { film, album, pages: album.pages };
}

export function shekel(amount: number): string {
  return `₪${amount}`;
}
