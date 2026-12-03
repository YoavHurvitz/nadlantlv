import type { ReactNode } from "react";
import { cx } from "../../lib/cx";
import { PhotoFrame } from "../photo/PhotoFrame";

export interface PlaceCardProps {
  place: string;
  year?: string | number;
  /** origin «משם», waypoint «תחנה», destination «לכאן», secondOrigin «מוצא נוסף». */
  kind?: "origin" | "waypoint" | "destination" | "secondOrigin";
  kindLabel?: string;
  photo?: { src: string; alt: string };
  note?: ReactNode;
  action?: ReactNode;
  /** The card follows the document direction (RTL for Hebrew). */
  dir?: "rtl" | "ltr";
  className?: string;
}

const KIND_HE = {
  origin: "משם",
  waypoint: "תחנה",
  destination: "לכאן",
  secondOrigin: "מוצא נוסף",
} as const;

/** The place card that opens from a pin: place in Amatic, the year in wine, the photo in its frame. */
export function PlaceCard({
  place,
  year,
  kind = "waypoint",
  kindLabel,
  photo,
  note,
  action,
  dir,
  className,
}: PlaceCardProps) {
  return (
    <article className={cx("mkds-place", `mkds-place--${kind}`, className)} dir={dir}>
      <header className="mkds-place__head">
        <span className={cx("mkds-place__dot", `is-${kind}`)} aria-hidden="true" />
        <p className="mkds-place__kind">{kindLabel ?? KIND_HE[kind]}</p>
      </header>
      <h3 className="mkds-place__name">
        {place}
        {year ? <span className="mkds-place__year">{year}</span> : null}
      </h3>
      {photo ? <PhotoFrame src={photo.src} alt={photo.alt} size="sm" settle="static" /> : null}
      {note ? <p className="mkds-place__note">{note}</p> : null}
      {action ? <div className="mkds-place__action">{action}</div> : null}
    </article>
  );
}
