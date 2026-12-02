"use client";

import { useEffect, useRef } from "react";

type Stop = {
  placeName: string;
  lat: number;
  lng: number;
  year?: number;
};

const STYLE = "https://tiles.openfreemap.org/styles/liberty";

export function JourneyMap({ stops }: { stops: Stop[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container || stops.length === 0) return;

    let map: { remove: () => void } | null = null;
    let cancelled = false;

    void (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled) return;
      // Next bundles the library away from its worker file. Serve the real worker from public/.
      maplibre.setWorkerUrl("/maplibre-gl-worker.js");
      const created = new maplibre.Map({
        container,
        style: STYLE,
        center: [stops[0].lng, stops[0].lat],
        zoom: 3,
      });
      map = created;
      created.addControl(new maplibre.NavigationControl(), "top-right");
      created.on("load", () => {
        created.addSource("route", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: stops.map((stop) => [stop.lng, stop.lat]),
            },
          },
        });
        created.addLayer({
          id: "route",
          type: "line",
          source: "route",
          paint: { "line-color": "#9a3412", "line-width": 3 },
        });
        for (const stop of stops) {
          const label = stop.year ? `${stop.placeName} · ${stop.year}` : stop.placeName;
          new maplibre.Marker()
            .setLngLat([stop.lng, stop.lat])
            .setPopup(new maplibre.Popup({ offset: 24 }).setText(label))
            .addTo(created);
        }
        const bounds = new maplibre.LngLatBounds();
        for (const stop of stops) bounds.extend([stop.lng, stop.lat]);
        created.fitBounds(bounds, { padding: 48, maxZoom: 6 });
      });
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [stops]);

  return (
    <div ref={ref} dir="ltr" className="h-[420px] w-full rounded-md border border-stone-300" />
  );
}
