import { getTranslations } from "next-intl/server";

import { Findings } from "@/components/research/findings";

export async function generateMetadata() {
  const t = await getTranslations("Research");
  return { title: t("findingsTitle") };
}

export default async function FindingsPage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string }>;
}) {
  const { family } = await searchParams;
  return <Findings familyId={family ?? null} />;
}
