import { getTranslations } from "next-intl/server";
import {
  PersonaGift,
  PersonaGrandparent,
  PersonaParent,
  PersonaSelf,
  StateCheckoutParcel,
} from "@fj/design-system";

import { delay } from "./ui";

export async function HomeWho() {
  const t = await getTranslations("HomeV2");
  const people = [
    { Mark: PersonaParent, title: "whoParentTitle", body: "whoParentBody" },
    { Mark: PersonaGrandparent, title: "whoGrandTitle", body: "whoGrandBody" },
    { Mark: PersonaSelf, title: "whoSelfTitle", body: "whoSelfBody" },
    { Mark: PersonaGift, title: "whoGiftTitle", body: "whoGiftBody" },
  ] as const;
  return (
    <section
      className="section"
      id="who"
      aria-labelledby="who-title"
      data-station={t("stationWho")}
      data-n="08"
    >
      <div className="wrap">
        <div className="section-head">
          <p className="kicker mk-reveal">{t("whoKicker")}</p>
          <h2 id="who-title" className="mk-reveal" style={delay(1)}>
            {t("whoTitle")}
          </h2>
        </div>
        <div className="who-grid">
          {people.map((person, index) => (
            <div key={person.title} className="who mk-reveal" style={delay(index)}>
              <person.Mark size="auto" />
              <h3>{t(person.title)}</h3>
              <p>{t(person.body)}</p>
            </div>
          ))}
        </div>
        <div className="gift mk-reveal" id="gift">
          <StateCheckoutParcel className="seal" size="auto" />
          <div>
            <h3>{t("giftTitle")}</h3>
            <p>{t("giftBody")}</p>
          </div>
          <a className="btn btn-on-night" href="#start">
            {t("giftCta")}
          </a>
        </div>
      </div>
    </section>
  );
}
