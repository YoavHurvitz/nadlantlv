import { getTranslations } from "next-intl/server";
import { RouteWaypoints, StateKeepsakeBox } from "@fj/design-system";

import { Link } from "@/i18n/navigation";
import { DEFAULT_OFFER_ID } from "@/lib/offers";

import { delay, homeOffers, shekel } from "./ui";

export async function HomePlans() {
  const t = await getTranslations("HomeV2");
  const draft = await getTranslations("HomeDraft");
  const { film, album, pages } = homeOffers();
  return (
    <section
      className="section band-parchment"
      id="plans"
      aria-labelledby="plans-title"
      data-station={t("stationPlans")}
      data-n="05"
    >
      <div className="wrap">
        <div className="section-head">
          <p className="kicker mk-reveal">{t("plansKicker")}</p>
          <h2 id="plans-title" className="mk-reveal" style={delay(1)}>
            {t("plansTitle")}
          </h2>
          <p className="mk-reveal" style={delay(2)}>
            {draft("plansLede")}
          </p>
        </div>
        <div className="plans plans-2">
          <article
            className={`plan mk-reveal${DEFAULT_OFFER_ID === film.id ? " featured" : ""}`}
            style={delay(0)}
          >
            <div className="plan-mark">
              <RouteWaypoints size="auto" />
            </div>
            <h3>{t("filmName")}</h3>
            <p className="for">{t("filmFor")}</p>
            <div className="price">{shekel(film.shekel)}</div>
            <ul>
              <li>{t("filmItem1")}</li>
              <li>{t("filmItem2")}</li>
              <li>{t("filmItem3")}</li>
              <li>{t("filmItem4")}</li>
            </ul>
            <Link className="btn btn-secondary" href="/journey">
              {t("start")}
            </Link>
          </article>
          <article
            className={`plan mk-reveal${DEFAULT_OFFER_ID === album.id ? " featured" : ""}`}
            style={delay(1)}
          >
            <div className="plan-mark">
              <StateKeepsakeBox size="auto" />
            </div>
            <h3>{t("albumName")}</h3>
            <p className="for">{t("albumFor")}</p>
            <div className="price">{shekel(album.shekel)}</div>
            <ul>
              <li className="inherit">{t("albumInherit")}</li>
              <li>{t("albumItem2", { pages: String(pages) })}</li>
              <li>{t("albumItem3")}</li>
              <li>{t("albumItem4")}</li>
            </ul>
            <Link className="btn btn-primary" href="/journey">
              {t("start")}
            </Link>
          </article>
        </div>
        <p className="plans-note">{t("plansAbroad")}</p>
      </div>
    </section>
  );
}
