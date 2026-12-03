import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";

import { HomeV2 } from "@/components/home/home-v2";
import { Landing } from "@/components/landing";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  if (locale === "he") {
    const t = await getTranslations("HomeV2");
    return { title: t("metaTitle"), description: t("metaDescription") };
  }
  return {
    title: "משם לכאן — הדרך שעשו הוריכם, על מפה אחת",
    description:
      "מפה אינטראקטיבית של מסע המשפחה, תמונות ישנות שחוזרות לנוע בסרט, ואלבום עם קישור לסרט.",
  };
}

export default async function HomePage() {
  const locale = await getLocale();
  if (locale !== "he") return <Landing />;
  return <HomeV2 />;
}
