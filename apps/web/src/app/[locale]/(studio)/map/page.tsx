import { redirect } from "@/i18n/navigation";
import { getLocale } from "next-intl/server";

/** The studio sample now opens the atlas. One family route, one map. */
export default async function MapPage() {
  redirect({ href: "/journey/map", locale: await getLocale() });
}
