/**
 * Earlier keepsake reel. The main composition is MapStory (FamilyStory).
 * This component is not registered in Root.
 */
import { AbsoluteFill, Img, Sequence, interpolate, useCurrentFrame } from "remotion";

import { ROUTE_FRAMES, TITLE_FRAMES, type KeepsakeFilmProps, type MapPoint } from "./plan";

function TitleCard({ title }: { title: string }) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#1c1917",
        color: "#fafaf9",
        justifyContent: "center",
        alignItems: "center",
        opacity,
      }}
    >
      <h1 style={{ fontSize: 84, fontWeight: 600, margin: 0 }}>{title}</h1>
    </AbsoluteFill>
  );
}

function ClipCard({ src }: { src: string }) {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 90], [1, 1.06], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: "#1c1917" }}>
      <Img
        src={src}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale})` }}
      />
    </AbsoluteFill>
  );
}

function RouteCard({ route }: { route: MapPoint[] }) {
  const frame = useCurrentFrame();
  const step = Math.max(1, Math.floor(ROUTE_FRAMES / Math.max(route.length, 1)));
  const visible = route.length === 0 ? 0 : Math.min(route.length, 1 + Math.floor(frame / step));
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#1c1917",
        color: "#fafaf9",
        justifyContent: "center",
        padding: 120,
      }}
    >
      {route.slice(0, visible).map((stop) => (
        <div key={`${stop.placeName}-${stop.year ?? "x"}`} style={{ fontSize: 48, marginTop: 18 }}>
          {stop.year ? `${stop.year}  ·  ` : ""}
          {stop.placeName}
        </div>
      ))}
    </AbsoluteFill>
  );
}

export function KeepsakeFilm({ title, clips, route }: KeepsakeFilmProps) {
  const starts: number[] = [];
  let cursor = TITLE_FRAMES;
  for (const clip of clips) {
    starts.push(cursor);
    cursor += clip.durationInFrames;
  }

  return (
    <AbsoluteFill>
      <Sequence durationInFrames={TITLE_FRAMES}>
        <TitleCard title={title} />
      </Sequence>
      {clips.map((clip, index) => (
        <Sequence
          key={`${clip.src}-${index}`}
          from={starts[index]}
          durationInFrames={clip.durationInFrames}
        >
          <ClipCard src={clip.src} />
        </Sequence>
      ))}
      <Sequence from={cursor} durationInFrames={ROUTE_FRAMES}>
        <RouteCard route={route} />
      </Sequence>
    </AbsoluteFill>
  );
}
