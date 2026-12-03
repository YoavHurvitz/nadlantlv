/* Approved kit art. The landing CSS sizes these images; next/image would override that. */
/* eslint-disable @next/next/no-img-element */
import {
  AiPill,
  KeepsakeReveal,
  PhotoFrameMark,
  RouteWaypoints,
  StateKeepsakeBox,
  StateUpload,
} from "@fj/design-system";

import { HeroMap, JourneyStrip, LandingReveals, Ornament } from "@/components/landing-motion";
import { SiteHeader } from "@/components/site-header";
import { Link } from "@/i18n/navigation";
import { OFFERS } from "@/lib/offers";

export function Landing() {
  const film = OFFERS[0]!;
  const album = OFFERS[1]!;
  return (
    <div className="landing" lang="he" dir="rtl">
      <a className="skip" href="#main">
        דלגו לתוכן
      </a>
      <SiteHeader />
      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="kicker">
              ארכיון משפחתי
              <span className="kicker-dots" aria-hidden="true">
                ·
              </span>
              מפה
              <span className="kicker-dots" aria-hidden="true">
                ·
              </span>
              סרט
              <span className="kicker-dots" aria-hidden="true">
                ·
              </span>
              מזכרת
            </p>
            <h1 id="hero-title">הדרך שעשו הוריכם, על מפה אחת.</h1>
            <p className="lede">
              מעלים תמונות ישנות. אנחנו מציירים את המסע על מפה ומנפישים את התמונות, והכול הופך לסרט
              ולמזכרת שנשארים במשפחה.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/journey">
                בואו נתחיל
              </Link>
              <a className="btn btn-secondary" href="#example">
                צפו בדוגמה
              </a>
            </div>
            <ul className="origins" aria-label="מוצאים לדוגמה">
              <li>מרוקו</li>
              <li>עיראק</li>
              <li>תימן</li>
              <li>פולין</li>
              <li>אתיופיה</li>
              <li>רוסיה</li>
            </ul>
          </div>
          <div className="hero-map">
            <HeroMap />
          </div>
        </section>

        <Ornament />

        <section className="section" id="how" aria-labelledby="how-title">
          <div className="wrap">
            <div className="section-head mk-reveal">
              <p className="kicker">איך זה עובד</p>
              <h2 id="how-title">מפה, תמונות, סרט ומזכרת.</h2>
            </div>
            <ol className="steps">
              <li className="step mk-reveal">
                <RouteWaypoints className="step-mark" size="auto" />
                <span className="step-num">01</span>
                <h3>המפה</h3>
                <p>אתם מספרים מאיפה באה המשפחה. אנחנו מציירים את הדרך, מתחנה לתחנה — משם לכאן.</p>
              </li>
              <li className="step mk-reveal mk-reveal-stagger-1">
                <StateUpload className="step-mark" size="auto" />
                <span className="step-num">02</span>
                <h3>התמונות</h3>
                <p>
                  מעלים תמונות ישנות מהאלבום או מהמגירה בבית ההורים. עובדים עם מה שנשאר. לא ממציאים
                  פנים חסרות.
                </p>
              </li>
              <li className="step mk-reveal mk-reveal-stagger-2">
                <PhotoFrameMark className="step-mark" size="auto" />
                <span className="step-num">03</span>
                <h3>הסרט</h3>
                <p>
                  אנחנו מנפישים, ואתם מקבלים סרט. התנועה נוצרה ב־AI כדי להרגיש את הרגע; התמונה
                  המקורית נשארת איתכם. כל קטע נושא את המקום ואת השנה.
                </p>
              </li>
              <li className="step mk-reveal mk-reveal-stagger-3">
                <StateKeepsakeBox className="step-mark" size="auto" />
                <span className="step-num">04</span>
                <h3>המזכרת</h3>
                <p>
                  אלבום מודפס בכריכת בד, וכרטיס עם קישור לסרט — נשלחים הביתה, כדי שהדרך תישאר בידיים
                  שלכם.
                </p>
              </li>
            </ol>
            <figure className="figure mk-reveal">
              <div className="frame frame--night has-ai-pill">
                <AiPill />
                <img
                  src="/landing/film-player.png"
                  alt="נגן הסרט: תמונה בספיה של משפחה, כיתוב ״סבתא רחל עולה על האונייה, קזבלנקה 1956״, ומיני־מפה בפינה שמראה את התחנה"
                  width={1600}
                  height={1000}
                />
              </div>
            </figure>
          </div>
        </section>

        <section className="section example" id="example" aria-labelledby="example-title">
          <div className="wrap split">
            <div className="split-copy">
              <p className="kicker">דוגמה</p>
              <h2 id="example-title">מקזבלנקה לחיפה, 1956.</h2>
              <p className="note">זו דוגמה למפה משפחתית, לא סיפור של לקוח.</p>
              <p>
                סבתא רחל ממשפחת כהן עלתה מקזבלנקה, עברה במרסיי, והגיעה לנמל חיפה. הדרך נשמרת על
                המפה, והתמונות חוזרות לנוע בסרט.
              </p>
              <JourneyStrip />
              <ol className="stations">
                <li>
                  <span className="dot" aria-hidden="true" />
                  <span className="place">קזבלנקה</span>
                  <span className="year">1956</span>
                </li>
                <li>
                  <span className="dot-mid" aria-hidden="true" />
                  <span className="place">מרסיי</span>
                  <span className="year">1957</span>
                </li>
                <li>
                  <span className="dot-end" aria-hidden="true" />
                  <span className="place">נמל חיפה</span>
                  <span className="year">1957</span>
                </li>
              </ol>
            </div>
            <div className="split-visual mk-reveal">
              <div className="frame">
                <img
                  src="/landing/map-ui.png"
                  alt="ממשק המפה: מסלולים ביין ממרוקו, מצרפת ומפולין אל חיפה, ופאנל הסיפור של משפחת כהן"
                  width={1600}
                  height={1000}
                />
              </div>
              <p className="caption">המפה והפאנל, בדוגמה של משפחת כהן.</p>
            </div>
          </div>
        </section>

        <section className="section" id="keepsake" aria-labelledby="keep-title">
          <div className="wrap split">
            <div className="split-copy">
              <p className="kicker">המזכרת</p>
              <h2 id="keep-title">המזכרת שמגיעה הביתה.</h2>
              <p>אותה מפה, בלי המסך. משהו שאפשר להחזיק, לפתוח בערב שישי, ולהעביר הלאה.</p>
              <ul className="keep-list">
                <li>
                  <strong>האלבום.</strong> 24 עמודים, כריכת בד כחולה, עם הטבעת זהב של החותם והשם.
                </li>
                <li>
                  <strong>הכרטיס.</strong> QR וקישור לסרט, כדי שהתמונות יישארו קרובות גם אחרי
                  שהאלבום על המדף.
                </li>
              </ul>
              <KeepsakeReveal
                className="keepsake-reveal"
                size={200}
                label="חבילת המזכרת נפתחת: המכסה מסתובב לאחור"
              />
            </div>
            <div className="split-visual mk-reveal">
              <div className="frame">
                <img
                  src="/landing/keepsake.png"
                  alt="איור של אלבום בד וכרטיס. ההדפס הממוסגר וחותם השעווה שבאיור אינם כלולים בחבילה."
                  width={1600}
                  height={1000}
                />
              </div>
              <p className="caption">
                בחבילה: אלבום מודפס וכרטיס עם קישור לסרט. ההדפס הממוסגר וחותם השעווה שבאיור אינם
                כלולים.
              </p>
            </div>
          </div>
        </section>

        <section className="section waitlist" id="start" aria-labelledby="start-title">
          <div className="wrap-narrow">
            <div className="wait-panel mk-reveal">
              <StateKeepsakeBox className="wait-mark" size={96} />
              <h2 id="start-title">בואו נתחיל.</h2>
              <p className="lede">
                סרט בלבד ₪{film.shekel}, או סרט ואלבום מודפס של {album.pages} עמודים בכריכת בד עם
                קישור לסרט ₪{album.shekel}. משלוח בישראל כלול באלבום.
              </p>
              <Link className="btn btn-primary" href="/journey">
                בואו נתחיל
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-inner">
          <div className="footer-brand">
            <img
              className="logo-full"
              src="/landing/logo-primary.svg"
              alt="משם לכאן"
              width={180}
              height={133}
            />
            <p className="latin">Misham Kan · a family atlas</p>
          </div>
          <div className="footer-meta">
            <p className="promise">הסיפור שלהם לא נעלם.</p>
            <p>© 2026 משם לכאן</p>
          </div>
        </div>
      </footer>
      <LandingReveals />
      <noscript>
        <style>{`.landing .mk-reveal { opacity: 1; transform: none; }`}</style>
      </noscript>
    </div>
  );
}
