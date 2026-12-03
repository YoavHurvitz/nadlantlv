import { getTranslations } from "next-intl/server";

import { delay, DraftTag, homeOffers } from "./ui";

export async function HomeFaq() {
  const t = await getTranslations("HomeV2");
  const draft = await getTranslations("HomeDraft");
  const { film, album, pages } = homeOffers();
  const plain = [
    ["faqPhotosQ", "faqPhotosA"],
    ["faqAiQ", "faqAiA"],
  ] as const;
  const afterPrice = [
    ["faqSendQ", "faqSendA"],
    ["faqYearsQ", "faqYearsA"],
  ] as const;
  return (
    <section
      className="section band-parchment faq"
      id="faq"
      aria-labelledby="faq-title"
      data-station={t("stationFaq")}
      data-n="06"
    >
      <div className="wrap faq-grid">
        <div>
          <p className="kicker mk-reveal">{t("faqKicker")}</p>
          <h2 id="faq-title" className="mk-reveal" style={delay(1)}>
            {t("faqTitle")}
          </h2>
        </div>
        <div className="mk-reveal" style={delay(1)}>
          {plain.map(([q, a]) => (
            <details key={q}>
              <summary>{t(q)}</summary>
              <p className="answer">{t(a)}</p>
            </details>
          ))}
          <details>
            <summary>{t("faqPriceQ")}</summary>
            <p className="answer">
              {t("faqPriceA", {
                film: String(film.shekel),
                pages: String(pages),
                album: String(album.shekel),
              })}
            </p>
          </details>
          {afterPrice.map(([q, a]) => (
            <details key={q}>
              <summary>{t(q)}</summary>
              <p className="answer">{t(a)}</p>
            </details>
          ))}
          <details>
            <summary>{t("faqLangQ")}</summary>
            <p className="answer">
              {t("faqLangA")} <DraftTag>{draft("languagesTag")}</DraftTag>
            </p>
          </details>
          <details>
            <summary>{draft("sharingQuestion")}</summary>
            <p className="answer">
              {draft("sharingAnswer")} <DraftTag>{draft("sharingLegalTag")}</DraftTag>
            </p>
          </details>
          <details>
            <summary>{t("faqGiftQ")}</summary>
            <p className="answer">{t("faqGiftA")}</p>
          </details>
          <details>
            <summary>{t("faqAbroadQ")}</summary>
            <p className="answer">{t("faqAbroadA")}</p>
          </details>
          <details>
            <summary>{draft("paymentQuestion")}</summary>
            <p className="answer">
              {draft("paymentAnswer")} <DraftTag>{draft("paymentTag")}</DraftTag>
            </p>
          </details>
          <details>
            <summary>{draft("deliveryQuestion")}</summary>
            <p className="answer">
              {draft("deliveryAnswer")} <DraftTag>{draft("deliveryTag")}</DraftTag>
            </p>
          </details>
        </div>
      </div>
    </section>
  );
}
