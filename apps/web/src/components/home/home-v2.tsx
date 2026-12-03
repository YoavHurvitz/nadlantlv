import "@/styles/home-v2.css";

import { getTranslations } from "next-intl/server";

import { HomeArrive } from "./arrive";
import { HomeAtlas } from "./atlas";
import { HomeFaq } from "./faq";
import { HomeFilm } from "./film";
import { HomeFooter } from "./footer";
import { HomeHeader } from "./header";
import { HomeHero } from "./hero";
import { HomeHow } from "./how";
import { HomeKeepsake } from "./keepsake";
import { HomeMemory } from "./memory";
import { HomeMotion } from "./motion";
import { HomeOrigins } from "./origins";
import { HomePlans } from "./plans";
import { HomePromise } from "./promise";
import { HomeSpine } from "./spine";
import { HomeWho } from "./who";
import { HomeWhy } from "./why";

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
        <HomeHero />
        <HomeOrigins />
        <HomeWhy />
        <HomeHow />
        <HomeAtlas />
        <HomeFilm />
        <HomeMemory />
        <HomeKeepsake />
        <HomeWho />
        <HomePlans />
        <HomePromise />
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
