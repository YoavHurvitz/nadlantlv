import { getLocale } from "next-intl/server";

import { redirect } from "@/i18n/navigation";

/** The long intake is gone. The short fields sit on the homepage map. */
export default async function JourneyPage() {
  const locale = await getLocale();
  redirect({ href: "/?fields=1", locale });
}
