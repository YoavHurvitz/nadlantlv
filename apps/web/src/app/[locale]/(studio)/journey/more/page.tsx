import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";

import { DeepenTree } from "@/components/route/deepen-tree";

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
    <main className="rd-more">
      <p className="kicker">{t("deepenKicker")}</p>
      <h1>{t("deepenTitle")}</h1>
      <p>{t("deepenLede")}</p>
      <section>
        <h2>{t("deepenTree")}</h2>
        <DeepenTree familyId={family ?? undefined} />
      </section>
      <section>
        <h2>{t("deepenPhotos")}</h2>
        <p>{t("deepenPhotosBody")}</p>
        <Link href={`/upload${familyQuery}`}>{t("deepenPhotosLink")}</Link>
      </section>
      <section>
        <h2>{t("deepenQuestions")}</h2>
        <p>{t("deepenQuestionsBody")}</p>
        <Link href={`/journey/findings${familyQuery}`}>{t("deepenQuestionsLink")}</Link>
      </section>
      <p>
        <Link className="btn btn-primary" href={`/checkout${familyQuery}`}>
          {t("deepenSkip")}
        </Link>
      </p>
    </main>
  );
}
