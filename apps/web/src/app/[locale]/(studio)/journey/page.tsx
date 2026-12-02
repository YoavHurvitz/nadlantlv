import { getTranslations } from "next-intl/server";

import { JourneyForm } from "@/components/journey-form";

export default async function JourneyPage() {
  const t = await getTranslations("Journey");

  return (
    <section className="space-y-6">
      <h1 className="studio-title">{t("title")}</h1>
      <p className="studio-muted max-w-prose">{t("body")}</p>
      <JourneyForm />
    </section>
  );
}
