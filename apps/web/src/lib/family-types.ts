import type { ConfidenceKey } from "@fj/research";

export type StoryText = { he: string; en: string };

export type FamilySource = {
  href: string | null;
  label: string;
  page: string | null;
};

export type FamilyStop = {
  id: string;
  sectionId: string;
  /** The name the family used. The pin keeps this, in every interface language. */
  name: { he: string; en: string; ru: string };
  familyLabel: string;
  /** Current or official name, when it is not the family's word. */
  today: string | null;
  lng: number;
  lat: number;
  year: number | null;
  kind: "origin" | "waypoint" | "destination";
  skyline: string;
  location: "probable";
};

export type FamilyUnplaced = {
  place: string;
  year: number | null;
  sectionId: string;
  skyline: "skyline-generic.svg";
};

export type FamilyClaimView = {
  id: string;
  place: string;
  sectionId: string;
  /** Question topic when the claim maps to one. Scholarship stays null. */
  topic: string | null;
  confidence: ConfidenceKey;
  text: StoryText;
  sources: FamilySource[];
  sensitive: boolean;
  oral: boolean;
  includeInFilm: boolean;
  correction: string | null;
};

export type FamilyImageView = {
  key: string;
  title: string;
  author: string;
  license: string;
  page: string;
  file: string | null;
  width: number | null;
  height: number | null;
  place: string | null;
  sectionId: string;
};

export type FamilyChapterView = {
  id: string;
  sectionId: string;
  place: string | null;
  year: number | null;
  yearsLabel: string;
  title: StoryText;
  lines: StoryText[];
  card: { kick: StoryText; title: StoryText; sub: string } | null;
  confidence: ConfidenceKey;
  includeInFilm: boolean;
};

export type FamilyWorldView = {
  id: string;
  date: string;
  text: StoryText;
  sources: FamilySource[];
  sensitive: boolean;
  includeInFilm: boolean;
};

export type FamilyView = {
  familyId: string;
  status: "queued" | "running" | "succeeded" | "failed";
  progress: { done: number; total: number; place: string | null };
  storyLang: "he" | "en";
  consultedAt: string;
  person: { he: string; en: string; ru: string };
  bend: number;
  route: [number, number][];
  routePath: { d: string; viewBox: string } | null;
  stops: FamilyStop[];
  unplaced: FamilyUnplaced[];
  chapters: FamilyChapterView[];
  claims: FamilyClaimView[];
  images: FamilyImageView[];
  world: FamilyWorldView[];
  openQuestions: { id: string; text: StoryText }[];
  sources: { href: string | null; label: string }[];
};

export function stopSectionId(place: string): string {
  const slug = place
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
  return `stop-${slug || "place"}`;
}
