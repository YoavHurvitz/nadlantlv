import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";

import { delay, homeOffers, shekel } from "./ui";

export async function HomeArrive() {
  const t = await getTranslations("HomeV2");
  const { film, album } = homeOffers();
  return (
    <section
      className="arrive"
      id="start"
      aria-labelledby="arrive-title"
      data-station={t("stationArrive")}
      data-n="07"
      data-play="view"
    >
      <div className="wrap">
        <svg className="arrive-route" viewBox="0 0 720 90" aria-hidden="true">
          <defs>
            <mask
              id="hv2-arrive-draw"
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              width="720"
              height="90"
            >
              <path
                className="mk-draw"
                pathLength={100}
                d="M700 30 C 600 80, 460 80, 360 52"
                stroke="#fff"
                strokeWidth={16}
                fill="none"
                strokeLinecap="round"
              />
              <path
                className="mk-draw-second"
                pathLength={100}
                d="M70 20 C 160 70, 280 75, 360 52"
                stroke="#fff"
                strokeWidth={16}
                fill="none"
                strokeLinecap="round"
              />
            </mask>
          </defs>
          <g mask="url(#hv2-arrive-draw)" fill="none" stroke="var(--mk-wine)" strokeLinecap="round">
            <path d="M700 30 C 600 80, 460 80, 360 52" strokeWidth={3} strokeDasharray="1.2 9" />
            <path d="M70 20 C 160 70, 280 75, 360 52" strokeWidth={2.25} strokeDasharray="0.9 7" />
          </g>
          <g className="mk-pin">
            <circle cx="700" cy="30" r="7" fill="var(--mk-wine)" />
          </g>
          <g className="mk-pin mk-pin-second">
            <circle cx="70" cy="20" r="5.5" fill="var(--mk-wine)" />
          </g>
          <g className="mk-pin mk-pin-dest" style={{ transitionDelay: "3400ms" }}>
            <circle cx="360" cy="52" r="14" fill="none" stroke="var(--mk-wine)" strokeWidth={2.5} />
            <circle cx="360" cy="52" r="4.8" fill="var(--mk-wine)" />
          </g>
        </svg>
        <p className="kicker mk-reveal" style={{ justifyContent: "center" }}>
          {t("arriveKicker")}
        </p>
        <h2 id="arrive-title" className="mk-reveal" style={delay(1)}>
          {t("arriveTitle")}
        </h2>
        <p className="lede mk-reveal" style={delay(2)}>
          {t("arriveLede")}
        </p>
        <div className="start-row mk-reveal" style={delay(3)}>
          <span className="start-offer">
            <strong>{t("filmName")}</strong> {shekel(film.shekel)}
          </span>
          <span className="start-sep" aria-hidden="true">
            ·
          </span>
          <span className="start-offer">
            <strong>{t("albumName")}</strong> {shekel(album.shekel)}, {t("arriveAlbumNote")}
          </span>
        </div>
        <Link className="btn btn-primary btn-lg mk-reveal" style={delay(4)} href="/journey">
          {t("start")}
        </Link>
      </div>
    </section>
  );
}
