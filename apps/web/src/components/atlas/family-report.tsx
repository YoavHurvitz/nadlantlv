"use client";

/* eslint-disable @next/next/no-img-element -- Commons period images and brand marks */

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { AtlasLang } from "@/lib/atlas-types";
import type { FamilyClaimView, FamilyView } from "@/lib/family-types";

import { AtlasLangNav } from "./atlas-lang";
import { claimCopy, lineOf } from "./claim-copy";
import { useFamilyResearch } from "./use-family-research";

export function FamilyReport({
  initial,
  locale,
  linkToken,
}: {
  initial: FamilyView;
  locale: AtlasLang;
  linkToken: string | null;
}) {
  const t = useTranslations("Report");
  const [view, setView] = useFamilyResearch(initial, linkToken);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const researching =
    (view.status === "queued" || view.status === "running") && view.progress.total > 0;
  const name = view.person[locale] || view.person.he;
  const href = linkToken
    ? `/journey/${view.familyId}/report?t=${encodeURIComponent(linkToken)}`
    : `/journey/${view.familyId}/report`;

  async function save(claimId: string, patch: { includeInFilm?: boolean; correction?: string }) {
    const response = await fetch(`/api/journey/${view.familyId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ claimId, ...patch }),
    });
    if (!response.ok) return;
    setView((await response.json()) as FamilyView);
  }

  return (
    <article
      className="report"
      lang={locale}
      dir={locale === "he" ? "rtl" : "ltr"}
      data-testid="family-report"
    >
      <header className="report-top">
        <Link href="/" className="atlas-wordmark">
          {t("home")}
        </Link>
        <AtlasLangNav locale={locale} href={href} />
      </header>
      <p className="mk-latin report-latin">Misham Kan</p>
      <h1>{t("title", { name })}</h1>
      <p className="report-lead">{t("lead")}</p>
      <p className="report-consulted">{t("consulted", { date: view.consultedAt })}</p>
      {researching ? (
        <p className="report-wait">
          <img src="/brand/states/processing.svg" alt="" />
          {t("drawing")}
          {view.progress.place ? ` · ${view.progress.place}` : ""}
        </p>
      ) : null}
      {view.status === "succeeded" ? (
        <img className="atlas-state" src="/brand/states/success.svg" alt="" />
      ) : null}
      {view.status === "failed" ? (
        <p className="report-wait">
          <img src="/brand/states/error.svg" alt="" />
          {t("failed")}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void saveRetry(view.familyId, setView)}
          >
            {t("retry")}
          </button>
        </p>
      ) : null}
      {view.routePath ? (
        <figure className="report-route">
          <svg viewBox={view.routePath.viewBox} role="img" aria-label={t("route")}>
            <path d={view.routePath.d} className="report-route-line" />
          </svg>
          <figcaption>{t("routeLegend")}</figcaption>
        </figure>
      ) : (
        <img className="atlas-empty" src="/brand/states/empty.svg" alt={t("empty")} />
      )}

      {view.chapters.some((chapter) => chapter.card) ? (
        <section>
          <h2>{t("chapters")}</h2>
          {view.chapters.map((chapter, index) =>
            chapter.card ? (
              <div
                key={chapter.id}
                id={chapter.id}
                className="report-card report-block"
                style={{ animationDelay: `${Math.min(index, 8) * 90}ms` }}
              >
                <p className="report-kick">{lineOf(chapter.card.kick, locale, view.storyLang)}</p>
                <h3>{lineOf(chapter.card.title, locale, view.storyLang)}</h3>
                {chapter.card.sub ? <p className="report-years">{chapter.card.sub}</p> : null}
                {chapter.lines.slice(0, 2).map((line, lineIndex) => (
                  <p key={lineIndex} dir={view.storyLang === "he" ? "rtl" : "ltr"}>
                    {lineOf(line, locale, view.storyLang)}
                  </p>
                ))}
                <IncludeButton
                  on={chapter.includeInFilm}
                  labelOn={t("includeOn")}
                  labelOff={t("includeOff")}
                  onClick={() => void save(chapter.id, { includeInFilm: !chapter.includeInFilm })}
                />
              </div>
            ) : null,
          )}
        </section>
      ) : null}

      <section>
        <h2>{t("thenAndNow")}</h2>
        {view.stops.map((stop) => (
          <section key={stop.id} id={stop.sectionId} className="report-place report-block">
            <img src={`/brand/cities/${stop.skyline}`} alt="" width={120} height={56} />
            <h3>{stop.familyLabel}</h3>
            <p>
              {stop.year ?? "—"}
              {stop.today ? ` · ${t("today", { name: stop.today })}` : ""}
            </p>
            <p className="report-note">{t("approximate")}</p>
            {view.claims
              .filter((claim) => claim.sectionId === stop.sectionId)
              .map((claim) => (
                <ClaimBlock
                  key={claim.id}
                  claim={claim}
                  view={view}
                  locale={locale}
                  draft={drafts[claim.id] ?? claim.correction ?? ""}
                  onDraft={(value) => setDrafts((current) => ({ ...current, [claim.id]: value }))}
                  onSave={() => void save(claim.id, { correction: drafts[claim.id] ?? "" })}
                  onInclude={() => void save(claim.id, { includeInFilm: !claim.includeInFilm })}
                />
              ))}
            {view.images
              .filter((image) => image.sectionId === stop.sectionId)
              .map((image) => (
                <figure key={image.key} className="report-photo">
                  {image.file ? (
                    <img
                      src={image.file}
                      alt={image.title}
                      width={image.width ?? 640}
                      height={image.height ?? 400}
                    />
                  ) : null}
                  <figcaption>
                    {image.title}
                    <span>
                      {image.author} · {image.license} · <a href={image.page}>{t("filePage")}</a>
                    </span>
                  </figcaption>
                </figure>
              ))}
          </section>
        ))}
        {view.unplaced.map((place) => (
          <section key={place.sectionId} id={place.sectionId} className="report-place report-block">
            <img src={`/brand/cities/${place.skyline}`} alt="" width={120} height={56} />
            <h3>{place.place}</h3>
            <p>{t("stillSearching")}</p>
          </section>
        ))}
      </section>

      {view.world.length ? (
        <section>
          <h2>{t("world")}</h2>
          <p className="report-note">{t("worldNote")}</p>
          <ol className="report-timeline">
            {view.world.map((event) => (
              <li key={event.id}>
                <span>{event.date}</span>
                <p>{lineOf(event.text, locale, view.storyLang)}</p>
                {event.sensitive ? <p className="report-note">{t("sensitive")}</p> : null}
                <IncludeButton
                  on={event.includeInFilm}
                  labelOn={t("includeOn")}
                  labelOff={t("includeOff")}
                  onClick={() => void save(event.id, { includeInFilm: !event.includeInFilm })}
                />
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section>
        <h2>{t("familyTime")}</h2>
        <ol className="report-timeline">
          {view.stops.map((stop) => (
            <li key={stop.id}>
              <span>{stop.year ?? "—"}</span>
              <p>
                <a href={`#${stop.sectionId}`}>{stop.familyLabel}</a>
              </p>
            </li>
          ))}
        </ol>
      </section>

      {view.openQuestions.length ? (
        <section>
          <h2>{t("open")}</h2>
          <ul>
            {view.openQuestions.map((question) => (
              <li key={question.id}>{lineOf(question.text, locale, view.storyLang)}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h2>{t("sources")}</h2>
        {view.sources.length ? (
          <ul className="report-sources">
            {view.sources.map((source) => (
              <li key={source.href ?? source.label}>
                {source.href ? <a href={source.href}>{source.label}</a> : source.label}
              </li>
            ))}
          </ul>
        ) : (
          <p>{t("noSourcesYet")}</p>
        )}
      </section>
      <p className="report-note">{t("namesStay")}</p>
      <div className="report-next">
        <Link href={`/upload?family=${view.familyId}`} className="btn btn-primary">
          {t("toAlbum")}
        </Link>
        <Link href={`/journey/report?family=${view.familyId}`} className="btn btn-secondary">
          {t("told")}
        </Link>
      </div>
    </article>
  );
}

function ClaimBlock({
  claim,
  view,
  locale,
  draft,
  onDraft,
  onSave,
  onInclude,
}: {
  claim: FamilyClaimView;
  view: FamilyView;
  locale: AtlasLang;
  draft: string;
  onDraft: (value: string) => void;
  onSave: () => void;
  onInclude: () => void;
}) {
  const t = useTranslations("Report");
  const topic = claim.topic
    ? t(`topic.${claim.topic}` as "topic.name_and_state")
    : claim.oral
      ? t("topic.oral")
      : t("topic.research");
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
    <blockquote className={`report-claim is-${claim.confidence}`}>
      <p className="report-topic">{topic}</p>
      <p>
        <span className={`confidence-badge is-${claim.confidence}`}>{copy.label}</span>
        {copy.report}
      </p>
      <ul>
        {claim.sources.map((source) => (
          <li key={source.href ?? source.label}>
            {source.href ? <a href={source.href}>{source.label}</a> : source.label}
            {source.page ? ` · ${t("page", { page: source.page })}` : ""}
          </li>
        ))}
      </ul>
      {claim.sensitive ? <p className="report-note">{t("sensitive")}</p> : null}
      <IncludeButton
        on={claim.includeInFilm}
        labelOn={t("includeOn")}
        labelOff={t("includeOff")}
        onClick={onInclude}
      />
      <label className="report-correct">
        <span>{t("correction")}</span>
        <textarea
          rows={2}
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          onBlur={onSave}
        />
      </label>
    </blockquote>
  );
}

function IncludeButton({
  on,
  labelOn,
  labelOff,
  onClick,
}: {
  on: boolean;
  labelOn: string;
  labelOff: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="report-include" aria-pressed={on} onClick={onClick}>
      {on ? labelOn : labelOff}
    </button>
  );
}

async function saveRetry(familyId: string, setView: (view: FamilyView) => void) {
  const response = await fetch(`/api/journey/${familyId}`, { method: "POST" });
  if (!response.ok) return;
  setView((await response.json()) as FamilyView);
}
