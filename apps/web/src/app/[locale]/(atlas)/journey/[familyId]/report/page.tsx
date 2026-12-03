import { getLocale, getTranslations } from "next-intl/server";

import { FamilyReport } from "@/components/atlas/family-report";
import { PrivateJourney } from "@/components/atlas/private-journey";
import { isUuid } from "@/lib/album-server";
import type { AtlasLang } from "@/lib/atlas-types";
import { loadFamilyView } from "@/lib/family-access";
import { readViewToken } from "@/lib/view-cookie";

export async function generateMetadata() {
  const t = await getTranslations("Report");
  return {
    title: t("metaTitle"),
    robots: { index: false, follow: false },
    referrer: "no-referrer" as const,
  };
}

export default async function JourneyReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ familyId: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const locale = asLang(await getLocale());
  const { familyId } = await params;
  const { t } = await searchParams;
  if (!isUuid(familyId)) return <PrivateJourney locale={locale} />;
  const token = (await readViewToken(familyId)) ?? (t && t.length <= 200 ? t : null);
  const view = token ? await loadFamilyView(familyId, token) : null;
  if (!view) return <PrivateJourney locale={locale} />;
  return <FamilyReport initial={view} locale={locale} linkToken={t ?? null} />;
}

function asLang(locale: string): AtlasLang {
  if (locale === "en" || locale === "ru") return locale;
  return "he";
}
