"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  gazetteerSuggest,
  israelSuggest,
  lookupPlace,
  type GazetteerHit,
} from "@fj/film/gazetteer";

import { Link } from "@/i18n/navigation";
import { normalizeContact, type ContactChannel } from "@/lib/contact";
import { emptyDraft, writeDraft } from "@/lib/journey-draft";

import { saveRoute } from "./route-session";
import { mountWowEngine, type MapPoint, type WowEngine } from "./wow-engine";

import "@/styles/wow.css";

const DECADES = [
  { year: 1940, label: "שנות ה־40" },
  { year: 1950, label: "שנות ה־50" },
  { year: 1960, label: "שנות ה־60" },
  { year: 1970, label: "שנות ה־70" },
  { year: 1980, label: "שנות ה־80" },
  { year: 1990, label: "שנות ה־90" },
  { year: 2000, label: "2000 ואילך" },
] as const;

const ARRIVALS = ["חיפה", "אשדוד", "תל אביב", "ירושלים", "באר שבע", 'נתב"ג'] as const;

type PlaceDraft = { text: string; hit: GazetteerHit | null; free: boolean };

const emptyPlace = (): PlaceDraft => ({ text: "", hit: null, free: false });

export function WowMap({ title, station }: { title: string; station: string }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const camRef = useRef<HTMLDivElement>(null);
  const exampleRef = useRef<SVGGElement>(null);
  const theirsRef = useRef<SVGGElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const tagRef = useRef<HTMLParagraphElement>(null);
  const engineRef = useRef<WowEngine | null>(null);
  const hooks = useRef({ onFirstArrival: () => {}, onResult: () => {} });
  const originId = useId();
  const yearId = useId();
  const arrivalId = useId();

  const [view, setView] = useState<"intro" | "form" | "result">("intro");
  const [step, setStep] = useState(0);
  const [ctaOn, setCtaOn] = useState(false);
  const [origin, setOrigin] = useState<PlaceDraft>(emptyPlace);
  const [arrival, setArrival] = useState<PlaceDraft>(emptyPlace);
  const [yearText, setYearText] = useState("");
  const [decade, setDecade] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [channel, setChannel] = useState<ContactChannel>("email");
  const [contact, setContact] = useState("");
  const [contactError, setContactError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const pendingForm = useRef(false);

  hooks.current.onFirstArrival = () => setCtaOn(true);
  hooks.current.onResult = () => setView("result");

  useEffect(() => {
    const stage = stageRef.current;
    const cam = camRef.current;
    const example = exampleRef.current;
    const theirs = theirsRef.current;
    const layer = layerRef.current;
    const card = cardRef.current;
    const tag = tagRef.current;
    if (!stage || !cam || !example || !theirs || !layer || !card || !tag) return;
    const engine = mountWowEngine(
      { stage, cam, example, theirs, layer, card, tag },
      {
        onFirstArrival: () => hooks.current.onFirstArrival(),
        onResult: () => hooks.current.onResult(),
      },
    );
    engineRef.current = engine;
    if (pendingForm.current) engine.openForm();
    const vv = window.visualViewport;
    const onVv = () => {
      if (!vv) return;
      document.documentElement.style.setProperty("--vvh", `${vv.height}px`);
      engine.remeasure();
    };
    vv?.addEventListener("resize", onVv);
    onVv();
    return () => {
      vv?.removeEventListener("resize", onVv);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.remeasure();
  }, [view, step]);

  useEffect(() => {
    if (view !== "result" || window.innerWidth > 760) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fix = document.querySelector(".wow-fix");
    if (!fix) return;
    const overflow = fix.getBoundingClientRect().bottom - window.innerHeight;
    if (overflow > 0) {
      window.scrollBy({ top: overflow + 12, behavior: reduce ? "auto" : "smooth" });
    }
  }, [view]);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 760px)");
    const apply = () => setNarrow(query.matches);
    const frame = requestAnimationFrame(apply);
    query.addEventListener("change", apply);
    const open = () => {
      if (location.hash === "#fields" || /[?&]fields=1/.test(location.search)) openForm();
    };
    const openFrame = requestAnimationFrame(open);
    window.addEventListener("hashchange", open);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(openFrame);
      query.removeEventListener("change", apply);
      window.removeEventListener("hashchange", open);
    };
    // Open once on mount. Later hash changes call the latest openForm via the listener closure of this mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openForm() {
    pendingForm.current = true;
    engineRef.current?.openForm();
    setView("form");
    setCtaOn(true);
    window.setTimeout(() => document.getElementById(originId)?.focus(), 40);
  }

  function yearLabel() {
    if (decade) return DECADES.find((item) => item.year === decade)?.label ?? String(decade);
    return yearText.trim();
  }

  function yearNumber(): number | null {
    if (decade) return decade;
    if (!/^\d{4}$/.test(yearText.trim())) return null;
    const year = Number(yearText.trim());
    return year >= 1700 && year <= 2026 ? year : null;
  }

  function livePoints(): MapPoint[] {
    const points: MapPoint[] = [];
    if (origin.hit) {
      points.push({
        name: origin.text || origin.hit.label,
        year: yearLabel(),
        lon: origin.hit.c[0],
        lat: origin.hit.c[1],
        kind: "org",
      });
    }
    if (arrival.hit) {
      points.push({
        name: arrival.text || arrival.hit.label,
        year: "",
        lon: arrival.hit.c[0],
        lat: arrival.hit.c[1],
        kind: "dest",
      });
    }
    return points;
  }

  function syncPreview(nextOrigin = origin, nextArrival = arrival, label = yearLabel()) {
    const points: MapPoint[] = [];
    if (nextOrigin.hit) {
      points.push({
        name: nextOrigin.text || nextOrigin.hit.label,
        year: label,
        lon: nextOrigin.hit.c[0],
        lat: nextOrigin.hit.c[1],
        kind: "org",
      });
    }
    if (nextArrival.hit) {
      points.push({
        name: nextArrival.text || nextArrival.hit.label,
        year: "",
        lon: nextArrival.hit.c[0],
        lat: nextArrival.hit.c[1],
        kind: "dest",
      });
    }
    if (points.length) engineRef.current?.preview(points);
  }

  function choosePlace(kind: "origin" | "arrival", hit: GazetteerHit) {
    const next = { text: hit.label, hit, free: false };
    if (kind === "origin") {
      setOrigin(next);
      syncPreview(next, arrival);
    } else {
      setArrival(next);
      syncPreview(origin, next);
    }
  }

  function placeReady(place: PlaceDraft) {
    return Boolean(place.hit || (place.free && place.text.trim()));
  }

  function submit() {
    if (!placeReady(origin) || !placeReady(arrival)) {
      setError(!placeReady(origin) ? "חסר מקום יציאה." : "חסר מקום הגעה.");
      return;
    }
    if (yearText.trim() && yearNumber() == null && !decade) {
      setError("שנה בין 1700 ל־2026, או בחרו עשור.");
      return;
    }
    setError(null);
    const points = livePoints();
    const when = yearNumber();
    if (points.length > 1) engineRef.current?.drawTheirs(points);
    else setView("result");
    const draft = emptyDraft("he");
    writeDraft({
      ...draft,
      given: "המשפחה",
      origin: origin.text,
      originYear: when ? String(when) : "",
      arrival: arrival.text,
    });
    saveRoute({
      stops: points.map((point) => ({
        name: point.name,
        year: point.year,
        place: [point.lon, point.lat],
      })),
    });
    const places = [
      {
        place: origin.hit?.name ?? origin.text.trim(),
        kind: "origin" as const,
        year: when ?? undefined,
      },
      { place: arrival.hit?.name ?? arrival.text.trim(), kind: "arrival" as const },
    ];
    void fetch("/api/journey", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        preferredLang: "he",
        consentNameSearch: false,
        person: { given: "המשפחה" },
        places,
      }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("request");
        const body = (await response.json()) as { familyId?: string };
        if (!body.familyId) return;
        setFamilyId(body.familyId);
        const current = emptyDraft("he");
        writeDraft({
          ...current,
          familyId: body.familyId,
          given: "המשפחה",
          origin: origin.text,
          originYear: when ? String(when) : "",
          arrival: arrival.text,
        });
        saveRoute({
          familyId: body.familyId,
          stops: points.map((point) => ({
            name: point.name,
            year: point.year,
            place: [point.lon, point.lat],
          })),
        });
      })
      .catch(() => {
        setError("הדרך נשמרה אצלכם. החיפוש ימשיך כשאפשר.");
      });
  }

  async function saveContact() {
    const parsed = normalizeContact(channel, contact);
    if (!parsed.ok) {
      setContactError(channel === "email" ? "המייל לא נראה שלם." : "המספר לא נראה שלם.");
      setSaved(false);
      return;
    }
    if (!familyId) {
      setContactError("רגע, הדרך עדיין נשמרת. נסו שוב.");
      return;
    }
    setSaving(true);
    setContactError(null);
    const response = await fetch("/api/journey/contact", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ familyId, channel, value: parsed.value }),
    });
    setSaving(false);
    if (!response.ok) {
      setContactError("לא הצלחנו לשמור. נסו שוב.");
      return;
    }
    setSaved(true);
  }

  const ready = placeReady(origin) && placeReady(arrival);
  const missing = !placeReady(origin)
    ? "חסר מקום יציאה."
    : !placeReady(arrival)
      ? "חסר מקום הגעה."
      : null;

  return (
    <section
      className="wow"
      id="hero"
      data-station={station}
      data-n="01"
      aria-labelledby="route-title"
    >
      <div className="wow-stage" ref={stageRef}>
        <div className="wow-cam" ref={camRef}>
          {/* Engraved sheet. Labels are live text, not baked into the image. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/base-map.webp" alt="" width={1900} height={1735} fetchPriority="high" />
          <svg viewBox="0 0 1900 1735" aria-hidden="true">
            <defs />
            <g ref={exampleRef} />
            <g ref={theirsRef} />
          </svg>
        </div>
        <div className="wow-layer" ref={layerRef} aria-hidden="true" />
        <p className="wow-tag" ref={tagRef}>
          דוגמה
        </p>
      </div>
      <aside className={`wow-card view-${view}`} ref={cardRef} data-step={step}>
        {view === "intro" ? (
          <div className="wow-intro">
            <p className="wow-kicker">{station}</p>
            <h1 id="route-title">{title}</h1>
            <p className="wow-lede">
              כך נראית דרך של משפחה אחת, חרוטה על מפה. התמונות מהמגירה חוזרות לנוע בסרט קצר, ואם
              תרצו, אלבום מגיע הביתה.
            </p>
            <button
              className={`wow-cta${ctaOn ? " is-on" : ""}`}
              type="button"
              onPointerEnter={(event) => {
                if (event.movementX !== 0 || event.movementY !== 0) engineRef.current?.stop();
              }}
              onPointerMove={(event) => {
                if (event.movementX !== 0 || event.movementY !== 0) engineRef.current?.stop();
              }}
              onFocus={() => engineRef.current?.stop()}
              onClick={openForm}
            >
              עכשיו המשפחה שלך
            </button>
            <p className={`wow-micro${ctaOn ? " is-on" : ""}`}>
              שלוש שאלות קצרות, והמסלול של המשפחה שלך נחרט מיד.
            </p>
          </div>
        ) : null}
        {view === "form" ? (
          <form
            id="fields"
            className="wow-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (narrow && step < 2) {
                if (step === 1 && yearText.trim() && yearNumber() == null && !decade) {
                  setError("שנה בין 1700 ל־2026, או בחרו עשור.");
                  return;
                }
                setError(null);
                setStep((value) => value + 1);
                return;
              }
              submit();
            }}
          >
            <h2 id="route-title">הדרך שלכם</h2>
            <PlaceField
              id={originId}
              label="מאיפה יצאו?"
              step={0}
              current={step}
              value={origin}
              suggest={gazetteerSuggest}
              placeholder="למשל קזבלנקה, חרקוב, צנעא"
              onChange={(next) => {
                setOrigin(next);
                syncPreview(next, arrival);
              }}
              onPick={(hit) => choosePlace("origin", hit)}
            />
            <div className={`wow-field${step === 1 ? " is-step" : ""}`} data-step="1">
              <label htmlFor={yearId}>
                באיזו שנה יצאו? <span className="wow-opt">אפשר בערך</span>
              </label>
              <input
                id={yearId}
                inputMode="numeric"
                maxLength={4}
                placeholder="1956"
                value={yearText}
                onChange={(event) => {
                  setYearText(event.target.value);
                  setDecade(null);
                  const chip = "";
                  syncPreview(origin, arrival, event.target.value.trim() || chip);
                }}
              />
              <div className="wow-chips">
                {DECADES.map((item) => (
                  <button
                    key={item.year}
                    type="button"
                    className="wow-chip"
                    aria-pressed={decade === item.year}
                    onClick={() => {
                      const next = decade === item.year ? null : item.year;
                      setDecade(next);
                      setYearText("");
                      const label = next
                        ? (DECADES.find((row) => row.year === next)?.label ?? "")
                        : "";
                      syncPreview(origin, arrival, label);
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
            <PlaceField
              id={arrivalId}
              label="לאן הגיעו?"
              step={2}
              current={step}
              value={arrival}
              suggest={(query) => (query.trim() ? israelSuggest(query) : israelSuggest(""))}
              placeholder="חיפה"
              chips={ARRIVALS}
              onChange={(next) => {
                setArrival(next);
                syncPreview(origin, next);
              }}
              onPick={(hit) => choosePlace("arrival", hit)}
            />
            {error ? <p className="wow-err">{error}</p> : null}
            <div className="wow-actions">
              {narrow && step > 0 ? (
                <button
                  className="wow-back"
                  type="button"
                  onClick={() => setStep((value) => value - 1)}
                >
                  הקודם
                </button>
              ) : null}
              <button
                className="wow-cta is-on"
                type="submit"
                disabled={!ready && (!narrow || step === 2)}
              >
                {narrow && step < 2 ? "הבא" : "ציירו את המסלול"}
              </button>
            </div>
            {!ready && missing && (!narrow || step === 2) ? (
              <p className="wow-hint">{missing}</p>
            ) : null}
          </form>
        ) : null}
        {view === "result" ? (
          <div className="wow-result">
            <h2 id="route-title">המסלול של המשפחה שלך</h2>
            <ol className="wow-rail" aria-label="השלבים">
              <li className="is-done">מפה</li>
              <li>שם</li>
              <li>עץ ותמונות</li>
              <li>שאלות</li>
              <li>סיכום</li>
            </ol>
            <form
              className="wow-save"
              onSubmit={(event) => {
                event.preventDefault();
                void saveContact();
              }}
            >
              <p className="wow-save-label">איך נחזיר אתכם לטיוטה?</p>
              <div className="wow-toggle" role="group" aria-label="מייל או ווטסאפ">
                <button
                  type="button"
                  aria-pressed={channel === "email"}
                  onClick={() => {
                    setChannel("email");
                    setContactError(null);
                  }}
                >
                  מייל
                </button>
                <button
                  type="button"
                  aria-pressed={channel === "whatsapp"}
                  onClick={() => {
                    setChannel("whatsapp");
                    setContactError(null);
                  }}
                >
                  ווטסאפ
                </button>
              </div>
              <input
                value={contact}
                inputMode={channel === "email" ? "email" : "tel"}
                autoComplete={channel === "email" ? "email" : "tel"}
                placeholder={channel === "email" ? "name@example.com" : "050-000-0000"}
                onChange={(event) => setContact(event.target.value)}
              />
              {contactError ? <p className="wow-err">{contactError}</p> : null}
              {saved ? (
                <p className="wow-saved">הטיוטה נשמרה. אפשר להמשיך מכאן, או לחזור עם הקישור.</p>
              ) : null}
              <p className="wow-soft">אנחנו עובדים על מדיניות פרטיות מלאה.</p>
              {saved && familyId ? (
                <Link className="wow-cta is-on" href={`/journey/more?family=${familyId}`}>
                  מוסיפים עוד לסיפור
                </Link>
              ) : (
                <button className="wow-cta is-on" type="submit" disabled={saving}>
                  {saving ? "שומרים" : "שומרים את הטיוטה"}
                </button>
              )}
            </form>
            <button
              className="wow-fix"
              type="button"
              onClick={() => {
                setView("form");
                setSaved(false);
                engineRef.current?.openForm();
              }}
            >
              לתקן את המסלול
            </button>
          </div>
        ) : null}
      </aside>
    </section>
  );
}

function PlaceField({
  id,
  label,
  step,
  current,
  value,
  suggest,
  placeholder,
  chips,
  onChange,
  onPick,
}: {
  id: string;
  label: string;
  step: number;
  current: number;
  value: PlaceDraft;
  suggest: (query: string) => GazetteerHit[];
  placeholder: string;
  chips?: readonly string[];
  onChange: (next: PlaceDraft) => void;
  onPick: (hit: GazetteerHit) => void;
}) {
  const listId = `${id}-list`;
  const matched = value.hit && (value.text === value.hit.label || value.text === value.hit.name);
  const hits = value.text.trim() && !matched ? suggest(value.text).slice(0, 5) : [];
  return (
    <div className={`wow-field${current === step ? " is-step" : ""}`} data-step={step}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        role="combobox"
        aria-expanded={hits.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        placeholder={placeholder}
        value={value.text}
        onChange={(event) => {
          const text = event.target.value;
          const exact = lookupPlace(text);
          const hit = exact
            ? (suggest(text).find((item) => item.name === exact.name) ?? {
                name: exact.name,
                label: text,
                c: exact.c,
                port: exact.port,
              })
            : null;
          onChange({ text, hit, free: false });
        }}
      />
      {hits.length ? (
        <ul id={listId} className="wow-suggest" role="listbox">
          {hits.map((hit) => (
            <li key={hit.name}>
              <button
                type="button"
                role="option"
                aria-selected={value.hit?.name === hit.name}
                onClick={() => onPick(hit)}
              >
                {hit.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {value.text.trim().length >= 2 && !value.hit && !value.free ? (
        <button
          type="button"
          className="wow-free"
          onClick={() => onChange({ text: value.text, hit: null, free: true })}
        >
          לא מצאתם? נשמור את «{value.text.trim()}»
        </button>
      ) : null}
      {value.free ? (
        <p className="wow-hint">נשמור את השם כמו שהקלדתם. הנקודה תתווסף כשנמצא את המקום.</p>
      ) : null}
      {chips ? (
        <div className="wow-chips">
          {chips.map((name) => {
            const hit = lookupPlace(name);
            if (!hit) return null;
            return (
              <button
                key={name}
                type="button"
                className="wow-chip"
                aria-pressed={value.hit?.name === hit.name}
                onClick={() => onPick({ name: hit.name, label: name, c: hit.c, port: hit.port })}
              >
                {name}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
