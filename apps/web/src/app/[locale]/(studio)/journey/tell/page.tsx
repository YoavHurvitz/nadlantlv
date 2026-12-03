import { getTranslations } from "next-intl/server";

import { TellFlow } from "@/components/research/tell";

export async function generateMetadata() {
  const t = await getTranslations("Research");
  return { title: t("tellTitle") };
}

export default async function TellPage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string }>;
}) {
  const { family } = await searchParams;
  return <TellFlow familyId={family ?? null} />;
}
