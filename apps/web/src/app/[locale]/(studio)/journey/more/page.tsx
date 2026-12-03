import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";

import { DeepenTree } from "@/components/route/deepen-tree";

import "@/styles/more.css";

export async function generateMetadata() {
  const t = await getTranslations("HomeV2");
  return { title: t("deepenTitle"), robots: { index: false, follow: false } };
}

export default async function MorePage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string }>;
}) {
  const { family } = await searchParams;
  const t = await getTranslations("HomeV2");
  const familyQuery = family ? `?family=${family}` : "";
  return (
    <div className="rd-more">
      <h1>{t("deepenTitle")}</h1>
      <p>{t("deepenLede")}</p>
      <section>
        <h2>{t("deepenTree")}</h2>
        <DeepenTree familyId={family ?? undefined} />
      </section>
      <section>
        <h2>{t("deepenPhotos")}</h2>
        <p>{t("deepenPhotosBody")}</p>
        <Link className="rd-more-link" href={`/upload${familyQuery}`}>
          {t("deepenPhotosLink")}
        </Link>
      </section>
      <section>
        <h2>{t("deepenQuestions")}</h2>
        <p>{t("deepenQuestionsBody")}</p>
        <Link className="rd-more-link" href={`/journey/findings${familyQuery}`}>
          {t("deepenQuestionsLink")}
        </Link>
      </section>
      <Link className="rd-more-primary" href={`/checkout${familyQuery}`}>
        {t("deepenSkip")}
      </Link>
    </div>
  );
}
