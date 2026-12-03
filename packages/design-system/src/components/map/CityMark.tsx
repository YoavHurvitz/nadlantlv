import { cityMarks, SkylineGeneric, type IllustrationProps } from "../../illustrations";
import { cx } from "../../lib/cx";

/** Lower-case English transliteration, hyphenated: "Tel Aviv" → "tel-aviv", "Be'er Sheva" → "beer-sheva". */
export function citySlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const ALIASES: Record<string, string> = {
  odessa: "odesa",
  kiev: "kyiv",
  kharkov: "kharkiv",
  beersheba: "beer-sheva",
  "be-er-sheva": "beer-sheva",
  "addis-abeba": "addis-ababa",
  sana: "sanaa",
};

export function hasCityMark(slug: string): boolean {
  const s = ALIASES[slug] ?? slug;
  return s in cityMarks;
}

export interface CityMarkProps extends Omit<IllustrationProps, "title"> {
  /** City slug or English name. Unknown cities fall back to the generic mark — never a look-alike city. */
  city: string;
  /** Visible label under the mark (Amatic SC). The mark itself stays decorative. */
  label?: string;
  year?: string | number;
}

/** Architecture-only skyline. Israeli destinations carry the small wine arrival ring; origins don't. */
export function CityMark({ city, label, year, size = 200, className, ...rest }: CityMarkProps) {
  const slug = ALIASES[citySlug(city)] ?? citySlug(city);
  const Mark = cityMarks[slug] ?? SkylineGeneric;
  return (
    <figure
      className={cx("mkds-city", className)}
      data-city={slug}
      data-generic={Mark === SkylineGeneric || undefined}
    >
      <Mark size={size} {...rest} />
      {label ? (
        <figcaption className="mkds-city__label">
          {label}
          {year ? <span className="mkds-city__year">{year}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
