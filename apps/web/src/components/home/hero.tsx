import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { CompassRose } from "@fj/design-system";

import { Link } from "@/i18n/navigation";

import { delay } from "./ui";

const ROUTES = [
  "M48 464 C 210 548, 520 540, 717 480",
  "M253 269 C 400 300, 580 390, 717 480",
  "M499 61 C 570 170, 660 300, 717 480",
] as const;

export async function HomeHero() {
  const t = await getTranslations("HomeV2");
  return (
    <section
      className="hero"
      id="hero"
      aria-labelledby="hero-title"
      data-station={t("stationHero")}
      data-n="01"
    >
      <div className="hero-copy">
        <p className="kicker mk-reveal" style={delay(0)}>
          {t("heroKicker")}
        </p>
        <h1 id="hero-title" className="mk-reveal" style={delay(1)}>
          {t("heroTitle").split(", ")[0]},
          <br />
          {t("heroTitle").split(", ")[1]}
        </h1>
        <p className="lede mk-reveal" style={delay(2)}>
          {t("heroLede")}
        </p>
        <div className="hero-actions mk-reveal" style={delay(3)}>
          <Link className="btn btn-primary" href="/journey">
            {t("start")}
          </Link>
          <a className="btn btn-secondary" href="#map">
            {t("heroExample")}
          </a>
        </div>
        <p className="hero-origins mk-reveal" style={delay(4)}>
          {t("heroOrigins")}
        </p>
      </div>
      <div className="hero-map">
        <div className="hero-art" id="hero-art">
          <Image
            className="base"
            src="/landing/hero-map-base.png"
            alt={t("heroMapAlt")}
            fill
            priority
            sizes="(max-width: 900px) 100vw, 640px"
          />
          <svg className="routes" viewBox="0 0 838 908" aria-hidden="true">
            <defs>
              <mask
                id="hv2-hero-draw"
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width="838"
                height="908"
              >
                {ROUTES.map((d, index) => (
                  <path
                    key={d}
                    className="mk-draw"
                    pathLength={100}
                    fill="none"
                    stroke="#fff"
                    strokeWidth={18}
                    strokeLinecap="round"
                    d={d}
                    style={{ transitionDelay: `${index * 300}ms` }}
                  />
                ))}
              </mask>
            </defs>
            <g
              mask="url(#hv2-hero-draw)"
              fill="none"
              stroke="var(--mk-wine)"
              strokeWidth={3}
              strokeLinecap="round"
              strokeDasharray="1.2 8"
            >
              {ROUTES.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
            <g className="mk-pin">
              <circle cx="48" cy="464" r="7" fill="var(--mk-wine)" />
            </g>
            <g className="mk-pin mk-pin-2">
              <circle cx="253" cy="269" r="7" fill="var(--mk-wine)" />
            </g>
            <g className="mk-pin mk-pin-3">
              <circle cx="499" cy="61" r="7" fill="var(--mk-wine)" />
            </g>
            <g className="mk-pin mk-pin-dest" style={{ transitionDelay: "2300ms" }}>
              <circle
                cx="717"
                cy="480"
                r="11"
                fill="none"
                stroke="var(--mk-wine)"
                strokeWidth={2}
              />
              <circle cx="717" cy="480" r="3.6" fill="var(--mk-wine)" />
            </g>
          </svg>
          <CompassRose className="hero-compass" size="auto" />
          <span className="hero-note">{t("heroNote")}</span>
        </div>
      </div>
    </section>
  );
}
