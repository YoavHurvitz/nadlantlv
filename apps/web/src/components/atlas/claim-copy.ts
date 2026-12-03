import {
  renderConfidence,
  type ConfidenceKey,
  type ConfidenceLocale,
} from "@fj/research/confidence";

import type { StoryText } from "@/lib/family-types";

export function claimCopy(input: {
  confidence: ConfidenceKey;
  text: StoryText;
  correction: string | null;
  source: string;
  place: string;
  ui: ConfidenceLocale;
  storyLang: "he" | "en";
}): { label: string; report: string; film: string } {
  const claim =
    input.correction?.trim() ||
    (input.ui === "en" || (input.ui === "ru" && input.storyLang === "en")
      ? input.text.en
      : input.text.he);
  return renderConfidence({
    key: input.confidence,
    locale: input.ui,
    claim,
    source: input.source,
    detail: input.confidence === "probable" ? input.place : "",
  });
}

export function lineOf(text: StoryText, ui: ConfidenceLocale, storyLang: "he" | "en"): string {
  if (ui === "en" || (ui === "ru" && storyLang === "en")) return text.en;
  return text.he;
}
