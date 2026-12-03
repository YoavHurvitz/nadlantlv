import { getTranslations } from "next-intl/server";

import { InviteCard } from "@/components/research/invite";

export async function generateMetadata() {
  const t = await getTranslations("Research");
  return { title: t("inviteTitle") };
}

export default async function InvitePage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string }>;
}) {
  const { family } = await searchParams;
  return <InviteCard familyId={family ?? null} />;
}
