"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  SkylineCasablanca,
  SkylineGeneric,
  SkylineHaifa,
  SkylineWarsaw,
  useReducedMotion,
  type IllustrationProps,
} from "@fj/design-system";

import type { ComponentType } from "react";

import { delay, ExampleTag } from "./ui";

const STOPS = [
  {
    id: "casablanca",
    Mark: SkylineCasablanca,
    photo: "/home/rachel-before.jpg",
    width: 864,
    height: 1152,
    conf: "documented",
    x: 48,
    y: 464,
    r: 9,
  },
  {
    id: "marseille",
    Mark: SkylineGeneric,
    photo: null,
    width: 0,
    height: 0,
    conf: "probable",
    x: 253,
    y: 269,
    r: 8,
  },
  {
    id: "haifa",
    Mark: SkylineHaifa,
    photo: "/home/couple-haifa.jpg",
    width: 1000,
    height: 750,
    conf: "tradition",
    x: 717,
    y: 480,
    r: 13,
  },
  {
    id: "warsaw",
    Mark: SkylineWarsaw,
    photo: "/home/abraham.jpg",
    width: 700,
    height: 933,
    conf: "documented",
    x: 499,
    y: 61,
    r: 7,
  },
] as const;

type StopId = (typeof STOPS)[number]["id"];

const SEGS = [
  { n: 1, d: "M48 464 C 100 380, 170 300, 253 269", width: 4, dash: "1.2 10" },
  { n: 2, d: "M253 269 C 400 300, 580 390, 717 480", width: 4, dash: "1.2 10" },
  { n: 3, d: "M499 61 C 570 170, 660 300, 717 480", width: 3, dash: "0.9 7.5" },
] as const;

const wait = (ms: number, reduce: boolean) =>
  new Promise((resolve) => setTimeout(resolve, reduce ? 0 : ms));

export function HomeAtlas() {
  const t = useTranslations("HomeV2");
  const reduce = useReducedMotion();
  const [started, setStarted] = useState(false);
  const [reached, setReached] = useState(0);
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState<boolean[]>([false, false, false, false]);
  const [drawn, setDrawn] = useState<boolean[]>([false, false, false]);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState(false);
  const [second, setSecond] = useState(false);

  useEffect(() => {
    const node = document.getElementById("atlas");
    if (!node || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStarted(true);
          setOpen((pins) => pins.map((pin, index) => index === 0 || pin));
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  async function show(index: number) {
    if (reduce) {
      setCurrent(index);
      setOut(false);
      return;
    }
    setOut(true);
    await wait(220, false);
    setCurrent(index);
    await wait(16, false);
    setOut(false);
  }

  async function advance() {
    if (busy) return;
    setStarted(true);
    setOpen((pins) => pins.map((pin, index) => index === 0 || pin));
    if (reached >= 2) return;
    setBusy(true);
    const next = reached + 1;
    setReached(next);
    setDrawn((segs) => segs.map((seg, index) => index === next - 1 || seg));
    await wait(1500, reduce);
    setOpen((pins) => pins.map((pin, index) => index === next || pin));
    await show(next);
    setBusy(false);
  }

  async function otherSide() {
    if (busy) return;
    setBusy(true);
    setDrawn((segs) => segs.map((seg, index) => index === 2 || seg));
    await wait(1500, reduce);
    setOpen((pins) => pins.map((pin, index) => index === 3 || pin));
    await show(3);
    setSecond(true);
    setBusy(false);
  }

  const stop = STOPS[current]!;
  const Mark = stop.Mark as ComponentType<IllustrationProps>;
  const fill = !started ? 0 : reached === 0 ? 0.08 : reached === 1 ? 0.55 : 1;

  return (
    <section
      className="section map-section"
      id="map"
      aria-labelledby="map-title"
      data-station={t("stationMap")}
      data-n="04"
    >
      <div className="wrap">
        <div className="section-head">
          <p className="kicker mk-reveal">{t("mapKicker")}</p>
          <h2 id="map-title" className="mk-reveal" style={delay(1)}>
            {t("mapTitle")}
          </h2>
          <p className="mk-reveal" style={delay(2)}>
            {t("mapLede")}
          </p>
        </div>
        <div className="atlas mk-reveal" id="atlas">
          <div className="atlas-map">
            <div className="frame">
              <div className="atlas-canvas">
                <Image
                  src="/landing/hero-map-base.png"
                  alt=""
                  width={838}
                  height={908}
                  sizes="(max-width: 900px) 100vw, 640px"
                />
                <svg
                  viewBox="0 0 838 720"
                  preserveAspectRatio="xMidYMin slice"
                  role="group"
                  aria-label={t("mapAtlasLabel")}
                >
                  <defs>
                    {SEGS.map((seg) => (
                      <mask
                        key={seg.n}
                        id={`hv2-seg-${seg.n}`}
                        maskUnits="userSpaceOnUse"
                        x="0"
                        y="0"
                        width="838"
                        height="908"
                      >
                        <path
                          className={drawn[seg.n - 1] ? "seg is-drawn" : "seg"}
                          pathLength={100}
                          d={seg.d}
                          stroke="#fff"
                          strokeWidth={20}
                          fill="none"
                          strokeLinecap="round"
                        />
                      </mask>
                    ))}
                  </defs>
                  <g fill="none" stroke="var(--mk-wine)" strokeLinecap="round">
                    {SEGS.map((seg) => (
                      <path
                        key={seg.n}
                        mask={`url(#hv2-seg-${seg.n})`}
                        d={seg.d}
                        strokeWidth={seg.width}
                        strokeDasharray={seg.dash}
                      />
                    ))}
                  </g>
                  {STOPS.map((pin, index) => (
                    <g
                      key={pin.id}
                      className={`atlas-pin${open[index] ? "" : " is-hidden"}${current === index ? " is-current" : ""}`}
                      tabIndex={open[index] ? 0 : -1}
                      role="button"
                      aria-label={t(`stop${cap(pin.id)}Aria`)}
                      onClick={() => {
                        if (open[index]) void show(index);
                      }}
                      onKeyDown={(event) => {
                        if (!open[index]) return;
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          void show(index);
                        }
                      }}
                    >
                      <circle className="hit" cx={pin.x} cy={pin.y} r={26} />
                      <circle
                        className="focus-ring"
                        cx={pin.x}
                        cy={pin.y}
                        r={index === 2 ? 21 : index === 3 ? 16 : 18}
                        fill="none"
                        stroke="var(--mk-ink)"
                        strokeWidth={1.5}
                      />
                      {index === 2 ? (
                        <>
                          <circle
                            cx={pin.x}
                            cy={pin.y}
                            r={13}
                            fill="none"
                            stroke="var(--mk-wine)"
                            strokeWidth={2.5}
                          />
                          <circle cx={pin.x} cy={pin.y} r={4.5} fill="var(--mk-wine)" />
                        </>
                      ) : index === 1 ? (
                        <circle
                          cx={pin.x}
                          cy={pin.y}
                          r={8}
                          fill="var(--mk-paper)"
                          stroke="var(--mk-wine)"
                          strokeWidth={2.5}
                        />
                      ) : (
                        <circle cx={pin.x} cy={pin.y} r={pin.r} fill="var(--mk-wine)" />
                      )}
                    </g>
                  ))}
                </svg>
              </div>
            </div>
            <div className="atlas-timeline" aria-hidden="true">
              <span className="year">1956</span>
              <span className="track">
                <span className="fill" style={{ transform: `scaleX(${fill})` }} />
              </span>
              <span className="year">1957</span>
            </div>
          </div>
          <div className="atlas-panel" aria-live="polite">
            <div className="panel-top">
              <div className="panel-family">{t("mapFamily")}</div>
              <ExampleTag>{t("mapExample")}</ExampleTag>
            </div>
            <div className="panel-body">
              <div className={`panel-view${out ? " is-out" : ""}`}>
                {started ? (
                  <>
                    <div className="panel-skyline">
                      <Mark size="auto" />
                    </div>
                    <div className="muted" style={{ fontSize: ".92rem" }}>
                      {t(`stop${cap(stop.id)}Kind`)}
                    </div>
                    <div className="panel-place">
                      <span className="label">{t(`stop${cap(stop.id)}City`)}</span>
                      <span className="year">{t(`stop${cap(stop.id)}Year`)}</span>
                    </div>
                    <p className="panel-text">{t(`stop${cap(stop.id)}Text`)}</p>
                    <div className="panel-photo">
                      {stop.photo ? (
                        <figure className="print" style={{ margin: 0 }}>
                          <Image
                            src={stop.photo}
                            alt={t(`stop${cap(stop.id)}Alt`)}
                            width={stop.width}
                            height={stop.height}
                          />
                        </figure>
                      ) : (
                        <div className="empty">{t("mapEmpty")}</div>
                      )}
                      <div className="confidence">
                        <span className={`conf-dot conf-${stop.conf}`} />
                        <span>
                          <strong>{t(`stop${cap(stop.id)}Conf`)}</strong>
                          <br />
                          <span className="muted">{t(`stop${cap(stop.id)}Note`)}</span>
                        </span>
                      </div>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
            <div className="panel-nav">
              {reached < 2 ? (
                <button
                  className="btn btn-primary btn-sm"
                  type="button"
                  onClick={() => void advance()}
                >
                  {reached === 0 ? t("mapDepart") : t("mapNext")}
                </button>
              ) : null}
              {reached === 2 && !second ? (
                <button
                  className="btn btn-secondary btn-sm"
                  type="button"
                  onClick={() => void otherSide()}
                >
                  {t("mapSecond")}
                </button>
              ) : null}
            </div>
            <div className="stations" role="group" aria-label={t("mapStations")}>
              {STOPS.map((pin, index) => (
                <button
                  key={pin.id}
                  className="station-chip"
                  type="button"
                  data-go={index}
                  aria-pressed={current === index}
                  disabled={!open[index]}
                  onClick={() => void show(index)}
                >
                  {t(pin.id === "haifa" ? "stopHaifaChip" : `stop${cap(pin.id)}City`)}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="map-points">
          {[1, 2, 3].map((n, index) => (
            <div key={n} className="mk-reveal" style={delay(index)}>
              <h3>{t(`mapPoint${n}Title` as "mapPoint1Title")}</h3>
              <p>{t(`mapPoint${n}Body` as "mapPoint1Body")}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function cap(id: StopId): "Casablanca" | "Marseille" | "Haifa" | "Warsaw" {
  return (id.charAt(0).toUpperCase() + id.slice(1)) as
    "Casablanca" | "Marseille" | "Haifa" | "Warsaw";
}
