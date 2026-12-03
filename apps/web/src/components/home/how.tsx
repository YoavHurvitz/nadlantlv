import { getTranslations } from "next-intl/server";
import {
  CartoucheMark,
  PinOrigin,
  StateKeepsakePackage,
  StateProcessing,
  StateUpload,
} from "@fj/design-system";

import { delay } from "./ui";

export async function HomeHow() {
  const t = await getTranslations("HomeV2");
  const steps = [
    { Mark: PinOrigin, title: "how1Title", body: "how1Body", crawl: false },
    { Mark: StateUpload, title: "how2Title", body: "how2Body", crawl: false },
    { Mark: CartoucheMark, title: "how3Title", body: "how3Body", crawl: false },
    { Mark: StateProcessing, title: "how4Title", body: "how4Body", crawl: true },
    { Mark: StateKeepsakePackage, title: "how5Title", body: "how5Body", crawl: false },
  ] as const;
  return (
    <section
      className="section band-parchment"
      id="how"
      aria-labelledby="how-title"
      data-station={t("stationHow")}
      data-n="03"
    >
      <div className="wrap">
        <div className="section-head">
          <p className="kicker mk-reveal">{t("howKicker")}</p>
          <h2 id="how-title" className="mk-reveal" style={delay(1)}>
            {t("howTitle")}
          </h2>
          <p className="mk-reveal" style={delay(2)}>
            {t("howLede")}
          </p>
        </div>
        <div className="how-route" data-play="view" aria-hidden="true">
          <svg viewBox="0 0 1000 70" preserveAspectRatio="none">
            <defs>
              <mask
                id="hv2-how-draw"
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width="1000"
                height="70"
              >
                <path
                  className="mk-draw"
                  pathLength={100}
                  d="M900 40 C 820 10, 700 10, 700 40 S 580 70, 500 40 S 380 10, 300 40 S 180 70, 100 40"
                  stroke="#fff"
                  strokeWidth={14}
                  fill="none"
                />
              </mask>
            </defs>
            <path
              d="M900 40 C 820 10, 700 10, 700 40 S 580 70, 500 40 S 380 10, 300 40 S 180 70, 100 40"
              fill="none"
              stroke="var(--mk-wine)"
              strokeWidth={2.4}
              strokeDasharray="1.2 9"
              strokeLinecap="round"
              mask="url(#hv2-how-draw)"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
        <ol className="how-steps">
          {steps.map((step, index) => (
            <li key={step.title} className="how-step mk-reveal" style={delay(index)}>
              <div className={step.crawl ? "mark crawl" : "mark"}>
                <step.Mark size="auto" />
              </div>
              <span className="num">0{index + 1}</span>
              <h3>{t(step.title)}</h3>
              <p>{t(step.body)}</p>
              {step.crawl ? (
                <p className="wait" aria-hidden="true">
                  {t("how4Wait")}
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
