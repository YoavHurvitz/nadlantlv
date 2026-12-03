import { getLocale, getTranslations } from "next-intl/server";

import { FamilyAtlas } from "@/components/atlas/family-atlas";
import { PrivateJourney } from "@/components/atlas/private-journey";
import { JourneyAtlas } from "@/components/atlas/journey-atlas";
import { isUuid } from "@/lib/album-server";
import { getDemoAtlas } from "@/lib/atlas-demo";
import type { AtlasLang } from "@/lib/atlas-types";
import { loadFamilyView } from "@/lib/family-access";
import { readViewToken } from "@/lib/view-cookie";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ family?: string }>;
}) {
  const t = await getTranslations("Atlas");
  const { family } = await searchParams;
  return {
    title: t("title"),
    description: family ? t("representative") : t("demo"),
    robots: family ? { index: false, follow: false } : undefined,
    referrer: family ? "no-referrer" : undefined,
  };
}

export default async function JourneyMapPage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string; t?: string }>;
}) {
  const locale = asLang(await getLocale());
  const { family, t } = await searchParams;
  if (family && isUuid(family)) {
    const token = (await readViewToken(family)) ?? (t && t.length <= 200 ? t : null);
    const view = token ? await loadFamilyView(family, token) : null;
    if (!view) return <PrivateJourney locale={locale} />;
    return <FamilyAtlas initial={view} locale={locale} linkToken={t ?? null} />;
  }
  return <JourneyAtlas demo={getDemoAtlas()} locale={locale} />;
}

function asLang(locale: string): AtlasLang {
  if (locale === "en" || locale === "ru") return locale;
  return "he";
}
