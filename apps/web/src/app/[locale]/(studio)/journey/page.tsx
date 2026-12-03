import { getTranslations } from "next-intl/server";

import { JourneyForm } from "@/components/journey-form";

export async function generateMetadata() {
  const t = await getTranslations("Research");
  return { title: t("namesTitle") };
}

export default async function JourneyPage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string }>;
}) {
  const { family } = await searchParams;
  return <JourneyForm familyId={family ?? null} />;
}
