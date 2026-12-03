import { getTranslations } from "next-intl/server";

import { JourneyForm } from "@/components/journey-form";

export default async function JourneyPage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string }>;
}) {
  const t = await getTranslations("Journey");
  const { family } = await searchParams;

  return (
    <section className="space-y-6">
      <h1 className="studio-title">{t("title")}</h1>
      <p className="studio-muted max-w-prose">{t("body")}</p>
      <JourneyForm familyId={family ?? null} />
    </section>
  );
}
