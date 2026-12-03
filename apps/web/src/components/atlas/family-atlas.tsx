"use client";

/* eslint-disable @next/next/no-img-element -- brand-kit SVG marks */

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { AtlasLang } from "@/lib/atlas-types";
import type { FamilyView } from "@/lib/family-types";

import { RouteQuestion } from "@/components/research/route-question";

import { AtlasLangNav } from "./atlas-lang";
import { AtlasMap } from "./atlas-map";
import { claimCopy } from "./claim-copy";
import { useFamilyResearch } from "./use-family-research";

const INK_MS = 2400;
const ROUTE_MS = 1800;
const PIN_MS = 700;

type Phase = "build" | "ink" | "main" | "pins" | "done";

export function FamilyAtlas({
  initial,
  locale,
  linkToken,
}: {
  initial: FamilyView;
  locale: AtlasLang;
  linkToken: string | null;
}) {
  const t = useTranslations("Atlas");
  const report = useTranslations("Report");
  const [view, setView] = useFamilyResearch(initial, linkToken);
  const [phase, setPhase] = useState<Phase>("build");
  const [selectedId, setSelectedId] = useState<string | null>(view.stops[0]?.id ?? null);
  const timers = useRef<number[]>([]);
  const played = useRef(false);
  const closed = useRef(false);

  useEffect(() => {
    const current = timers.current;
    return () => {
      for (const id of current) window.clearTimeout(id);
    };
  }, []);

  function play() {
    for (const id of timers.current) window.clearTimeout(id);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || view.stops.length < 2) {
      setPhase("done");
      return;
    }
    setPhase("ink");
    const pinsAt = INK_MS + ROUTE_MS;
    const doneAt = pinsAt + PIN_MS;
    timers.current = [
      window.setTimeout(() => setPhase("main"), INK_MS),
      window.setTimeout(() => setPhase("pins"), pinsAt),
      window.setTimeout(() => setPhase("done"), doneAt),
    ];
  }

  useEffect(() => {
    if (played.current) return;
    played.current = true;
    play();
    // The first draw is once per visit. A later success plays again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (view.status !== "succeeded" || closed.current) return;
    closed.current = true;
    play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.status]);

  const researching =
    (view.status === "queued" || view.status === "running") && view.progress.total > 0;
  const crawling = researching && phase === "done";
  const ordered = view.stops;
  const selected = ordered.find((stop) => stop.id === selectedId) ?? ordered[0] ?? null;
  const selectedClaims = useMemo(
    () => (selected ? view.claims.filter((claim) => claim.sectionId === selected.sectionId) : []),
    [selected, view.claims],
  );
  const href = familyHref(view.familyId, linkToken);
  const name = view.person[locale] || view.person.he;

  return (
    <div
      className="atlas"
      lang={locale}
      dir={locale === "he" ? "rtl" : "ltr"}
      data-testid="family-map"
    >
      <div className="atlas-stage">
        <AtlasMap
          main={view.route}
          second={null}
          tail={null}
          tailToken={0}
          stops={ordered}
          locale={locale}
          ink={phase === "ink"}
          mainState={phase === "ink" ? "hidden" : phase === "main" ? "draw" : "shown"}
          secondState="hidden"
          showPins={phase === "build" || phase === "pins" || phase === "done"}
          selectedId={selected?.id ?? null}
          onSelect={setSelectedId}
          crawling={crawling}
        />
        <ol className="atlas-years" aria-label={t("years")}>
          {ordered.map((stop) => (
            <li key={stop.id}>
              <span className="atlas-year">{stop.year ?? "—"}</span>
              <span className="atlas-year-name">{stop.name[locale]}</span>
            </li>
          ))}
        </ol>
      </div>
      <aside className="atlas-sheet" data-testid="atlas-sheet">
        <div className="atlas-sheet-top">
          <Link href="/" className="atlas-wordmark">
            {t("home")}
          </Link>
          <AtlasLangNav locale={locale} href={href} />
        </div>
        <p className="mk-latin atlas-latin">Misham Kan · a family atlas</p>
        <img className="atlas-cartouche" src="/brand/map/cartouche.svg" alt="" />
        <h1 className="atlas-title">
          {view.status === "succeeded" && phase === "done" ? t("caption", { name }) : t("title")}
        </h1>
        <p className="atlas-body">{researching ? report("drawing") : t("representative")}</p>
        {researching ? (
          <img className="atlas-state" src="/brand/states/processing.svg" alt="" />
        ) : null}
        {view.status === "succeeded" && phase === "done" ? (
          <img className="atlas-state" src="/brand/states/success.svg" alt="" />
        ) : null}
        {view.status === "failed" ? (
          <>
            <img className="atlas-state" src="/brand/states/error.svg" alt="" />
            <p className="atlas-body">{report("failed")}</p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void retry(view.familyId, setView)}
            >
              {report("retry")}
            </button>
          </>
        ) : null}
        {ordered.length < 2 ? (
          <img className="atlas-empty" src="/brand/states/empty.svg" alt={t("empty")} />
        ) : null}
        <h2 className="atlas-stops-title">{t("stops")}</h2>
        <ol className="atlas-stops">
          {ordered.map((stop) => (
            <li key={stop.id} id={`atlas-stop-${stop.id}`}>
              <Link href={`${reportHref(view.familyId, linkToken)}#${stop.sectionId}`}>
                <img src={`/brand/cities/${stop.skyline}`} alt="" width={64} height={32} />
                <span>
                  <strong>{stop.name[locale]}</strong>
                  <small>
                    {stop.year ? `${stop.year}` : ""}
                    {stop.today ? ` · ${stop.today}` : ""}
                  </small>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        {view.unplaced.length ? (
          <ul className="atlas-notes">
            {view.unplaced.map((place) => (
              <li key={place.sectionId}>
                <img src={`/brand/cities/${place.skyline}`} alt="" width={64} height={32} />
                <span>
                  {place.place}
                  <span>{report("stillSearching")}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {selected ? (
          <section className="atlas-finding" aria-live="polite">
            <h2>{selected.name[locale]}</h2>
            {selectedClaims.slice(0, 3).map((claim) => {
              const copy = claimCopy({
                confidence: claim.confidence,
                text: claim.text,
                correction: claim.correction,
                source: claim.sources[0]?.label ?? "",
                place: claim.place,
                ui: locale,
                storyLang: view.storyLang,
              });
              return (
                <p key={claim.id}>
                  <span className={`confidence-badge is-${claim.confidence}`}>{copy.label}</span>
                  {copy.film}
                </p>
              );
            })}
            {selectedClaims[0]?.sources[0] ? (
              <p className="atlas-source">
                {selectedClaims[0].sources[0].href ? (
                  <a href={selectedClaims[0].sources[0].href}>
                    {selectedClaims[0].sources[0].label}
                  </a>
                ) : (
                  selectedClaims[0].sources[0].label
                )}
              </p>
            ) : null}
            <Link href={`${reportHref(view.familyId, linkToken)}#${selected.sectionId}`}>
              {report("more")}
            </Link>
          </section>
        ) : null}
        <div className="atlas-legend">
          <img src="/brand/map/route-waypoints.svg" alt="" width={72} height={28} />
          <span>{t("representative")}</span>
        </div>
        <RouteQuestion />
        <div className="atlas-actions">
          <Link href={reportHref(view.familyId, linkToken)} className="btn btn-primary">
            {report("open")}
          </Link>
          <Link href={`/journey/more?family=${view.familyId}`} className="btn btn-secondary">
            {t("deepen")}
          </Link>
          <Link href={`/checkout?family=${view.familyId}`} className="btn btn-secondary">
            {t("summary")}
          </Link>
        </div>
      </aside>
    </div>
  );
}

function familyHref(familyId: string, token: string | null): string {
  const params = new URLSearchParams({ family: familyId });
  if (token) params.set("t", token);
  return `/journey/map?${params.toString()}`;
}

function reportHref(familyId: string, token: string | null): string {
  const query = token ? `?t=${encodeURIComponent(token)}` : "";
  return `/journey/${familyId}/report${query}`;
}

async function retry(familyId: string, setView: (view: FamilyView) => void): Promise<void> {
  const response = await fetch(`/api/journey/${familyId}`, { method: "POST" });
  if (!response.ok) return;
  setView((await response.json()) as FamilyView);
}
