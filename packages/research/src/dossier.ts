import type { Confidence } from "./familytree.ts";

/** A researched claim. `text` is bilingual; queries that found it must not have used a name without consent. */
export type DossierClaim = {
  id?: string;
  place: string;
  when?: string | null;
  text: { he: string; en: string };
  confidence: Confidence;
  sources: string[];
};

export type ImageCredit = {
  key: string;
  title: string;
  author: string;
  license: string;
  page: string;
  file?: string;
  width?: number;
  height?: number;
  /** Place this image may illustrate. Matching is local; the search query was place + year. */
  place?: string;
};
