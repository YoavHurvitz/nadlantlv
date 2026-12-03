import { getTranslations } from "next-intl/server";

import { Checkout } from "@/components/offer/checkout";

export async function generateMetadata() {
  const t = await getTranslations("Offer");
  return { title: t("summaryTitle"), robots: { index: false, follow: false } };
}

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string }>;
}) {
  const { family } = await searchParams;
  return <Checkout familyId={family ?? null} />;
}
