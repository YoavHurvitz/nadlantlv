import Image from "next/image";
import { getTranslations } from "next-intl/server";
import {
  CartoucheMark,
  InviteLetter,
  LanguageSwitchMark,
  MicrophoneArchival,
} from "@fj/design-system";

import { delay, ExampleTag } from "./ui";

export async function HomeMemory() {
  const t = await getTranslations("HomeV2");
  return (
    <section
      className="section"
      id="memory"
      aria-labelledby="memory-title"
      data-station={t("stationMemory")}
      data-n="06"
    >
      <div className="wrap">
        <div className="section-head">
          <p className="kicker mk-reveal">{t("memoryKicker")}</p>
          <h2 id="memory-title" className="mk-reveal" style={delay(1)}>
            {t("memoryTitle")}
          </h2>
          <p className="mk-reveal" style={delay(2)}>
            {t("memoryLede")}
          </p>
        </div>
        <div className="memory-grid">
          <article className="card mk-reveal" style={delay(0)}>
            <div className="card-mark">
              <MicrophoneArchival size="auto" />
            </div>
            <h3>{t("memoryQTitle")}</h3>
            <p>{t("memoryQBody")}</p>
            <ul className="qlist">
              <li>{t("memoryQ1")}</li>
              <li>{t("memoryQ2")}</li>
              <li>{t("memoryQ3")}</li>
            </ul>
          </article>
          <article className="card mk-reveal" style={delay(1)}>
            <div className="card-mark">
              <CartoucheMark size="auto" />
            </div>
            <h3>{t("memoryCTitle")}</h3>
            <p>{t("memoryCBody")}</p>
            <ul className="conf-list">
              <li>
                <span className="conf-dot conf-documented" />
                <strong>{t("confDocumented")}</strong>
                <span>{t("confDocumentedBody")}</span>
              </li>
              <li>
                <span className="conf-dot conf-probable" />
                <strong>{t("confProbable")}</strong>
                <span>{t("confProbableBody")}</span>
              </li>
              <li>
                <span className="conf-dot conf-tradition" />
                <strong>{t("confTradition")}</strong>
                <span>{t("confTraditionBody")}</span>
              </li>
              <li>
                <span className="conf-dot conf-guess" />
                <strong>{t("confGuess")}</strong>
                <span>{t("confGuessBody")}</span>
              </li>
            </ul>
          </article>
          <article className="card mk-reveal" style={delay(2)}>
            <div className="card-mark">
              <InviteLetter size="auto" />
            </div>
            <h3>{t("memoryTreeTitle")}</h3>
            <p>{t("memoryTreeBody")}</p>
          </article>
          <article className="card mk-reveal" style={delay(3)}>
            <div className="card-mark">
              <LanguageSwitchMark size="auto" />
            </div>
            <h3>{t("memoryLangTitle")}</h3>
            <p>{t("memoryLangBody")}</p>
            <div className="lang-row" aria-label={t("memoryLangTitle")}>
              <span>{t("langHe")}</span>
              <span lang="ru">{t("langRu")}</span>
              <span lang="en">{t("langEn")}</span>
            </div>
          </article>
        </div>
        <div className="memory-photo">
          <figure className="frame mk-reveal" style={{ margin: 0 }}>
            <Image
              src="/home/two-generations.jpg"
              alt={t("memoryPhotoAlt")}
              width={1280}
              height={720}
            />
          </figure>
          <p className="mk-reveal muted" style={delay(1)}>
            {t("memoryPhotoCaption")} <ExampleTag>{t("exampleScene")}</ExampleTag>
          </p>
        </div>
      </div>
    </section>
  );
}
