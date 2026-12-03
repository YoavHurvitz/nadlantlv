/**
 * World-events spine for diaspora-to-Israel journeys.
 * Adapted from family-migration-story references/research-playbook.md §8 (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 *
 * An event is kept when the family's year window covers its date and, for an
 * origin event, a place in the tree matches that origin. These lines are context.
 * They do not prove that a particular ancestor was present.
 */
import type { WorldEvent } from "./dossier.ts";
import type { ResearchTarget } from "./familytree.ts";

const EAST = [
  "odessa",
  "odesa",
  "אודסה",
  "ukraine",
  "אוקראינה",
  "kiev",
  "kyiv",
  "קייב",
  "russia",
  "רוסיה",
  "soviet",
  "ussr",
  "ברית המועצות",
  "moscow",
  "מוסקבה",
  "leningrad",
  "לנינגרד",
  "minsk",
  "מינסק",
  "vilna",
  "vilnius",
  "וילנה",
  "kishinev",
  "chisinau",
  "קישינב",
  "bessarabia",
  "בסרביה",
  "moldova",
  "מולדובה",
  "belarus",
  "בלארוס",
  "lithuania",
  "ליטא",
  "latvia",
  "לטביה",
  "riga",
  "ריגה",
];

const POLAND = [
  "poland",
  "פולין",
  "warsaw",
  "ורשה",
  "lodz",
  "לודז",
  "krakow",
  "קרקוב",
  "lublin",
  "לובלין",
  "bialystok",
  "ביאליסטוק",
  "kielce",
  "קילצה",
];

const ROMANIA = [
  "romania",
  "רומניה",
  "iasi",
  "iași",
  "jassy",
  "יאסי",
  "יאשי",
  "bucharest",
  "בוקרשט",
];

const IRAQ = ["iraq", "עיראק", "baghdad", "בגדאד", "בגדד", "mosul", "מוצול", "basra", "בצרה"];

const YEMEN = ["yemen", "תימן", "aden", "עדן", "sana", "צנעא", "sanaa"];

const MOROCCO = [
  "morocco",
  "מרוקו",
  "casablanca",
  "קזבלנקה",
  "fez",
  "פאס",
  "marrakesh",
  "מרקש",
  "meknes",
  "מקנס",
  "tangier",
  "טנג'יר",
];

const ETHIOPIA = [
  "ethiopia",
  "אתיופיה",
  "חבש",
  "addis",
  "אדיס",
  "gondar",
  "גונדר",
  "beta israel",
  "ביתא ישראל",
];

const CENTRAL = [
  "germany",
  "גרמניה",
  "berlin",
  "ברלין",
  "vienna",
  "וינה",
  "prague",
  "פראג",
  "budapest",
  "בודפשט",
  "austria",
  "hungary",
  "הונגריה",
];

type SpineItem = WorldEvent & { match?: string[] };

const SPINE: SpineItem[] = [
  {
    date: "1881-03-13",
    scope: "region",
    match: EAST,
    text: {
      he: "אלכסנדר השני נרצח ב־13 במרץ 1881. בעקבות זאת פרצו פרעות באימפריה הרוסית, והחלה העלייה הראשונה לארץ ישראל העות'מאנית.",
      en: "Alexander II was assassinated on 13 March 1881. Pogroms followed across the Russian Empire, and the First Aliyah toward Ottoman Palestine began.",
    },
    sources: [
      "https://en.wikipedia.org/wiki/Assassination_of_Alexander_II_of_Russia",
      "https://en.wikipedia.org/wiki/First_Aliyah",
    ],
  },
  {
    date: "1903-04-19",
    scope: "region",
    match: EAST,
    text: {
      he: "ב־19 באפריל 1903 פרצו פרעות בקישינב. פרעות נוספות נמשכו בתחום המושב עד 1906.",
      en: "A pogrom began in Kishinev on 19 April 1903. Further pogroms ran across the Pale of Settlement through 1906.",
    },
    sources: ["https://en.wikipedia.org/wiki/Kishinev_pogrom"],
  },
  {
    date: "1917-11-07",
    scope: "world",
    match: EAST,
    text: {
      he: "מהפכת אוקטובר, ב־7 בנובמבר 1917, העלתה את הבולשביקים לשלטון ברוסיה.",
      en: "The October Revolution, on 7 November 1917, brought the Bolsheviks to power in Russia.",
    },
    sources: ["https://en.wikipedia.org/wiki/October_Revolution"],
  },
  {
    date: "1924-05-26",
    scope: "world",
    match: [...EAST, ...POLAND, ...ROMANIA],
    text: {
      he: "חוק ההגירה של ארצות הברית נחתם ב־26 במאי 1924 וצמצם בחדות את ההגירה ממזרח אירופה ומדרומה.",
      en: "The United States Immigration Act was signed on 26 May 1924 and sharply cut immigration from Eastern and Southern Europe.",
    },
    sources: ["https://en.wikipedia.org/wiki/Immigration_Act_of_1924"],
  },
  {
    date: "1933-01-30",
    scope: "world",
    match: [...EAST, ...POLAND, ...ROMANIA, ...CENTRAL],
    text: {
      he: "אדולף היטלר מונה לקנצלר גרמניה ב־30 בינואר 1933.",
      en: "Adolf Hitler was appointed chancellor of Germany on 30 January 1933.",
    },
    sources: ["https://en.wikipedia.org/wiki/Adolf_Hitler%27s_rise_to_power"],
  },
  {
    date: "1939-05-17",
    scope: "country",
    text: {
      he: "בריטניה פרסמה ב־17 במאי 1939 את הספר הלבן, שהגביל את העלייה היהודית לארץ ישראל.",
      en: "Britain published the White Paper on Palestine on 17 May 1939, limiting Jewish immigration.",
    },
    sources: ["https://avalon.law.yale.edu/20th_century/brwh1939.asp"],
  },
  {
    date: "1941-06-01",
    scope: "region",
    match: IRAQ,
    text: {
      he: "הפרהוד, פרעות ביהודי בגדאד, פרץ ב־1 ביוני 1941.",
      en: "The Farhud, a pogrom against the Jews of Baghdad, broke out on 1 June 1941.",
    },
    sources: ["https://en.wikipedia.org/wiki/Farhud"],
  },
  {
    date: "1941-06-22",
    scope: "world",
    match: [...EAST, ...POLAND, ...ROMANIA],
    text: {
      he: "גרמניה פלשה לברית המועצות ב־22 ביוני 1941.",
      en: "Germany invaded the Soviet Union on 22 June 1941.",
    },
    sources: ["https://en.wikipedia.org/wiki/Operation_Barbarossa"],
  },
  {
    date: "1941-06-29",
    scope: "region",
    match: ROMANIA,
    text: {
      he: "ב־29 ביוני 1941 פרצו פרעות ביאסי.",
      en: "A pogrom began in Iași on 29 June 1941.",
    },
    sources: ["https://en.wikipedia.org/wiki/Ia%C8%99i_pogrom"],
  },
  {
    date: "1946-07-04",
    scope: "region",
    match: POLAND,
    text: {
      he: "ב־4 ביולי 1946 אירעו פרעות בקילצה נגד יהודים ששבו לפולין אחרי השואה.",
      en: "A pogrom in Kielce on 4 July 1946 killed Jews who had returned to Poland after the Shoah.",
    },
    sources: ["https://en.wikipedia.org/wiki/Kielce_pogrom"],
  },
  {
    date: "1947-11-29",
    scope: "world",
    text: {
      he: "עצרת האו״ם אימצה ב־29 בנובמבר 1947 את תוכנית החלוקה של ארץ ישראל.",
      en: "The UN General Assembly adopted the plan to partition Palestine on 29 November 1947.",
    },
    sources: ["https://en.wikipedia.org/wiki/United_Nations_Partition_Plan_for_Palestine"],
  },
  {
    date: "1948-05-14",
    scope: "country",
    text: {
      he: "מדינת ישראל הוכרזה ב־14 במאי 1948.",
      en: "The State of Israel was declared on 14 May 1948.",
    },
    sources: ["https://en.wikipedia.org/wiki/Israeli_Declaration_of_Independence"],
  },
  {
    date: "1948-12-16",
    scope: "region",
    match: YEMEN,
    text: {
      he: "הטיסה הראשונה של מבצע על כנפי נשרים (מרבד הקסמים) יצאה מעדן ב־16 בדצמבר 1948, ובה יתומים מיהודי תימן בדרך לישראל.",
      en: "The first flight of Operation On Wings of Eagles (Magic Carpet) left Aden on 16 December 1948, carrying Yemenite Jewish orphans toward Israel.",
    },
    sources: ["https://en.wikipedia.org/wiki/Operation_Magic_Carpet_(Yemen)"],
  },
  {
    date: "1950-03-09",
    scope: "region",
    match: IRAQ,
    text: {
      he: "ב־9 במרץ 1950 פורסם בעיראק חוק שהתיר ליהודים לצאת אם יוותרו על אזרחותם. מבצע עזרא ונחמיה, ההטסה לישראל, בא אחריו באותו אביב.",
      en: "On 9 March 1950 Iraq published a law letting Jews leave if they gave up citizenship. The airlift known as Operation Ezra and Nehemiah followed that spring.",
    },
    sources: ["https://en.wikipedia.org/wiki/Operation_Ezra_and_Nehemiah"],
  },
  {
    date: "1956-03-02",
    scope: "region",
    match: MOROCCO,
    text: {
      he: "מרוקו זכתה בעצמאות ב־2 במרץ 1956. יציאת יהודי מרוקו, שכבר הייתה בעיצומה, נמשכה בעשור שאחרי כן.",
      en: "Morocco became independent on 2 March 1956. Emigration of Moroccan Jews, already underway, continued through the following decade.",
    },
    sources: ["https://en.wikipedia.org/wiki/History_of_the_Jews_in_Morocco"],
  },
  {
    date: "1956-03-20",
    scope: "region",
    match: ["tunisia", "תוניסיה", "tunis", "תוניס"],
    text: {
      he: "תוניסיה זכתה בעצמאות ב־20 במרץ 1956.",
      en: "Tunisia became independent on 20 March 1956.",
    },
    sources: ["https://en.wikipedia.org/wiki/Tunisian_independence"],
  },
  {
    date: "1967-06-05",
    scope: "country",
    text: {
      he: "מלחמת ששת הימים פרצה ב־5 ביוני 1967.",
      en: "The Six-Day War began on 5 June 1967.",
    },
    sources: ["https://en.wikipedia.org/wiki/Six-Day_War"],
  },
  {
    date: "1968-03-08",
    scope: "region",
    match: POLAND,
    text: {
      he: "הפגנות הסטודנטים בפולין ב־8 במרץ 1968 לוו במסע אנטישמי, ורבים מן היהודים שנותרו עזבו את פולין.",
      en: "Student protests in Poland on 8 March 1968 were followed by an antisemitic campaign, and many of the Jews who remained left Poland.",
    },
    sources: ["https://en.wikipedia.org/wiki/1968_Polish_political_crisis"],
  },
  {
    date: "1984-11-21",
    scope: "region",
    match: ETHIOPIA,
    text: {
      he: "מבצע משה, ההטסה של יהודי אתיופיה מסודאן, החל ב־21 בנובמבר 1984.",
      en: "Operation Moses, the airlift of Ethiopian Jews from Sudan, began on 21 November 1984.",
    },
    sources: ["https://en.wikipedia.org/wiki/Operation_Moses"],
  },
  {
    date: "1991-05-24",
    scope: "region",
    match: ETHIOPIA,
    text: {
      he: "מבצע שלמה הטיס את יהודי אתיופיה לישראל ב־24 במאי 1991.",
      en: "Operation Solomon airlifted Ethiopian Jews to Israel on 24 May 1991.",
    },
    sources: ["https://en.wikipedia.org/wiki/Operation_Solomon"],
  },
  {
    date: "1991-12-26",
    scope: "world",
    match: EAST,
    text: {
      he: "ברית המועצות פורקה ב־26 בדצמבר 1991, בעיצומה של העלייה הגדולה ממנה.",
      en: "The Soviet Union was dissolved on 26 December 1991, during the large post-Soviet aliyah.",
    },
    sources: ["https://en.wikipedia.org/wiki/Dissolution_of_the_Soviet_Union"],
  },
];

function fold(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

function covers(targets: ResearchTarget[], year: number): boolean {
  return targets.some((target) => {
    if (target.window) return year >= target.window[0] && year <= target.window[1];
    return target.firstYear != null && Math.abs(target.firstYear - year) <= 20;
  });
}

/** Events whose date falls in a target window and whose origin, if any, matches a family place. */
export function worldEventsForTargets(targets: ResearchTarget[]): WorldEvent[] {
  const blob = fold(targets.map((target) => target.place).join("\n"));
  const events: WorldEvent[] = [];
  for (const item of SPINE) {
    const year = Number(item.date.slice(0, 4));
    if (!Number.isFinite(year) || !covers(targets, year)) continue;
    if (item.match && !item.match.some((token) => blob.includes(fold(token)))) continue;
    events.push({ date: item.date, scope: item.scope, text: item.text, sources: item.sources });
  }
  return events;
}
