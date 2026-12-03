import { useCallback, useState, type ReactNode } from "react";
import {
  AiPill,
  Badge,
  Button,
  Card,
  Cartouche,
  ChapterTransition,
  CityMark,
  Compass,
  EmptyState,
  ErrorState,
  FilmTitleCard,
  Frame,
  Input,
  KeepsakeReveal,
  LanguageSwitch,
  Link,
  LinkButton,
  MapCanvas,
  Modal,
  PersonaGift,
  PersonaGrandparent,
  PersonaParent,
  PersonaSelf,
  PhotoFrame,
  Pin,
  PlaceCard,
  Route,
  Sheet,
  Stepper,
  SuccessState,
  Tabs,
  TextArea,
  Toast,
  UploadDropzone,
  WaitingState,
  color,
  duration,
  ease,
  fontSize,
  illustrations,
  radius,
  shadow,
  space,
  type Locale,
  type IllustrationTone,
} from "../src";

const sample = { home: "./samples/nahalal-1937.jpg", ship: "./samples/negbah-haifa.jpg" };

function Section({
  id,
  title,
  lead,
  children,
}: {
  id: string;
  title: string;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="doc-section" id={id} aria-labelledby={`${id}-t`}>
      <h2 id={`${id}-t`}>{title}</h2>
      {lead ? <p className="doc-lead">{lead}</p> : null}
      {children}
    </section>
  );
}

function Demo({
  title,
  rule,
  onReplay,
  children,
  wide,
}: {
  title: string;
  rule?: ReactNode;
  onReplay?: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <article className={`doc-demo${wide ? " is-wide" : ""}`}>
      <header>
        <h3>{title}</h3>
        {onReplay ? (
          <button type="button" className="doc-replay" onClick={onReplay}>
            שוב
          </button>
        ) : null}
      </header>
      {rule ? <p className="doc-rule">{rule}</p> : null}
      <div className="doc-stage">{children}</div>
    </article>
  );
}

function useReplay(): [number, () => void] {
  const [k, setK] = useState(0);
  return [k, useCallback(() => setK((n) => n + 1), [])];
}

/* A family map: one route, Kharkiv → Ashdod, plus the locked second-origin line. */
const MAIN = "M120 140 C 220 230, 330 300, 470 360";
const SECOND = "M560 120 C 540 220, 510 300, 470 360";
function FamilyMap({ replay, second }: { replay: number; second?: boolean }) {
  return (
    <MapCanvas
      key={replay}
      width={640}
      height={420}
      label="מפת המסע של משפחה לדוגמה: מחרקוב לאשדוד, וקו מוצא שני מבאקו"
      overlay={
        <div className="doc-compass">
          <Compass size={64} />
        </div>
      }
    >
      <path d="M0 300 C 120 280, 250 330, 330 390 L 330 420 L 0 420 Z" fill="var(--mk-sea)" />
      <path
        d="M0 300 C 120 280, 250 330, 330 390"
        fill="none"
        stroke="var(--mk-ink)"
        strokeWidth="1.1"
      />
      <Route d={MAIN} width={3.6} />
      {second ? <Route d={SECOND} variant="secondOrigin" width={3.6} /> : null}
      <Pin x={120} y={140} kind="origin" scale={0.8} delayMs={0} settle="static" />
      <Pin x={300} y={280} kind="waypoint" scale={0.8} delayMs={duration.route * 0.55} />
      {second ? <Pin x={560} y={120} kind="origin" scale={0.7} settle="static" /> : null}
      <Pin x={470} y={360} kind="destination" scale={0.8} delayMs={duration.route} />
      <text x="120" y="118" textAnchor="middle" className="doc-maplabel">
        חרקוב
      </text>
      <text x="300" y="262" textAnchor="middle" className="doc-maplabel">
        וינה
      </text>
      {second ? (
        <text x="560" y="98" textAnchor="middle" className="doc-maplabel">
          באקו
        </text>
      ) : null}
      <text x="470" y="404" textAnchor="middle" className="doc-maplabel">
        אשדוד
      </text>
    </MapCanvas>
  );
}

export function App() {
  const [reduce, setReduce] = useState(false);
  const [lang, setLang] = useState<Locale>("he");
  const [tab, setTab] = useState("map");
  const [modal, setModal] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [toast, setToast] = useState<null | "success" | "error">(null);
  const [step, setStep] = useState(2);
  const [tone, setTone] = useState<IllustrationTone>("ink");
  const [chapter, setChapter] = useState(0);
  const [dropState, setDropState] = useState<"idle" | "busy" | "error">("idle");
  const [rRoute, replayRoute] = useReplay();
  const [rSecond, replaySecond] = useReplay();
  const [rPhoto, replayPhoto] = useReplay();
  const [rFilm, replayFilm] = useReplay();
  const [rLid, replayLid] = useReplay();
  const closeToast = useCallback(() => setToast(null), []);

  const toggleReduce = (on: boolean) => {
    setReduce(on);
    document.documentElement.classList.toggle("reduce-motion", on);
  };

  const chapters = [
    {
      id: "home",
      media: (
        <PhotoFrame
          src={sample.home}
          alt="משפחה בסלון ביתם בנהלל, 1937"
          size="md"
          settle="static"
        />
      ),
      caption: (
        <>
          נהלל · <bdi>1937</bdi>
        </>
      ),
    },
    {
      id: "ship",
      media: (
        <PhotoFrame
          src={sample.ship}
          alt="האונייה נגבה נכנסת לנמל חיפה"
          size="md"
          settle="static"
        />
      ),
      caption: (
        <>
          נמל חיפה · <bdi>1949</bdi>
        </>
      ),
    },
  ];

  return (
    <div className="mkds-page doc">
      <header className="doc-header">
        <div>
          <p className="doc-kicker">@fj/design-system · v0.1.0</p>
          <h1>משם לכאן — מערכת עיצוב בקוד</h1>
          <p className="doc-lead">
            טוקנים, רכיבים, איורים ותנועה, ממקור אחד: <code>tokens.json</code> וספריית האיורים של
            הקיט. דיו על נייר חם, יין רק למסלול.
          </p>
        </div>
        <label className="doc-toggle">
          <input
            type="checkbox"
            checked={reduce}
            onChange={(e) => toggleReduce(e.target.checked)}
          />
          בלי תנועה (תנועה מופחתת)
        </label>
      </header>
      <nav className="doc-nav" aria-label="תוכן">
        {[
          ["tokens", "טוקנים"],
          ["motion", "תנועה"],
          ["primitives", "רכיבי בסיס"],
          ["states", "מצבים"],
          ["map", "מפה"],
          ["photo", "תצלום"],
          ["film", "סרט"],
          ["keepsake", "מזכרת"],
          ["illustrations", "איורים"],
        ].map(([id, t]) => (
          <a key={id} href={`#${id}`}>
            {t}
          </a>
        ))}
      </nav>

      <Section
        id="tokens"
        title="טוקנים"
        lead="נוצרים מ־tokens.json: משתני CSS, ייצוא TS ו־preset ל־Tailwind. אין ערך שנכתב ביד ברכיב."
      >
        <div className="doc-swatches">
          {Object.entries(color).map(([k, hex]) => (
            <figure key={k} className="doc-swatch">
              <span style={{ background: hex }} />
              <figcaption>
                <b>{k}</b>
                <bdi>{hex}</bdi>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="doc-type">
          <p className="doc-t-display">משם לכאן · חרקוב 1991</p>
          <p className="doc-t-h1">הדרך שעשו הוריכם, על מפה אחת.</p>
          <p className="doc-t-h2">Frank Ruhl Libre לכותרות</p>
          <p>Assistant לממשק ולגוף, 18px מינימום. מעלים תמונות ישנות, ואנחנו מציירים את המסע.</p>
          <p className="doc-t-latin" dir="ltr">
            Misham Kan · a family atlas
          </p>
          <div lang="ru" dir="ltr" className="doc-ru">
            <p className="doc-t-h2">Путь вашей семьи на одной карте</p>
            <p>
              :lang(ru) переключает на PT Serif и Source Sans 3. Amatic SC остаётся:{" "}
              <span className="doc-t-display-sm">Харьков 1991</span>
            </p>
          </div>
        </div>
        <div className="doc-grid3">
          <div>
            <h3>Space</h3>
            {Object.entries(space).map(([k, v]) => (
              <div key={k} className="doc-space">
                <span style={{ inlineSize: v }} /> {k} · <bdi>{v}</bdi>
              </div>
            ))}
          </div>
          <div>
            <h3>Radius</h3>
            {Object.entries(radius).map(([k, v]) => (
              <div key={k} className="doc-radius" style={{ borderRadius: v }}>
                {k} · <bdi>{v}</bdi>
              </div>
            ))}
          </div>
          <div>
            <h3>Shadow</h3>
            {Object.entries(shadow).map(([k, v]) => (
              <div key={k} className="doc-shadow" style={{ boxShadow: v }}>
                {k}
              </div>
            ))}
          </div>
        </div>
        <p className="doc-small">
          גדלים:{" "}
          {Object.entries(fontSize)
            .map(([k, v]) => `${k} ${v}`)
            .join(" · ")}
        </p>
      </Section>

      <Section
        id="motion"
        title="תנועה"
        lead="איטית, שקטה, מכובדת. בלי bounce, בלי spring, בלי ספינר. כל פס נע במשך ובעקומה של הטוקן."
      >
        <MotionBars />
      </Section>

      <Section
        id="primitives"
        title="רכיבי בסיס"
        lead="RTL קודם. מאפיינים לוגיים בלבד, פוקוס בקו דיו, שינוי צבע ב־180ms."
      >
        <div className="doc-demos">
          <Demo
            title="Button"
            rule="ראשי בדיו עם קו זהב פנימי. בלי הרמה, בלי צל, בלי scale. busy = נקודות זוחלות, לא ספינר."
          >
            <div className="doc-row">
              <Button>לשמור מקום</Button>
              <Button variant="secondary">צפו בדוגמה</Button>
              <Button variant="ghost">אחר כך</Button>
            </div>
            <div className="doc-row">
              <Button size="lg">בואו נתחיל</Button>
              <Button size="sm" variant="secondary">
                הבא
              </Button>
              <Button busy>שולחים</Button>
              <Button disabled>לא זמין</Button>
            </div>
            <div className="doc-row">
              <LinkButton href="#map" variant="secondary">
                LinkButton
              </LinkButton>{" "}
              <Link href="#tokens">קישור בטקסט</Link>
            </div>
          </Demo>
          <Demo
            title="Input · TextArea"
            rule="18px מינימום. שגיאה כתובה בספיה, לא אדום מערכת ולא צבע בלבד."
          >
            <div className="doc-col">
              <Input label="השם" placeholder="יעל כהן" />
              <Input
                label="האימייל"
                type="email"
                dir="ltr"
                required
                error="נראה שהאימייל לא תקין. בדקו ושלחו שוב."
                defaultValue="yael@"
              />
              <TextArea label="מה זוכרים מהרחוב שבו גדלו?" hint="משפט אחד מספיק." />
            </div>
          </Demo>
          <Demo title="Card · Frame" rule="מסגרת כפולה: דיו בחוץ, זהב בפנים. פינות כמעט חדות.">
            <div className="doc-row doc-cards">
              <Card
                interactive
                selected
                media={<PersonaParent size={96} />}
                title="להורה"
                kicker="מתנה"
              >
                המסע של אבא או אמא.
              </Card>
              <Card interactive media={<PersonaGrandparent size={96} />} title="לסבא וסבתא">
                ביחד איתם.
              </Card>
              <Card interactive media={<PersonaSelf size={96} />} title="לעצמי">
                הדרך שלי.
              </Card>
              <Card interactive media={<PersonaGift size={96} />} title="מתנה">
                למישהו אחר.
              </Card>
            </div>
            <Frame surface="night" padding="sm" style={{ marginBlockStart: 16 }}>
              Frame על לילה, לנגן הסרט
            </Frame>
          </Demo>
          <Demo
            title="Badge · AiPill"
            rule="«הנפשה מלאכותית» חובה על כל פנים שזזות. chip ב־Amatic לערים ושנים."
          >
            <div className="doc-row">
              <Badge kind="chip" selected>
                מרוקו
              </Badge>
              <Badge kind="chip">עיראק</Badge>
              <Badge kind="chip">1956</Badge>
              <Badge tone="wine">מוצא</Badge>
              <Badge tone="sepia">טיוטה</Badge>
              <AiPill placement="inline" />
              <AiPill placement="inline" surface="paper" />
            </div>
          </Demo>
          <Demo
            title="Tabs · LanguageSwitch"
            rule="כפתורי HTML אמיתיים עם lang ו־aria-current. בסדר RTL: EN | RU | עב."
          >
            <LanguageSwitch value={lang} onChange={setLang} />
            <Tabs
              label="תצוגה"
              value={tab}
              onChange={setTab}
              items={[
                { id: "map", label: "המפה", panel: "מפה אחת, מסלול משפחתי אחד." },
                { id: "photos", label: "התמונות", panel: "התצלום האמיתי, במסגרת." },
                { id: "film", label: "הסרט", panel: "כרטיס כותרת, פרקים, מפה." },
              ]}
            />
          </Demo>
          <Demo
            title="Modal · Sheet · Toast"
            rule="Sheet עולה ב־700ms ease-paper (1.2). Modal ו־Toast ב־fade של 320ms."
          >
            <div className="doc-row">
              <Button variant="secondary" onClick={() => setModal(true)}>
                Modal
              </Button>
              <Button variant="secondary" onClick={() => setSheet(true)}>
                Sheet
              </Button>
              <Button variant="secondary" onClick={() => setToast("success")}>
                Toast
              </Button>
              <Button variant="secondary" onClick={() => setToast("error")}>
                Toast שגיאה
              </Button>
            </div>
            <Modal
              open={modal}
              onClose={() => setModal(false)}
              title="לשמור את הטיוטה?"
              footer={
                <>
                  <Button onClick={() => setModal(false)}>לשמור</Button>
                  <Button variant="ghost" onClick={() => setModal(false)}>
                    לא עכשיו
                  </Button>
                </>
              }
            >
              המפה והתמונות יחכו לכם בדיוק כפי שהשארתם אותן.
            </Modal>
            <Sheet
              open={sheet}
              onClose={() => setSheet(false)}
              title="בחירת חבילה"
              footer={
                <Button block onClick={() => setSheet(false)}>
                  המשיכו
                </Button>
              }
            >
              <div className="doc-row doc-cards">
                <Card selected title="סרט · ₪299">
                  סרט של 2–3 דקות עם מפת המסע.
                </Card>
                <Card title="סרט ואלבום · ₪599">ספר בד בן 24 עמודים, וקוד לסרט.</Card>
              </div>
            </Sheet>
            <Toast open={toast !== null} tone={toast ?? "neutral"} onClose={closeToast}>
              {toast === "error"
                ? "לא הצלחנו לשמור. ננסה שוב בעוד רגע."
                : "נשמר. המסלול נסגר בטבעת."}
            </Toast>
          </Demo>
          <Demo
            title="Stepper"
            rule="תהליך היצירה. מה שהושלם = נקודה ביין; הנוכחי = תחנה פתוחה; הסוף = טבעת."
          >
            <Stepper
              current={step}
              steps={[
                { id: "who", label: "על מי" },
                { id: "where", label: "מאיפה" },
                { id: "map", label: "המפה" },
                { id: "photos", label: "תמונות" },
                { id: "film", label: "הסרט" },
              ]}
            />
            <div className="doc-row">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                אחורה
              </Button>
              <Button size="sm" onClick={() => setStep((s) => Math.min(4, s + 1))}>
                קדימה
              </Button>
            </div>
          </Demo>
        </div>
      </Section>

      <Section
        id="states"
        title="מצבים"
        lead="אין ספינר. המתנה = לולאת דיו אחת. שורה אחת שקטה, בלי אחוזים ובלי «קסם»."
      >
        <div className="doc-demos">
          <Demo
            title="WaitingState · 4.2 שחזור"
            rule="השורה הנעולה; אחרי 20 שניות מתחלפת פעם אחת לשורת ההמתנה הארוכה (כאן: 6 שניות לדמו)."
          >
            <WaitingState kind="restore" longAfterMs={6000} />
          </Demo>
          <Demo title="WaitingState · מסלול / הנפשה">
            <WaitingState kind="route" />
            <WaitingState kind="animate" size={140} />
          </Demo>
          <Demo title="EmptyState">
            <EmptyState
              title="המפה מחכה למקום הראשון"
              body="מאיפה יצאה המשפחה?"
              action={<Button size="sm">הוספת מוצא</Button>}
            />
          </Demo>
          <Demo title="ErrorState" rule="קו שנקטע בספיה וסימן השהיה. המקור תמיד נשאר.">
            <ErrorState
              title="השארנו את המקור. אפשר לנסות שוב."
              action={
                <Button size="sm" variant="secondary">
                  ניסיון חוזר
                </Button>
              }
            />
          </Demo>
          <Demo title="SuccessState">
            <SuccessState title="המסלול נסגר בטבעת" />
          </Demo>
        </div>
      </Section>

      <Section
        id="map"
        title="מפה"
        lead="במוצר: מפה אחת = מסלול משפחתי אחד. קו מוצא שני: אותו יין ו־dash, 75% עובי, נמשך אחרי הראשי, נגמר באותה טבעת."
      >
        <div className="doc-demos">
          <Demo
            wide
            title="MapCanvas · Route · Pin"
            rule="המסלול נמשך פעם אחת (1800ms, ease-paper) דרך מסכה מוצקה; הסיכות מתיישבות (700ms). אין לולאה."
            onReplay={replayRoute}
          >
            <FamilyMap replay={rRoute} />
          </Demo>
          <Demo
            wide
            title="Route variant=secondOrigin"
            rule="נמשך אחרי הראשי, לא יחד איתו."
            onReplay={replaySecond}
          >
            <FamilyMap replay={rSecond} second />
          </Demo>
          <Demo
            title="CityMark"
            rule="ארכיטקטורה בלבד. עיר בלי סמל → הסמל הכללי, לעולם לא עיר «דומה»."
          >
            <div className="doc-row doc-cities">
              <CityMark city="Kharkiv" label="חרקוב" year={1991} size={180} />
              <CityMark city="Ashdod" label="אשדוד" year={1992} size={180} />
              <CityMark city="Zhytomyr" label="ז׳יטומיר" size={180} />
            </div>
          </Demo>
          <Demo title="PlaceCard" rule="RTL, שנה ביין, תצלום במסגרת.">
            <PlaceCard
              place="נהלל"
              year={1937}
              kind="destination"
              photo={{ src: sample.home, alt: "משפחה בסלון בנהלל, 1937" }}
              note="הבית הראשון בארץ."
            />
          </Demo>
          <Demo title="Compass · Cartouche" rule="המצפן לא מסתובב.">
            <div className="doc-row">
              <Compass size={110} />
              <Cartouche title="המסע של משפחת כהן" line="1956 — 1957" size={300} />
            </div>
          </Demo>
        </div>
      </Section>

      <Section
        id="photo"
        title="תצלום"
        lead="התצלום הוא המקור. האיור רק מחזיק אותו, ולא נוגע בפנים."
      >
        <div className="doc-demos">
          <Demo
            title="PhotoFrame · photo-enter"
            rule="התצלום נכנס למסגרת, 700ms ease-ink, ספיה ~0.5."
            onReplay={replayPhoto}
          >
            <div className="doc-row">
              <PhotoFrame
                key={`a${rPhoto}`}
                src={sample.home}
                alt="משפחה בסלון ביתם בנהלל, 1937"
                caption="נהלל, 1937"
              />
              <PhotoFrame
                key={`b${rPhoto}`}
                mount="corners"
                src={sample.ship}
                alt="האונייה נגבה נכנסת לנמל חיפה"
                caption="פינות אלבום"
              />
            </div>
          </Demo>
          <Demo
            title="PhotoFrame aiAnimated"
            rule="תמונה מונפשת: התווית מופיעה תמיד, ואי אפשר להסתיר אותה."
          >
            <PhotoFrame
              src={sample.home}
              alt="אותה תמונה, מונפשת בעדינות"
              aiAnimated
              settle="static"
            />
          </Demo>
          <Demo
            title="UploadDropzone"
            rule="states/upload.svg. בהעלאה: נקודה זוחלת על קו קצר, בלי progress bar צועק."
          >
            <UploadDropzone
              state={dropState}
              onFiles={() => {
                setDropState("busy");
                window.setTimeout(() => setDropState("idle"), 2500);
              }}
            />
            <div className="doc-row">
              <Button size="sm" variant="ghost" onClick={() => setDropState("idle")}>
                idle
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDropState("busy")}>
                busy
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDropState("error")}>
                error
              </Button>
            </div>
          </Demo>
        </div>
      </Section>

      <Section
        id="film"
        title="סרט"
        lead="כרטיס כותרת על לילה, 2400ms. מעבר פרק = crossfade של 700ms. הכיתוב ליד הפריים, לא עליו."
      >
        <div className="doc-demos">
          <Demo wide title="FilmTitleCard" onReplay={replayFilm}>
            <FilmTitleCard
              key={rFilm}
              title="המסע של משפחת כהן"
              place="קזבלנקה — חיפה"
              years="1956–1957"
              dedication="הוכן באהבה על ידי מאיה"
              stillSrc={sample.ship}
              stillAlt="האונייה נגבה נכנסת לנמל חיפה"
            />
          </Demo>
          <Demo wide title="ChapterTransition" rule="תנועה ראשית אחת בפריים.">
            <ChapterTransition chapter={chapters[chapter]} />
            <div className="doc-row">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setChapter((c) => (c + 1) % chapters.length)}
              >
                הפרק הבא
              </Button>
            </div>
          </Demo>
        </div>
      </Section>

      <Section
        id="keepsake"
        title="מזכרת"
        lead="סופי: המכסה מסתובב לאחור ב־1400ms, ease-paper. סיבוב בלבד, בלי fade, בלי confetti. המכסה נשאר גלוי."
      >
        <div className="doc-demos">
          <Demo title="KeepsakeReveal" onReplay={replayLid}>
            <KeepsakeReveal key={rLid} trigger="view" size={260} />
          </Demo>
        </div>
      </Section>

      <Section
        id="illustrations"
        title="איורים"
        lead={`${illustrations.length} רכיבי React שנוצרו מה־SVG של הקיט. הצבעים רק מתוך הטוקנים: tone, accent, metal, surface.`}
      >
        <div className="doc-row">
          {(["ink", "sepia", "onInk"] as IllustrationTone[]).map((t) => (
            <Button
              key={t}
              size="sm"
              variant={tone === t ? "primary" : "secondary"}
              onClick={() => setTone(t)}
            >
              tone={t}
            </Button>
          ))}
        </div>
        {(["map", "objects", "cities", "states"] as const).map((g) => (
          <div key={g}>
            <h3 className="doc-group">{g}/</h3>
            <div className={`doc-illus${tone === "onInk" ? " is-night" : ""}`}>
              {illustrations
                .filter((i) => i.group === g)
                .map(({ name, slug, Component }) => (
                  <figure key={name}>
                    <Component
                      size={g === "cities" ? 180 : 120}
                      tone={tone}
                      surface={tone === "onInk" ? "night" : "paper"}
                    />
                    <figcaption>
                      <code>{`<${name} />`}</code>
                      <span>{slug}</span>
                    </figcaption>
                  </figure>
                ))}
            </div>
          </div>
        ))}
      </Section>
      <footer className="doc-footer">
        <p>
          תמונות לדוגמה: נהלל 1937 והאונייה נגבה בנמל חיפה, ארכיון, נחלת הכלל (ישראל). לשימוש בדמו
          בלבד. מקור: <code>ads/c1/photos/licenses.md</code>.
        </p>
      </footer>
    </div>
  );
}

function MotionBars() {
  const [k, replay] = useReplay();
  const [go, setGo] = useState(false);
  const run = () => {
    setGo(false);
    replay();
    requestAnimationFrame(() => requestAnimationFrame(() => setGo(true)));
  };
  return (
    <div className="doc-motion">
      <Button size="sm" variant="secondary" onClick={run}>
        הפעלה
      </Button>
      {Object.entries(duration)
        .filter(([n]) => n !== "stagger")
        .map(([name, ms]) => (
          <div key={`${name}${k}`} className="doc-bar">
            <span className="doc-bar__label">
              <b>{name}</b> <bdi>{ms}ms</bdi>
            </span>
            <span className="doc-bar__track">
              <span
                className="doc-bar__dot"
                style={{
                  insetInlineStart: go ? "calc(100% - 14px)" : "0",
                  transition: go
                    ? `inset-inline-start ${ms}ms ${name === "route" || name === "long" || name === "reveal" ? ease.paper : ease.ink}`
                    : "none",
                }}
              />
            </span>
          </div>
        ))}
      <p className="doc-small">
        Easing: ink <bdi>{ease.ink}</bdi> · paper <bdi>{ease.paper}</bdi> · exit{" "}
        <bdi>{ease.exit}</bdi> · stagger <bdi>{duration.stagger}ms</bdi>
      </p>
    </div>
  );
}
