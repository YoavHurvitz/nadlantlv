// GENERATED from assets/illustrations/map/route-waypoints.svg by scripts/gen-illustrations.mjs. Do not edit.
import { Illustration, type IllustrationProps } from "../Illustration";

/** קו מסלול ונקודות דרך — Dotted wine route. Filled origin, open waypoint, ring destination. */
export function RouteWaypoints(props: IllustrationProps) {
  return (
    <Illustration viewBox="0 0 240 160" ratio={0.66667} defaultTitle="קו מסלול ונקודות דרך" {...props}>
      <path d="M28 118 C 70 118, 80 48, 124 48 S 170 130, 212 78" strokeWidth="2.0" strokeDasharray="1.2 8" pathLength="100" stroke="var(--mki-wine)" strokeLinecap="round" strokeLinejoin="round" fill="none" className="mk-route" /><circle cx="28" cy="118" r="7" fill="var(--mki-wine)" /><circle cx="124" cy="48" r="6" strokeWidth="1.5" stroke="var(--mki-wine)" strokeLinecap="round" strokeLinejoin="round" fill="var(--mki-paper)" /><circle cx="212" cy="78" r="10" strokeWidth="1.5" stroke="var(--mki-wine)" strokeLinecap="round" strokeLinejoin="round" fill="none" /><circle cx="212" cy="78" r="3.2" fill="var(--mki-wine)" />
    </Illustration>
  );
}
RouteWaypoints.slug = "route-waypoints" as const;
RouteWaypoints.group = "map" as const;
