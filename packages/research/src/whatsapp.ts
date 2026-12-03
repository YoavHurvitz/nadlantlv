/**
 * A WhatsApp invite the buyer sends themselves.
 * This module only builds a wa.me link and the text that fills it.
 * It does not call WhatsApp, and nothing here is sent from a server.
 *
 * Russian lines need a native-speaker proofread (RU_NEEDS_NATIVE_REVIEW).
 */
import {
  ORAL_HISTORY_KEY,
  RU_NEEDS_NATIVE_REVIEW,
  copyFor,
  grandmaPrompts,
  type QuestionLang,
} from "./questions.ts";

const INTRO: Record<QuestionLang, string> = {
  he: "חמש שאלות קצרות, בלי חובה לענות. אפשר לדלג על כל אחת.",
  en: "Five short questions. None of them is required. Any one can be skipped.",
  ru: "Пять коротких вопросов. Отвечать не обязательно. Любой можно пропустить.",
};

export type WhatsAppInvite = {
  /** https://wa.me link. Opening it is the buyer's own send. */
  url: string;
  text: string;
  /** True when the Russian wording is still waiting on a native proofread. */
  ruNeedsNativeReview: boolean;
};

export function whatsAppInvite(input: {
  lang: QuestionLang;
  /** Digits the buyer typed. Empty means they choose the chat themselves. */
  phone?: string | null;
  /** Page on this site the buyer may paste. We do not open it for them. */
  tellUrl?: string | null;
  place?: string | null;
}): WhatsAppInvite {
  const lang = input.lang;
  const lines = [INTRO[lang]];
  const place = input.place?.trim();
  if (place && !looksLikeSentence(place)) {
    lines.push(place);
  }
  for (const prompt of grandmaPrompts()) {
    lines.push(copyFor(prompt, lang).q);
  }
  const tellUrl = safeTellUrl(input.tellUrl);
  if (tellUrl) lines.push(tellUrl);
  const text = lines.join("\n\n");
  const digits = (input.phone ?? "").replace(/\D/g, "");
  const phone = digits.length >= 8 && digits.length <= 15 ? digits : "";
  const url = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
  return {
    url,
    text,
    ruNeedsNativeReview: lang === "ru" && RU_NEEDS_NATIVE_REVIEW,
  };
}

function looksLikeSentence(value: string): boolean {
  return value.length > 80;
}

function safeTellUrl(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** The fifth prompt is the suitcase, and it is not a research question. */
export function inviteIncludesSuitcase(): boolean {
  return grandmaPrompts().some((prompt) => prompt.key === ORAL_HISTORY_KEY);
}
