/**
 * Persist family answers. File store when Supabase is not configured.
 * RLS on the table is owner-only; this module uses the service role, which
 * bypasses RLS, matching the journey API. It never sends the rows anywhere else.
 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { FamilyAnswer } from "@fj/research";

import { dataDir } from "./paths.ts";

type Row = {
  id: string;
  family_id: string;
  question_key: string;
  person_ids: string[];
  stop_id: string | null;
  place_id: string | null;
  body: string | null;
  audio_asset: string | null;
  photo_asset: string | null;
  chips: string[];
  skipped: boolean;
  lang: "he" | "en" | "ru";
  source: "buyer" | "grandparent" | "tree" | "research";
  include_in_film: boolean | null;
  sources: string[];
  answer_year: number | null;
  created_at: string;
};

type FileShape = { rows: Row[] };

function filePath(): string {
  return path.join(dataDir(), "research-answers.json");
}

function serviceClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function listResearchAnswers(familyId: string): Promise<FamilyAnswer[]> {
  const client = serviceClient();
  if (client) {
    const { data, error } = await client
      .from("research_answers")
      .select("*")
      .eq("family_id", familyId)
      .order("created_at", { ascending: true });
    if (error) throw new Error(`list research answers: ${error.message}`);
    return ((data ?? []) as Row[]).map(fromRow);
  }
  const file = await readFileStore();
  return file.rows.filter((row) => row.family_id === familyId).map(fromRow);
}

/** Insert or replace by id. Other families' rows are left as they are. */
export async function saveResearchAnswers(
  familyId: string,
  answers: FamilyAnswer[],
): Promise<FamilyAnswer[]> {
  const rows = answers.map((answer) => toRow(familyId, answer));
  const client = serviceClient();
  if (client) {
    if (!rows.length) return listResearchAnswers(familyId);
    const { error } = await client.from("research_answers").upsert(rows, { onConflict: "id" });
    if (error) throw new Error(`save research answers: ${error.message}`);
    return listResearchAnswers(familyId);
  }
  const file = await readFileStore();
  const ids = new Set(rows.map((row) => row.id));
  const kept = file.rows.filter((row) => row.family_id !== familyId || !ids.has(row.id));
  file.rows = [...kept, ...rows];
  await writeFileStore(file);
  return file.rows.filter((row) => row.family_id === familyId).map(fromRow);
}

function toRow(familyId: string, answer: FamilyAnswer): Row {
  return {
    id: answer.id,
    family_id: familyId,
    question_key: answer.questionKey,
    person_ids: answer.personIds,
    stop_id: answer.stopId ?? null,
    place_id: answer.placeId ?? null,
    body: answer.skipped ? null : (answer.text ?? null),
    audio_asset: answer.audioAsset ?? null,
    photo_asset: answer.photoAsset ?? null,
    chips: answer.skipped ? [] : (answer.chips ?? []),
    skipped: answer.skipped,
    lang: answer.lang,
    source: answer.source,
    include_in_film: answer.includeInFilm ?? null,
    sources: answer.sources ?? [],
    answer_year: answer.year ?? null,
    created_at: answer.createdAt,
  };
}

function fromRow(row: Row): FamilyAnswer {
  return {
    id: row.id,
    questionKey: row.question_key as FamilyAnswer["questionKey"],
    personIds: row.person_ids ?? [],
    stopId: row.stop_id,
    placeId: row.place_id,
    text: row.body,
    audioAsset: row.audio_asset,
    photoAsset: row.photo_asset,
    chips: row.chips ?? [],
    skipped: row.skipped,
    lang: row.lang,
    source: row.source,
    createdAt: row.created_at,
    sources: row.sources ?? [],
    includeInFilm: row.include_in_film ?? undefined,
    year: row.answer_year,
  };
}

async function readFileStore(): Promise<FileShape> {
  try {
    const raw = await readFile(filePath(), "utf8");
    const parsed = JSON.parse(raw) as FileShape;
    return { rows: Array.isArray(parsed.rows) ? parsed.rows : [] };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { rows: [] };
    throw error;
  }
}

async function writeFileStore(file: FileShape): Promise<void> {
  const dir = dataDir();
  await mkdir(dir, { recursive: true });
  const target = filePath();
  const temp = `${target}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(file), "utf8");
  await rename(temp, target);
}
