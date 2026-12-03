import { getTranslations } from "next-intl/server";
import {
  SkylineAddisAbaba,
  SkylineBaghdad,
  SkylineCasablanca,
  SkylineHaifa,
  SkylineKyiv,
  SkylineSanaa,
  SkylineWarsaw,
  type IllustrationProps,
} from "@fj/design-system";

import type { ComponentType } from "react";

import { delay } from "./ui";

const CITIES: {
  Mark: ComponentType<IllustrationProps>;
  key:
    | "cityCasablanca"
    | "cityBaghdad"
    | "citySanaa"
    | "cityWarsaw"
    | "cityAddis"
    | "cityKyiv"
    | "cityHere";
  dest?: boolean;
}[] = [
  { Mark: SkylineCasablanca, key: "cityCasablanca" },
  { Mark: SkylineBaghdad, key: "cityBaghdad" },
  { Mark: SkylineSanaa, key: "citySanaa" },
  { Mark: SkylineWarsaw, key: "cityWarsaw" },
  { Mark: SkylineAddisAbaba, key: "cityAddis" },
  { Mark: SkylineKyiv, key: "cityKyiv" },
  { Mark: SkylineHaifa, key: "cityHere", dest: true },
];

export async function HomeOrigins() {
  const t = await getTranslations("HomeV2");
  return (
    <section className="origins-band" aria-label={t("originsLabel")} data-play="view" id="origins">
      <div className="wrap">
        <div className="origins-row">
          <svg
            className="origins-line"
            viewBox="0 0 1000 30"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <mask
                id="hv2-origins-draw"
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width="1000"
                height="30"
              >
                <path
                  className="mk-draw"
                  pathLength={100}
                  d="M1000 15 L0 15"
                  stroke="#fff"
                  strokeWidth={12}
                  fill="none"
                />
              </mask>
            </defs>
            <path
              d="M1000 15 L0 15"
              stroke="var(--mk-wine)"
              strokeWidth={2}
              strokeDasharray="1.2 9"
              strokeLinecap="round"
              fill="none"
              mask="url(#hv2-origins-draw)"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {CITIES.map((city, index) => (
            <div
              key={city.key}
              className={`origin mk-reveal${city.dest ? " dest" : ""}`}
              style={delay(index)}
            >
              <city.Mark size="auto" />
              <span className="label">{t(city.key)}</span>
            </div>
          ))}
        </div>
        <p className="origins-caption mk-reveal">{t("originsCaption")}</p>
      </div>
    </section>
  );
}
