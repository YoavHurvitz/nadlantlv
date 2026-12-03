"use client";

/* eslint-disable @next/next/no-img-element -- brand-kit state marks */

/**
 * Screen 2.25. After names, before the road.
 * GEDCOM 5.5 / 5.5.1 / 7, or a pasted familytree.json.
 * A photo of a tree and e-Devlet are not read.
 * Russian copy still needs a native proofread.
 */

import { useState } from "react";

import "@/styles/research.css";
import { useLocale, useTranslations } from "next-intl";
import type { FamilyTree, RouteHints, TreePreview } from "@fj/research";

const ISSUE_KEYS = {
  empty: "issueEmpty",
  "too-large": "issueTooLarge",
  unreadable: "issueUnreadable",
  "not-a-tree": "issueNotATree",
  edevlet: "issueEdevlet",
  subject: "issueSubject",
  duplicate: "issueDuplicate",
  "missing-parent": "issueMissingParent",
  "death-before-birth": "issueDeathBeforeBirth",
  "no-birthplace": "issueNoBirthplace",
  "no-birth-year": "issueNoBirthYear",
  "parent-age": "issueParentAge",
  disconnected: "issueDisconnected",
  "name-in-place": "issueNameInPlace",
} as const;

type IssueCode = keyof typeof ISSUE_KEYS;

export function TreeUpload({
  familyId,
  given,
  surname,
  onSkip,
  onConfirmed,
  embedded = false,
}: {
  familyId?: string;
  given: string;
  surname: string;
  onSkip: () => void;
  onConfirmed: (result: { familyId: string; tree: FamilyTree; hints: RouteHints }) => void;
  /** Inside /journey/more the page already has the title and the skip. */
  embedded?: boolean;
}) {
  const t = useTranslations("Research");
  const locale = useLocale();
  const [text, setText] = useState("");
  const [filename, setFilename] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "reading" | "preview">("idle");
  const [preview, setPreview] = useState<TreePreview | null>(null);
  const [fault, setFault] = useState(false);

  const errors = preview?.issues.filter((issue) => issue.level === "error") ?? [];
  const warnings = preview?.issues.filter((issue) => issue.level === "warning") ?? [];
  const ready = Boolean(preview?.ok && errors.length === 0 && text.trim());
  const mark =
    phase === "reading"
      ? "/brand/illustrations/states/processing.svg"
      : errors.length || fault
        ? "/brand/illustrations/states/error.svg"
        : ready
          ? "/brand/illustrations/states/success.svg"
          : "/brand/illustrations/states/upload.svg";

  async function inspect(confirm: boolean) {
    if (!text.trim() || phase === "reading") return;
    setPhase("reading");
    setFault(false);
    const response = await fetch("/api/journey/tree", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text,
        filename,
        confirm,
        familyId,
        lang: locale === "en" || locale === "ru" ? locale : "he",
        given,
        surname,
      }),
    });
    const body = (await response.json().catch(() => null)) as {
      preview?: TreePreview;
      hints?: RouteHints;
      written?: boolean;
      familyId?: string;
      tree?: FamilyTree;
    } | null;
    if (!body?.preview) {
      setFault(true);
      setPreview(null);
      setPhase("preview");
      return;
    }
    setPreview(body.preview);
    setPhase("preview");
    if (confirm && body.written && body.familyId && isTree(body.tree) && body.hints) {
      onConfirmed({ familyId: body.familyId, tree: body.tree, hints: body.hints });
    } else if (confirm && !body.written) {
      setFault(true);
    }
  }

  function reset() {
    setText("");
    setFilename(null);
    setPreview(null);
    setFault(false);
    setPhase("idle");
  }

  const shownPeople = preview?.people.slice(0, 8) ?? [];
  const hiddenPeople = preview ? Math.max(0, preview.peopleCount - shownPeople.length) : 0;

  return (
    <section className="rq" data-screen="2.25">
      {embedded ? null : <p className="rq-kicker">{t("treeKicker")}</p>}
      {embedded ? null : (
        <h1 className="rq-title">{phase === "reading" ? t("treeReading") : t("treeTitle")}</h1>
      )}
      {embedded ? null : <p className="rq-help">{t("treeBody")}</p>}
      <p className="rq-note">
        <bdi className="rq-latin">GEDCOM 5.5 · 5.5.1 · 7 — MyHeritage, Ancestry, FamilySearch</bdi>
        {" · "}
        <bdi className="rq-latin">familytree.json</bdi>
      </p>
      {embedded ? null : <img className="rq-mark" src={mark} alt="" />}
      {phase === "reading" ? (
        <div className="rq-crawl" aria-hidden="true">
          <svg viewBox="0 0 160 10">
            <path className="mk-process-route" d="M4 5 H156" pathLength="100" />
          </svg>
        </div>
      ) : null}

      {phase !== "reading" && !ready ? (
        <>
          <label className="rq-ghost rq-file">
            <span>{filename || t("treeFile")}</span>
            <input
              type="file"
              accept=".ged,.gedcom,.json,.txt,text/plain,application/json"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                void textFromFile(file).then((value) => {
                  setText(value);
                  setFilename(file.name);
                  setPreview(null);
                  setFault(false);
                  setPhase("idle");
                });
              }}
            />
          </label>
          <label className="rq-label">
            <span>{t("treePaste")}</span>
            <textarea
              className="rq-field"
              value={filename ? "" : text}
              onChange={(event) => {
                setText(event.target.value);
                setFilename(null);
                setPreview(null);
                setFault(false);
                setPhase("idle");
              }}
            />
          </label>
        </>
      ) : null}

      {preview ? (
        <div role="status">
          {errors.length ? <p className="rq-note">{t("treeCanFix")}</p> : null}
          {warnings.length && !errors.length ? (
            <p className="rq-note">{t("treeCanContinue")}</p>
          ) : null}
          <ul className="rq-tree-list">
            {[...errors, ...warnings].slice(0, 8).map((issue, index) => (
              <li key={`${issue.code}-${issue.who ?? index}`}>
                <span>
                  {t(issueKey(issue.code))}
                  {issue.who ? <bdi className="rq-name"> {issue.who}</bdi> : null}
                </span>
              </li>
            ))}
          </ul>
          {preview.peopleCount > 0 ? (
            <>
              <p className="rq-help">
                {t("treePeople", { count: preview.peopleCount })}
                {preview.generationCount
                  ? ` · ${t("treeGenerations", { count: preview.generationCount })}`
                  : ""}
              </p>
              <ul className="rq-tree-list">
                {shownPeople.map((person) => (
                  <li key={person.id}>
                    <bdi className="rq-name">{person.name}</bdi>
                    {person.year ? <bdi className="rq-latin">{person.year}</bdi> : null}
                    {person.place ? <bdi className="rq-name">{person.place}</bdi> : null}
                  </li>
                ))}
              </ul>
              {hiddenPeople > 0 ? (
                <p className="rq-note">{t("treeMore", { count: hiddenPeople })}</p>
              ) : null}
              {preview.places.length ? (
                <>
                  <h2 className="rq-q">{t("treePlaces")}</h2>
                  <ul className="rq-tree-list">
                    {preview.places.slice(0, 12).map((place) => (
                      <li key={place.place}>
                        <bdi className="rq-name">{place.place}</bdi>
                        {place.years.length ? (
                          <bdi className="rq-latin">{place.years.join(", ")}</bdi>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              {preview.places.some((place) => !place.mapped) ? (
                <p className="rq-note">{t("treeUnplaced")}</p>
              ) : null}
              {preview.links.length ? (
                <p className="rq-note">{t("treeLinked", { count: preview.links.length })}</p>
              ) : null}
              {preview.keepsYearOnly ? <p className="rq-note">{t("treeNoDay")}</p> : null}
            </>
          ) : null}
          <p className="rq-note">{t("treePrivacy")}</p>
        </div>
      ) : null}
      {fault && !preview ? <p className="rq-error">{t("error")}</p> : null}

      <div className="rq-actions">
        {ready ? (
          <button
            className="rq-primary"
            type="button"
            data-action="confirm-tree"
            disabled={phase === "reading"}
            onClick={() => void inspect(true)}
          >
            {t("treeConfirm")}
          </button>
        ) : (
          <button
            className="rq-primary"
            type="button"
            data-action="check-tree"
            disabled={phase === "reading" || !text.trim()}
            onClick={() => void inspect(false)}
          >
            {t("treeCheck")}
          </button>
        )}
        {preview ? (
          <button className="rq-ghost" type="button" onClick={reset}>
            {t("treeAgain")}
          </button>
        ) : null}
        {embedded ? null : (
          <button className="rq-ghost" type="button" data-action="skip-tree" onClick={onSkip}>
            {t("treeSkip")}
          </button>
        )}
      </div>
    </section>
  );
}

function issueKey(code: string): (typeof ISSUE_KEYS)[IssueCode] {
  if (code in ISSUE_KEYS) return ISSUE_KEYS[code as IssueCode];
  return "issueUnreadable";
}

function isTree(value: unknown): value is FamilyTree {
  return Boolean(
    value &&
    typeof value === "object" &&
    Array.isArray((value as FamilyTree).people) &&
    (value as FamilyTree).people.length,
  );
}

async function textFromFile(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes);
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(bytes);
  }
  return new TextDecoder("utf-8").decode(bytes);
}
