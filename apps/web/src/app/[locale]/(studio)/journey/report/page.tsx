import { getTranslations } from "next-intl/server";

import { ResearchReport } from "@/components/research/report";

export async function generateMetadata() {
  const t = await getTranslations("Research");
  return { title: t("reportTitle") };
}

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string }>;
}) {
  const { family } = await searchParams;
  return <ResearchReport familyId={family ?? null} />;
}
