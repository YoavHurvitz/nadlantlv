/**
 * Confidence wording for the map (3.3) and the research report (7.3).
 * The strings are Noa's §10 `confidence_levels`, copied from the 3 Dec 2026 spec.
 * Russian copy is in the JSON with `needs_native_review: true` and is not a substitute
 * for a native pass. Four levels only: documented, probable, tradition, speculative.
 *
 * Another intake screen can import this module. It does not ask the ten questions.
 */
import levels from "./confidence.json" with { type: "json" };

export type ConfidenceKey = "documented" | "probable" | "tradition" | "speculative";

export type ConfidenceLocale = "he" | "en" | "ru";

export type ConfidenceCopy = {
  label: string;
  report_template: string;
  film_caption: string;
  needs_native_review?: boolean;
};

export type ConfidenceVisual = {
  route: string;
  pin: string;
  badge: string;
  tokens: string[];
};

export type ConfidenceLevel = {
  key: ConfidenceKey;
  he: ConfidenceCopy;
  ru: ConfidenceCopy;
  en: ConfidenceCopy;
  report_template: string;
  film_caption: string;
  visual: ConfidenceVisual;
};

/** Topics the report keeps out of the film until someone asks to include them. */
export const SENSITIVE_TOPICS = [
  "wars_and_violence",
  "disasters_and_disease",
  "other_side_of_mirror",
] as const;

export type SensitiveTopic = (typeof SENSITIVE_TOPICS)[number];

export const confidenceLevels = levels.confidence_levels as readonly ConfidenceLevel[];

const BY_KEY = Object.fromEntries(confidenceLevels.map((level) => [level.key, level])) as Record<
  ConfidenceKey,
  ConfidenceLevel
>;

export function confidenceLevel(key: ConfidenceKey): ConfidenceLevel {
  return BY_KEY[key];
}

export function confidenceCopy(key: ConfidenceKey, locale: ConfidenceLocale): ConfidenceCopy {
  return confidenceLevel(key)[locale];
}

export function defaultIncludeInFilm(topic: string | null | undefined): boolean {
  if (!topic) return true;
  return !(SENSITIVE_TOPICS as readonly string[]).includes(topic);
}

export type ConfidenceSentence = {
  label: string;
  report: string;
  film: string;
  tokens: readonly string[];
};

/**
 * Fill the spec templates. A documented film line is the claim itself, with no hedge.
 * An empty detail drops the "records point to" clause instead of leaving a hole.
 * A claim with no source should not be passed in: the report does not show an unsourced claim.
 */
export function renderConfidence(input: {
  key: ConfidenceKey;
  locale: ConfidenceLocale;
  claim: string;
  source?: string;
  detail?: string;
  documentedFollow?: string;
}): ConfidenceSentence {
  const level = confidenceLevel(input.key);
  const copy = level[input.locale];
  const claim = clause(input.claim);
  const source = clause(input.source ?? "");
  const detail = clause(input.detail ?? "");
  const report = tidy(
    fill(reportTemplate(copy.report_template, detail, source), claim, source, detail),
  );
  const film =
    input.key === "documented"
      ? finish(claim)
      : tidy(fill(filmTemplate(copy.film_caption), claim, source, detail));
  const follow = clause(input.documentedFollow ?? "");
  const withFollow =
    input.key === "tradition" && follow
      ? `${report} ${renderConfidence({ ...input, key: "documented", claim: follow, documentedFollow: undefined }).report}`
      : report;
  return {
    label: copy.label,
    report: withFollow,
    film,
    tokens: level.visual.tokens,
  };
}

export function sourceLabel(source: string): string {
  const trimmed = source.trim();
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return trimmed.replace(/\s+/g, " ").slice(0, 80);
  }
}

function reportTemplate(template: string, detail: string, source: string): string {
  let text = template
    .replace(/\s*\[משפט מתועד נפרד, אם יש\.\]/g, "")
    .replace(/\s*\[A separate documented sentence, if any\.\]/g, "")
    .replace(/\s*\[Отдельное задокументированное предложение, если есть\.\]/g, "");
  if (!detail) {
    text = text
      .replace(/\s*הרישומים מצביעים על \[פרט\],\s*/g, " ")
      .replace(/\s*The records point to \[detail\],\s*/g, " ")
      .replace(/\s*Сведения указывают на \[деталь\],\s*/g, " ");
  }
  if (!source) {
    text = text
      .replace(/,?\s*על פי \[מקור\]/g, "")
      .replace(/,?\s*according to \[source\]/gi, "")
      .replace(/,?\s*согласно \[источнику\]/gi, "");
  }
  return text;
}

function filmTemplate(template: string): string {
  const first = template.split(" / ")[0] ?? template;
  return first
    .replace(/\s*אם אי אפשר לגדר בכבוד[\s\S]*$/, "")
    .replace(/\s*If it cannot be hedged[\s\S]*$/, "")
    .replace(/\s*Если нельзя сказать[\s\S]*$/, "");
}

function fill(template: string, claim: string, source: string, detail: string): string {
  const pairs: [string, string][] = [
    ["[טענה]", claim],
    ["[claim]", claim],
    ["[утверждение]", claim],
    ["[מקור]", source],
    ["[source]", source],
    ["[источнику]", source],
    ["[источник]", source],
    ["[פרט]", detail],
    ["[detail]", detail],
    ["[деталь]", detail],
  ];
  let text = template;
  for (const [token, value] of pairs) text = text.replaceAll(token, value);
  return text;
}

function clause(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.。]+$/g, "");
}

function finish(value: string): string {
  const clean = clause(value);
  return clean ? `${clean}.` : "";
}

function tidy(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .replace(/\s+([.,])/g, "$1")
    .trim();
}
