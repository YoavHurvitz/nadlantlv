"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { delay } from "./ui";

const DUR = [2400, 3600, 3000, 3800] as const;
const TOTAL = DUR.reduce((sum, item) => sum + item, 0);

function motionReduced() {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    /[?&]still\b/.test(window.location.search) ||
    document.documentElement.classList.contains("reduce-motion")
  );
}

export function HomeFilm() {
  const t = useTranslations("HomeV2");
  const playerRef = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const [mm, setMm] = useState<[boolean, boolean]>([false, false]);
  const [ran, setRan] = useState(false);
  const [pos, setPos] = useState(50);
  const playingRef = useRef(false);

  useEffect(() => {
    const node = playerRef.current;
    if (!node || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          start(motionReduced());
        }
      },
      { threshold: 0.6 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const elapsed = now - t0;
      let acc = 0;
      let index = 0;
      while (index < DUR.length - 1 && elapsed > acc + DUR[index]!) {
        acc += DUR[index]!;
        index += 1;
      }
      setChapter(index);
      setProgress(Math.min(1, elapsed / TOTAL));
      setMm([index >= 2, index >= 3]);
      if (elapsed < TOTAL) frame = requestAnimationFrame(tick);
      else {
        playingRef.current = false;
        setPlaying(false);
        setDone(true);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function start(reduced: boolean) {
    if (playingRef.current) return;
    setRan(true);
    setDone(false);
    setMm([false, false]);
    setChapter(0);
    setProgress(0);
    if (reduced) {
      setChapter(3);
      setProgress(1);
      setMm([true, true]);
      setDone(true);
      return;
    }
    playingRef.current = true;
    setPlaying(true);
  }

  const names = [t("filmChapter0"), t("filmChapter1"), t("filmChapter2"), t("filmChapter3")];
  const ai = chapter === 1 || chapter === 3;
  const source =
    chapter === 2
      ? { src: "/home/rachel-before.jpg", dim: true, note: t("sourceEmpty") }
      : chapter === 3
        ? { src: "/home/couple-haifa.jpg", dim: false, note: t("sourceNote") }
        : { src: "/home/rachel-before.jpg", dim: false, note: t("sourceNote") };

  return (
    <section
      className="section night"
      id="film"
      aria-labelledby="film-title"
      data-station={t("stationFilm")}
      data-n="03"
    >
      <div className="wrap">
        <div className="section-head">
          <p className="kicker mk-reveal">{t("filmKicker")}</p>
          <h2 id="film-title" className="mk-reveal" style={delay(1)}>
            {t("filmTitle")}
          </h2>
          <p className="mk-reveal muted" style={delay(2)}>
            {t("filmLede")}
          </p>
        </div>
        <div className="film-grid">
          <div className="player mk-reveal" id="player" ref={playerRef} aria-label={t("filmLabel")}>
            <span className={`ai-pill${ai ? "" : " is-off"}`} aria-hidden={ai ? undefined : true}>
              {t("aiPill")}
            </span>
            <div className={`chapter title-card${chapter === 0 ? " is-on" : ""}`}>
              <div>
                <div className="tc-name">{t("filmFamily")}</div>
                <div className="tc-place">{t("filmPlaces")}</div>
                <div className="muted" style={{ marginTop: 14, fontSize: ".9rem" }}>
                  {t("filmSample")}
                </div>
              </div>
            </div>
            <div className={`chapter${chapter === 1 ? " is-on" : ""}`}>
              <Image
                className="still"
                src="/home/rachel-after.jpg"
                alt={t("filmRachelAlt")}
                fill
                sizes="(max-width: 900px) 100vw, 720px"
              />
              <div className="cap">
                <div className="year">{t("filmRachelYear")}</div>
                <div className="line">{t("filmRachelLine")}</div>
              </div>
            </div>
            <div className={`chapter no-photo${chapter === 2 ? " is-on" : ""}`}>
              <div>
                <div className="year" style={{ color: "var(--mk-gold-foil)" }}>
                  {t("filmMarseilleYear")}
                </div>
                <p className="line">{t("filmMarseilleLine")}</p>
              </div>
            </div>
            <div className={`chapter${chapter === 3 ? " is-on" : ""}`}>
              <Image
                className="still"
                src="/home/couple-haifa.jpg"
                alt={t("filmHaifaAlt")}
                fill
                sizes="(max-width: 900px) 100vw, 720px"
              />
              <div className="cap">
                <div className="year">{t("filmHaifaYear")}</div>
                <div className="line">{t("filmHaifaLine")}</div>
              </div>
            </div>
            <div className="minimap" aria-hidden="true">
              <Image
                src="/landing/hero-map-base.png"
                alt=""
                fill
                sizes="180px"
                style={{ objectFit: "cover", objectPosition: "50% 0" }}
              />
              <svg viewBox="0 0 838 560" preserveAspectRatio="xMidYMin slice">
                <defs>
                  <mask
                    id="hv2-mm-1"
                    maskUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width="838"
                    height="560"
                  >
                    <path
                      className={mm[0] ? "seg is-drawn" : "seg"}
                      pathLength={100}
                      d="M48 464 C 100 380, 170 300, 253 269"
                      stroke="#fff"
                      strokeWidth={30}
                      fill="none"
                    />
                  </mask>
                  <mask
                    id="hv2-mm-2"
                    maskUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width="838"
                    height="560"
                  >
                    <path
                      className={mm[1] ? "seg is-drawn" : "seg"}
                      pathLength={100}
                      d="M253 269 C 400 300, 580 390, 717 480"
                      stroke="#fff"
                      strokeWidth={30}
                      fill="none"
                    />
                  </mask>
                </defs>
                <g
                  fill="none"
                  stroke="var(--mk-wine)"
                  strokeWidth={7}
                  strokeLinecap="round"
                  strokeDasharray="1.5 16"
                >
                  <path mask="url(#hv2-mm-1)" d="M48 464 C 100 380, 170 300, 253 269" />
                  <path mask="url(#hv2-mm-2)" d="M253 269 C 400 300, 580 390, 717 480" />
                </g>
                <circle cx="48" cy="464" r="14" fill="var(--mk-wine)" />
                <circle
                  cx="717"
                  cy="480"
                  r="18"
                  fill="none"
                  stroke="var(--mk-wine)"
                  strokeWidth={5}
                />
              </svg>
            </div>
            <div className="controls">
              <button
                className="play"
                type="button"
                aria-label={playing ? t("filmPlaying") : done ? t("filmReplay") : t("filmPlay")}
                onClick={() => start(motionReduced())}
              >
                {playing ? "❚❚" : done || ran ? "↺" : "▶"}
              </button>
              <span className="progress">
                <i style={{ transform: `scaleX(${progress})` }} />
              </span>
              <span className="chapter-name">{names[chapter]}</span>
            </div>
          </div>
          <aside className="source-col mk-reveal" style={delay(2)}>
            <h3>{t("sourceTitle")}</h3>
            <figure className="source-frame" style={{ margin: 0 }}>
              <Image
                id="source-img"
                src={source.src}
                alt={t("sourceAlt")}
                width={864}
                height={1152}
                style={{ opacity: source.dim ? 0.25 : 1 }}
              />
              <span className="tag">{t("sourceTag")}</span>
            </figure>
            <p className="muted">{source.note}</p>
          </aside>
        </div>
        <div className="film-rules">
          {[1, 2, 3].map((n, index) => (
            <div key={n} className="mk-reveal" style={delay(index)}>
              <h3>{t(`filmRule${n}Title` as "filmRule1Title")}</h3>
              <p>{t(`filmRule${n}Body` as "filmRule1Body")}</p>
            </div>
          ))}
        </div>
        <div className="restore" id="restore">
          <div className="ba mk-reveal" style={{ ...delay(0), ["--pos" as string]: `${pos}%` }}>
            <Image src="/home/rachel-before.jpg" alt={t("beforeAlt")} fill sizes="460px" />
            <Image
              className="after"
              src="/home/rachel-after.jpg"
              alt={t("afterAlt")}
              fill
              sizes="460px"
            />
            <span className="tag tag-before">{t("beforeTag")}</span>
            <span className="tag tag-after">{t("afterTag")}</span>
            <span className="handle" aria-hidden="true" />
            <input
              type="range"
              dir="ltr"
              min={0}
              max={100}
              value={pos}
              aria-label={t("compareLabel")}
              onChange={(event) => setPos(Number(event.target.value))}
            />
          </div>
          <div>
            <p className="kicker mk-reveal">{t("restoreKicker")}</p>
            <h3
              className="mk-reveal"
              style={{ fontSize: "clamp(1.5rem, 2.6vw, 2.1rem)", ...delay(1) }}
            >
              {t("restoreTitle")}
            </h3>
            <p className="wait-line mk-reveal" style={delay(2)}>
              {t("restoreLine")}
            </p>
            <p className="mk-reveal muted" style={delay(3)}>
              {t("restoreBody")}
            </p>
            <ul className="mk-reveal muted" style={delay(4)}>
              <li>{t("restore1")}</li>
              <li>{t("restore2")}</li>
              <li>{t("restore3")}</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
