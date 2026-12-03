"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { KeepsakeReveal } from "@fj/design-system";

import { delay, ExampleTag, homeOffers } from "./ui";

export function HomeKeepsake() {
  const t = useTranslations("HomeV2");
  const { pages } = homeOffers();
  const [open, setOpen] = useState(false);
  return (
    <section
      className="section band-parchment"
      id="keepsake"
      aria-labelledby="keep-title"
      data-station={t("stationKeep")}
      data-n="07"
    >
      <div className="wrap">
        <div className="section-head">
          <p className="kicker mk-reveal">{t("keepKicker")}</p>
          <h2 id="keep-title" className="mk-reveal" style={delay(1)}>
            {t("keepTitle")}
          </h2>
          <p className="mk-reveal" style={delay(2)}>
            {t("keepLede")}
          </p>
        </div>
        <div className="keep-grid">
          <div className="unbox">
            <KeepsakeReveal
              size={360}
              trigger="view"
              label={t("keepLabel")}
              onSettled={() => setOpen(true)}
            />
            <p className="unbox-caption">{t("keepCaption")}</p>
          </div>
          <div className={`keep-items${open ? " is-out" : ""}`} id="keep-items">
            <div className="keep-item" style={delay(0)}>
              <figure>
                <Image
                  src="/home/album-cover.jpg"
                  alt={t("keepAlbumAlt")}
                  width={620}
                  height={760}
                />
                <figcaption>
                  <strong>{t("keepAlbumTitle")}</strong>
                  <span>{t("keepAlbumBody", { pages: String(pages) })}</span>
                </figcaption>
              </figure>
            </div>
            <div className="keep-item" style={delay(1)}>
              <figure>
                <Image
                  src="/home/book-spreads.jpg"
                  alt={t("keepInsideAlt")}
                  width={1600}
                  height={933}
                />
                <figcaption>
                  <strong>{t("keepInsideTitle")}</strong>
                  <span>{t("keepInsideBody")}</span>
                </figcaption>
              </figure>
            </div>
            <div className="keep-item" style={delay(2)}>
              <figure>
                <div className="qr-card">
                  <strong>{t("keepQrTitle")}</strong>
                  <span>{t("keepQrHint")}</span>
                  {/* Example mark, not a scannable code. SVG stays an image. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/home/qr-example.svg" alt={t("keepQrAlt")} width={120} height={120} />
                </div>
                <figcaption>
                  <strong>{t("keepCardTitle")}</strong>
                  <span>{t("keepCardBody")}</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
        <div className="keep-life">
          <figure className="frame mk-reveal" style={{ margin: 0 }}>
            <Image
              src="/home/opening-package.jpg"
              alt={t("keepLifeAlt")}
              width={1100}
              height={825}
            />
          </figure>
          <div className="mk-reveal" style={delay(1)}>
            <blockquote>{t("keepQuote")}</blockquote>
            <p className="muted" style={{ marginTop: 14 }}>
              {t("keepQuoteLead")} <ExampleTag>{t("keepQuoteTag")}</ExampleTag>
            </p>
            <p className="muted" style={{ marginTop: 14 }}>
              {t("keepLater")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
