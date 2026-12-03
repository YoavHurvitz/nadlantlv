/**
 * Dossier types for a place-and-year research pass.
 * Adapted from family-migration-story `references/data-formats.md` (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 *
 * Queries that found a claim must not have used a person's name without consent.
 * `people` holds local ids only and is never copied into an external query.
 */
import type { Confidence } from "./familytree.ts";

export type DossierClaim = {
  id?: string;
  place: string;
  when?: string | null;
  /** scholarship, archive, heritage, place, oral, gap */
  topic?: string;
  text: { he: string; en: string };
  confidence: Confidence;
  sources: string[];
  /** Local person ids. Never put these into a search query. */
  people?: string[];
  /** Local journey-stop id. Not sent on a research query. */
  stopId?: string | null;
  /** One of the ten question keys, when the claim came from a family answer. */
  questionKey?: string;
  /**
   * Sensitive claims stay out of the film until someone turns this on.
   * Omitted means the usual confidence rule applies.
   */
  includeInFilm?: boolean;
};

/** A dated event on the world spine. It is context, not proof that an ancestor was present. */
export type WorldEvent = {
  date: string;
  scope: "world" | "country" | "region";
  text: { he: string; en: string };
  sources: string[];
};

export type DossierPlace = {
  place: string;
  qid: string | null;
  label: string | null;
  coords: [number, number] | null;
  names: Record<string, string>;
  window: [number, number] | null;
  roles: string[];
  /** Local person ids. */
  personIds: string[];
};

/** What `build_story` writes after the research step. */
export type ResearchDossier = {
  places: DossierPlace[];
  claims: DossierClaim[];
  world: WorldEvent[];
  images: ImageCredit[];
  openQuestions: string[];
  queries: string[];
  warnings: string[];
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
