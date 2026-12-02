/**
 * Subtitle check from family-migration-story `asr_check.py`.
 * The original ran faster-whisper locally. This keeps the text comparison so a
 * transcript (from the provider, or from a whisper run the operator already did)
 * can be scored against the script. The model is not bundled.
 *
 * Provider word timestamps are the default timing source. Use this only as a check.
 */

const NUMBER_WORDS: Record<string, string[]> = {
  he: "אפס אחת אחד שתיים שניים שלוש שלושה ארבע ארבעה חמש חמישה שש ששה שבע שבעה שמונה תשע תשעה עשר עשרה עשרים שלושים ארבעים חמישים שישים שבעים שמונים תשעים מאה אלף".split(
    " ",
  ),
  en: "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million".split(
    " ",
  ),
  ru: "ноль один два три четыре пять шесть семь восемь девять десять двадцать тридцать сорок пятьдесят сто тысяча".split(
    " ",
  ),
};

export function normalizeLine(text: string, lang: "he" | "en" | "ru"): string {
  const numberWords = new Set(NUMBER_WORDS[lang] ?? []);
  const cleaned = text
    .toLocaleLowerCase(lang === "he" ? "he" : lang === "ru" ? "ru" : "en")
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ");
  const words: string[] = [];
  for (const word of cleaned.split(/\s+/)) {
    if (!word) continue;
    if (/[0-9]/.test(word) || numberWords.has(word)) continue;
    words.push(word);
  }
  return words.join(" ");
}

function lcsLength(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  let prev = new Array<number>(cols).fill(0);
  let curr = new Array<number>(cols).fill(0);
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      curr[j] = a[i - 1] === b[j - 1] ? prev[j - 1]! + 1 : Math.max(prev[j]!, curr[j - 1]!);
    }
    [prev, curr] = [curr, prev];
    curr.fill(0);
  }
  return prev[cols - 1]!;
}

/** 1 is an exact match after normalization. Same ratio shape as difflib.SequenceMatcher. */
export function asrDrift(script: string, heard: string, lang: "he" | "en" | "ru"): number {
  const a = normalizeLine(script, lang);
  const b = normalizeLine(heard, lang);
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  const matches = lcsLength(a, b);
  return (2 * matches) / (a.length + b.length);
}

export function flagDrift(
  lines: { id: string; text: string; heard: string }[],
  lang: "he" | "en" | "ru",
  minimum = 0.86,
): { id: string; score: number }[] {
  return lines
    .map((line) => ({ id: line.id, score: asrDrift(line.text, line.heard, lang) }))
    .filter((line) => line.score < minimum);
}
