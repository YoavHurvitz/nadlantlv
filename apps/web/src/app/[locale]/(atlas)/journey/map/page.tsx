import { getLocale, getTranslations } from "next-intl/server";

import { JourneyAtlas } from "@/components/atlas/journey-atlas";
import { getDemoAtlas } from "@/lib/atlas-demo";
import type { AtlasLang } from "@/lib/atlas-types";

export async function generateMetadata() {
  const t = await getTranslations("Atlas");
  return { title: t("title"), description: t("representative") };
}

export default async function JourneyMapPage() {
  const locale = asLang(await getLocale());
  return <JourneyAtlas demo={getDemoAtlas()} locale={locale} />;
}

function asLang(locale: string): AtlasLang {
  if (locale === "en" || locale === "ru") return locale;
  return "he";
}
