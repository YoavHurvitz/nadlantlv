/**
 * GEDCOM 5.5 / 5.5.1 / 7.0 LINEAGE-LINKED reader.
 * Adapted from family-migration-story `import_gedcom.py` (MIT, Fatih Kadir Akın).
 * Keeps names, sex, birth/death/marriage date and place, parents, residences, and notes.
 * The Turkish e-Devlet PDF importer is intentionally absent.
 */
import type { FamilyPerson, FamilyTree } from "./familytree.ts";

const MONTHS: Record<string, number> = Object.fromEntries(
  "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC"
    .split(" ")
    .map((month, index) => [month, index + 1]),
);

/** GEDCOM date → "YYYY", "YYYY-MM-DD", "~YYYY", or "YYYY/YYYY". */
export function parseGedcomDate(input: string | null | undefined): string | null {
  if (!input) return null;
  let value = input.toUpperCase().trim();
  const between = value.match(/^BET\s+(.*?)\s+AND\s+(.*)$/);
  if (between) {
    const start = (parseGedcomDate(between[1]) ?? "").replace(/^~/, "").slice(0, 4);
    const end = (parseGedcomDate(between[2]) ?? "").replace(/^~/, "").slice(0, 4);
    return `${start}/${end}`;
  }
  const approx = /^(ABT|EST|CAL|BEF|AFT)\b/.test(value);
  value = value.replace(/^(ABT|EST|CAL|BEF|AFT|FROM|TO|INT)\s+/, "");
  const parts = value.split(/\s+/);
  const year = [...parts].reverse().find((part) => /^\d{3,4}$/.test(part));
  if (!year) return null;
  let out = year;
  if (parts.length === 3 && MONTHS[parts[1]!] && /^\d+$/.test(parts[0]!)) {
    out = `${year}-${String(MONTHS[parts[1]!]).padStart(2, "0")}-${String(Number(parts[0])).padStart(2, "0")}`;
  }
  return (approx ? "~" : "") + out;
}

type Indi = {
  xref: string;
  name?: string;
  given?: string;
  surname?: string;
  sex?: string;
  dead?: boolean;
  famc?: string[];
  notes: string[];
  residences?: { type: string; place: string; date?: string | null }[];
  [key: string]: unknown;
};

type Fam = {
  xref: string;
  husb?: string;
  wife?: string;
  chil?: string[];
  [key: string]: unknown;
};

function blocks(lines: string[]): string[][] {
  const out: string[][] = [];
  let block: string[] = [];
  for (const line of lines) {
    if (line.startsWith("0 ") && block.length) {
      out.push(block);
      block = [];
    }
    block.push(line);
  }
  if (block.length) out.push(block);
  return out;
}

export type GedcomImportOptions = {
  subject?: string | null;
  file?: string;
  today?: string;
};

export function parseGedcom(text: string, options: GedcomImportOptions = {}): FamilyTree {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const indi = new Map<string, Indi>();
  const fams = new Map<string, Fam>();
  let gedcomVersion: string | null = null;

  for (const block of blocks(lines)) {
    const header = block[0] ?? "";
    if (header.startsWith("0 HEAD")) {
      for (const line of block) {
        const vers = line.match(/^2 VERS (.+)$/);
        if (vers) gedcomVersion = vers[1]!.trim();
      }
      continue;
    }
    const start = header.match(/^0 (@[^@]+@) (INDI|FAM)$/);
    if (!start) continue;
    const xref = start[1]!;
    const kind = start[2]!;
    const record: Indi & Fam = { xref, notes: [] };
    let ctx: string[] = [];
    let pendingResidenceDate: { type: string; date: string } | null = null;
    for (const line of block.slice(1)) {
      const match = line.match(/^(\d+) (\S+)(?: (.*))?$/);
      if (!match) continue;
      const level = Number(match[1]);
      const tag = match[2]!;
      const val = (match[3] ?? "").trim();
      ctx = ctx.slice(0, level - 1).concat(tag);
      const path = ctx.join(".");
      if (kind === "INDI") {
        if (path === "NAME" && record.name == null) record.name = val;
        else if (path === "NAME.GIVN") record.given = val;
        else if (path === "NAME.SURN") record.surname = val;
        else if (path === "SEX") record.sex = val.slice(0, 1);
        else if (
          path === "BIRT.DATE" ||
          path === "DEAT.DATE" ||
          path === "BIRT.PLAC" ||
          path === "DEAT.PLAC"
        )
          record[path] = val;
        else if (tag === "DEAT" && level === 1) record.dead = true;
        else if (path === "FAMC") (record.famc ??= []).push(val);
        else if (
          (path === "NOTE" || path === "NOTE.CONT" || path === "NOTE.CONC") &&
          !val.startsWith("@")
        ) {
          if (path === "NOTE.CONC" && record.notes.length)
            record.notes[record.notes.length - 1] += val;
          else record.notes.push(val);
        } else if (
          path === "RESI.PLAC" ||
          path === "EMIG.PLAC" ||
          path === "IMMI.PLAC" ||
          path === "NATU.PLAC"
        ) {
          const type = ctx[0]!.toLowerCase();
          const date = pendingResidenceDate?.type === type ? pendingResidenceDate.date : null;
          pendingResidenceDate = null;
          (record.residences ??= []).push({ type, place: val, date });
        } else if (
          path === "RESI.DATE" ||
          path === "EMIG.DATE" ||
          path === "IMMI.DATE" ||
          path === "NATU.DATE"
        ) {
          const type = ctx[0]!.toLowerCase();
          const parsed = parseGedcomDate(val);
          const last = record.residences?.[record.residences.length - 1];
          if (last && last.type === type && !last.date && parsed) last.date = parsed;
          else if (parsed) pendingResidenceDate = { type, date: parsed };
        }
      } else if (path === "HUSB" || path === "WIFE") record[path.toLowerCase()] = val;
      else if (path === "CHIL") (record.chil ??= []).push(val);
      else if (path === "MARR.DATE" || path === "MARR.PLAC") record[path] = val;
    }
    if (kind === "INDI") indi.set(xref, record);
    else fams.set(xref, record);
  }

  const ids = new Map([...indi.keys()].map((xref) => [xref, "p" + xref.replace(/\W/g, "")]));
  const people: FamilyPerson[] = [];
  for (const [xref, record] of indi) {
    let given = record.given ?? null;
    let surname = record.surname ?? null;
    if (!given && record.name) {
      const match = record.name.match(/^([^/]*)\/?([^/]*)\/?/);
      given = match?.[1]?.trim() || null;
      surname = match?.[2]?.trim() || null;
    }
    let father: string | null = null;
    let mother: string | null = null;
    for (const familyId of record.famc ?? []) {
      const family = fams.get(familyId);
      father = father || (family?.husb ? (ids.get(family.husb) ?? null) : null);
      mother = mother || (family?.wife ? (ids.get(family.wife) ?? null) : null);
    }
    const dead = Boolean(record.dead || record["DEAT.DATE"]);
    people.push({
      id: ids.get(xref)!,
      given,
      surname,
      sex: record.sex === "M" || record.sex === "F" ? record.sex : null,
      birth: {
        date: parseGedcomDate(record["BIRT.DATE"] as string | undefined),
        place: (record["BIRT.PLAC"] as string) || null,
      },
      death: dead
        ? {
            date: parseGedcomDate(record["DEAT.DATE"] as string | undefined),
            place: (record["DEAT.PLAC"] as string) || null,
          }
        : null,
      living: !dead,
      father,
      mother,
      residences: record.residences ?? [],
      notes: record.notes.join(" ").trim() || null,
    });
  }

  const events = [...fams.values()]
    .filter((family) => family["MARR.DATE"] || family["MARR.PLAC"])
    .map((family) => ({
      type: "marriage",
      people: [family.husb, family.wife]
        .filter((id): id is string => Boolean(id && ids.has(id)))
        .map((id) => ids.get(id)!),
      date: parseGedcomDate(family["MARR.DATE"] as string | undefined),
      place: (family["MARR.PLAC"] as string) || null,
    }));

  let subject = options.subject ? (ids.get(options.subject) ?? null) : null;
  if (!subject) {
    const withParents = people.filter((person) => person.father || person.mother);
    const pool = withParents.length ? withParents : people;
    subject =
      [...pool].sort((a, b) =>
        (a.birth?.date ?? "")
          .replace(/^~/, "")
          .localeCompare((b.birth?.date ?? "").replace(/^~/, "")),
      )[pool.length - 1]?.id ?? null;
  }
  if (!subject) throw new Error("GEDCOM file has no individuals");

  const versionLabel = gedcomVersion ? `GEDCOM ${gedcomVersion}` : "GEDCOM";
  return {
    subject,
    source: {
      type: versionLabel,
      file: options.file?.split(/[\\/]/).pop() ?? null,
      imported: options.today ?? new Date().toISOString().slice(0, 10),
    },
    people,
    events,
    oral_history: [],
    review: [],
  };
}
