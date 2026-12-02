import { getTranslations } from "next-intl/server";
import { sampleFilmProps } from "@fj/film/plan";

import { JourneyMap } from "@/components/journey-map";

export default async function MapPage() {
  const t = await getTranslations("Map");
  const stops = sampleFilmProps.route;

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold">{t("title")}</h1>
      <p className="text-sm leading-6 text-stone-600">{t("note")}</p>
      <JourneyMap stops={stops} />
      <h2 className="text-sm font-medium">{t("stops")}</h2>
      <ol className="space-y-1 text-sm">
        {stops.map((stop) => (
          <li key={`${stop.placeName}-${stop.year ?? "x"}`}>
            {stop.year ? `${stop.year} · ` : ""}
            {stop.placeName}
          </li>
        ))}
      </ol>
    </section>
  );
}
