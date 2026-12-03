import { getTranslations } from "next-intl/server";

import { delay, DraftTag } from "./ui";

const ITEMS = [
  { n: "א", title: "promise1Title", body: "promise1Body" },
  { n: "ב", title: "promise2Title", body: "promise2Body" },
  { n: "ג", title: "promise3Title", body: "promise3Body" },
  { n: "ד", title: "promise4Title", body: "promise4Body" },
] as const;

export async function HomePromise() {
  const t = await getTranslations("HomeV2");
  const draft = await getTranslations("HomeDraft");
  return (
    <section
      className="section"
      id="promise"
      aria-labelledby="promise-title"
      data-station={t("stationPromise")}
      data-n="10"
    >
      <div className="wrap">
        <div className="section-head">
          <p className="kicker mk-reveal">{t("promiseKicker")}</p>
          <h2 id="promise-title" className="mk-reveal" style={delay(1)}>
            {t("promiseTitle")}
          </h2>
        </div>
        <ol className="promise-list">
          {ITEMS.map((item, index) => (
            <li key={item.n} className="mk-reveal" style={delay(index)}>
              <span className="num">{item.n}</span>
              <h3>{t(item.title)}</h3>
              <p>{t(item.body)}</p>
            </li>
          ))}
          <li className="mk-reveal" style={delay(4)}>
            <span className="num">ה</span>
            <h3>{t("promise5Title")}</h3>
            <p>
              {t("promise5Lead")} {draft("deleteOnRequest")}.{" "}
              <DraftTag>{draft("deleteLegalTag")}</DraftTag>
            </p>
          </li>
        </ol>
      </div>
    </section>
  );
}
