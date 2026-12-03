import "@/styles/home-v2.css";

import { getTranslations } from "next-intl/server";

import { HomeArrive } from "./arrive";
import { HomeFaq } from "./faq";
import { HomeFilm } from "./film";
import { HomeFooter } from "./footer";
import { HomeHeader } from "./header";
import { HomeHow } from "./how";
import { HomeKeepsake } from "./keepsake";
import { HomeMotion } from "./motion";
import { HomePlans } from "./plans";
import { HomeSpine } from "./spine";
import { HomeRouteHero } from "@/components/route/hero-map";

const NOSCRIPT = `.home-v2 .mk-reveal,.home-v2 .mk-pin,.home-v2 .mk-photo-enter,.home-v2 .keep-items .keep-item,.home-v2 .hero-art img.base{opacity:1!important;transform:none!important}.home-v2 .mk-draw,.home-v2 .mk-draw-second,.home-v2 .seg{stroke-dashoffset:0!important}`;

export async function HomeV2() {
  const t = await getTranslations("HomeV2");
  return (
    <div className="home-v2">
      <a className="skip" href="#main">
        {t("skip")}
      </a>
      <HomeSpine />
      <HomeHeader />
      <main id="main">
        <HomeRouteHero title={t("heroTitle")} station={t("stationHero")} />
        <HomeHow />
        <HomeFilm />
        <HomeKeepsake />
        <HomePlans />
        <HomeFaq />
        <HomeArrive />
      </main>
      <HomeFooter />
      <HomeMotion />
      <noscript>
        <style>{NOSCRIPT}</style>
      </noscript>
    </div>
  );
}
