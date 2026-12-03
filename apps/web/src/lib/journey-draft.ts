"use client";

/**
 * The journey draft stays in this browser until the family saves it.
 * Russian question text is the spec copy and still needs a native proofread.
 */
import { useSyncExternalStore } from "react";
import type { FamilyAnswer, FamilyTree, QuestionLang } from "@fj/research";
import { isQuestionKey, questionByKey } from "@fj/research";

import { isOfferId, type OfferId } from "@/lib/offers";

export const DRAFT_KEY = "fj-journey-draft";

export type JourneyDraft = {
  familyId?: string;
  given: string;
  surname: string;
  birthYear: string;
  origin: string;
  originYear: string;
  arrival: string;
  arrivalYear: string;
  consent: boolean;
  lang: QuestionLang;
  answers: FamilyAnswer[];
  /** Confirmed family tree. Absent until the buyer confirms screen 2.25. */
  tree?: FamilyTree | null;
  treeConfirmed?: boolean;
  /** Screen 1.2. Defaults to the album when missing. */
  offer?: OfferId;
  /** Screen 2.1. A relation, not a name sent to search. */
  relation?: string;
  occasion?: string;
  surprise?: boolean;
  /** Screen 10.1. Kept in this browser. Never a card number. */
  address?: string;
  abroad?: boolean;
  orderSavedAt?: string | null;
};

export function emptyDraft(lang: QuestionLang): JourneyDraft {
  return {
    given: "",
    surname: "",
    birthYear: "",
    origin: "",
    originYear: "",
    arrival: "",
    arrivalYear: "",
    consent: false,
    lang,
    answers: [],
    tree: null,
    treeConfirmed: false,
  };
}

const listeners = new Set<() => void>();

/** useSyncExternalStore requires the same snapshot object until the draft changes. */
let cachedRaw: string | null = null;
let cachedDraft: JourneyDraft | null = null;

export function readDraft(): JourneyDraft | null {
  if (typeof window === "undefined") return cachedDraft;
  const raw = window.sessionStorage.getItem(DRAFT_KEY);
  if (raw === cachedRaw) return cachedDraft;
  cachedRaw = raw;
  if (!raw) {
    cachedDraft = null;
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as JourneyDraft;
    if (!parsed || !Array.isArray(parsed.answers)) {
      cachedDraft = null;
    } else {
      cachedDraft = {
        ...parsed,
        offer: isOfferId(parsed.offer) ? parsed.offer : undefined,
        consent: parsed.consent === true,
      };
    }
  } catch {
    cachedDraft = null;
  }
  return cachedDraft;
}

export function writeDraft(draft: JourneyDraft): void {
  const raw = JSON.stringify(draft);
  cachedRaw = raw;
  cachedDraft = draft;
  window.sessionStorage.setItem(DRAFT_KEY, raw);
  for (const listener of listeners) listener();
}

export function useJourneyDraft(): JourneyDraft | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    readDraft,
    () => null,
  );
}

export function blankAnswer(
  key: FamilyAnswer["questionKey"],
  lang: QuestionLang,
  source: FamilyAnswer["source"],
  placeId: string | null,
  year: number | null,
): FamilyAnswer {
  const sensitive = isQuestionKey(key) && questionByKey(key).sensitive === true;
  return {
    id: `pending-${source}-${key}`,
    questionKey: key,
    personIds: ["p0"],
    stopId: placeId,
    placeId,
    text: null,
    chips: [],
    skipped: sensitive,
    lang,
    source,
    createdAt: new Date().toISOString(),
    includeInFilm: sensitive ? false : undefined,
    year,
  };
}

export function upsertAnswer(answers: FamilyAnswer[], next: FamilyAnswer): FamilyAnswer[] {
  const index = answers.findIndex(
    (answer) => answer.questionKey === next.questionKey && answer.source === next.source,
  );
  if (index < 0) return [...answers, next];
  const copy = answers.slice();
  copy[index] = { ...next, id: answers[index]!.id };
  return copy;
}

/** Drop empty optional rows. A skip carries no sentence. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function answersForSave(answers: FamilyAnswer[]): FamilyAnswer[] {
  return answers
    .map((answer) => {
      const text = answer.text?.trim() || null;
      const chips = (answer.chips ?? []).map((chip) => chip.trim()).filter(Boolean);
      const id = UUID.test(answer.id) ? answer.id : crypto.randomUUID();
      if (answer.skipped) {
        return { ...answer, id, text: null, chips: [], includeInFilm: answer.includeInFilm };
      }
      return { ...answer, id, text, chips };
    })
    .filter(
      (answer) =>
        answer.skipped ||
        answer.text ||
        (answer.chips ?? []).length ||
        answer.audioAsset ||
        answer.photoAsset,
    );
}

export function yearOrNull(value: string): number | null {
  if (!/^\d{4}$/.test(value)) return null;
  const year = Number(value);
  if (year < 1700 || year > 2100) return null;
  return year;
}

export function treeFromDraft(draft: JourneyDraft): FamilyTree {
  if (draft.treeConfirmed && draft.tree && draft.tree.people.length > 0) return draft.tree;
  const originYear = yearOrNull(draft.originYear);
  return {
    subject: "p0",
    source: { type: "user journey form", file: null, imported: null },
    people: [
      {
        id: "p0",
        given: draft.given || "p0",
        surname: draft.surname || null,
        birth: {
          date: yearOrNull(draft.birthYear)?.toString() ?? originYear?.toString() ?? null,
          place: draft.origin || null,
        },
        living: true,
        residences: draft.arrival
          ? [
              {
                type: "arrival",
                place: draft.arrival,
                date: yearOrNull(draft.arrivalYear)?.toString() ?? null,
              },
            ]
          : [],
      },
    ],
    answers: draft.answers,
  };
}

export function skylineForPlace(place: string): string {
  const key = place.toLocaleLowerCase();
  if (/חרקוב|kharkiv|kharkov|харьков/.test(key)) return "skyline-kharkiv.svg";
  if (/אשדוד|ashdod|ашдод/.test(key)) return "skyline-ashdod.svg";
  if (/אודסה|odesa|odessa|одесса/.test(key)) return "skyline-odesa.svg";
  if (/ורשה|warsaw|варшава/.test(key)) return "skyline-warsaw.svg";
  if (/מוסקבה|moscow|москва/.test(key)) return "skyline-moscow.svg";
  if (/מינסק|minsk|минск/.test(key)) return "skyline-minsk.svg";
  if (/חיפה|haifa|хайфа/.test(key)) return "skyline-haifa.svg";
  if (/ירושלים|jerusalem|иерусалим/.test(key)) return "skyline-jerusalem.svg";
  if (/תל אביב|tel aviv|тель-авив/.test(key)) return "skyline-tel-aviv.svg";
  if (/בגדאד|baghdad|багдад/.test(key)) return "skyline-baghdad.svg";
  if (/קזבלנקה|casablanca|касабланка/.test(key)) return "skyline-casablanca.svg";
  return "skyline-generic.svg";
}

export const PLACE_SUGGESTIONS = [
  "חרקוב",
  "אודסה",
  "ורשה",
  "מינסק",
  "מוסקבה",
  "קייב",
  "בגדאד",
  "קזבלנקה",
  "טביליסי",
  "באקו",
  "טשקנט",
  "צנעא",
  "אדיס אבבה",
  "חיפה",
  "אשדוד",
  "תל אביב",
  "ירושלים",
  "באר שבע",
];
