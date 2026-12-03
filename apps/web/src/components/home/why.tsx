import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { delay, ExampleTag } from "./ui";

export async function HomeWhy() {
  const t = await getTranslations("HomeV2");
  const draft = await getTranslations("HomeDraft");
  return (
    <section
      className="section"
      id="why"
      aria-labelledby="why-title"
      data-station={t("stationWhy")}
      data-n="02"
    >
      <div className="wrap why-grid">
        <div className="why-copy">
          <p className="kicker mk-reveal">{t("whyKicker")}</p>
          <h2 id="why-title" className="mk-reveal" style={delay(1)}>
            {t("whyTitle")}
          </h2>
          <p className="lede mk-reveal" style={delay(2)}>
            {t("whyLede")}
          </p>
          <p className="mk-reveal" style={delay(3)}>
            {t("whyBody")}
          </p>
          <p className="why-quiet mk-reveal" style={delay(4)}>
            {draft("whyQuietLead")}
            {draft("noCreditCard")}.
          </p>
        </div>
        <div className="drawer" data-play="view">
          <div className="frame base mk-reveal">
            <Image
              src="/home/grandfather-album.jpg"
              alt={t("whyPhotoAlt")}
              width={1100}
              height={825}
            />
          </div>
          <figure className="print p1 mk-photo-enter">
            <Image
              src="/home/rachel-before.jpg"
              alt={t("whyRachelAlt")}
              width={864}
              height={1152}
            />
            <figcaption>{t("whyRachelCap")}</figcaption>
          </figure>
          <figure className="print p2 mk-photo-enter">
            <Image src="/home/abraham.jpg" alt={t("whyAbrahamAlt")} width={700} height={933} />
            <figcaption>{t("whyAbrahamCap")}</figcaption>
          </figure>
          <figure className="print p3 mk-photo-enter">
            <Image
              src="/home/children-haifa.jpg"
              alt={t("whyChildrenAlt")}
              width={1000}
              height={750}
            />
            <figcaption>{t("whyChildrenCap")}</figcaption>
          </figure>
          <ExampleTag>{t("examplePhotos")}</ExampleTag>
        </div>
      </div>
    </section>
  );
}
