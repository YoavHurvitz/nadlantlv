import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default async function HomePage() {
  const t = await getTranslations("Home");

  return (
    <section className="space-y-6">
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p className="max-w-prose leading-7 text-stone-700">{t("body")}</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/upload">{t("upload")}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/map">{t("map")}</Link>
        </Button>
      </div>
    </section>
  );
}
