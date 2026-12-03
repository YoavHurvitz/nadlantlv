import { KitMark } from "./kit-mark";

export function FramedPhoto({
  src,
  alt,
  frame,
  entering,
}: {
  src: string;
  alt: string;
  frame: string;
  entering?: boolean;
}) {
  return (
    <div className={entering ? "album-shot is-play" : "album-shot"}>
      {/* User photos are local /api/media paths or public storage URLs. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className={entering ? "album-photo mk-photo-enter" : "album-photo"}
      />
      <KitMark svg={frame} className="kit-svg" />
    </div>
  );
}
