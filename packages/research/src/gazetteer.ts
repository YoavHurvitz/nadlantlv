export type LonLat = [number, number];

/**
 * A small offline list so a storyboard can place a known town without a network call.
 * It is a map aid, not a historical claim. Unknown places stay without coordinates,
 * and the route is still marked representative.
 */
type Entry = { name: string; keys: string[]; c: LonLat; port?: boolean };

const ENTRIES: Entry[] = [
  { name: "Odessa", keys: ["Odessa", "אודסה", "Одеса"], c: [30.7233, 46.4825], port: true },
  { name: "Warsaw", keys: ["Warsaw", "Warszawa", "ורשה"], c: [21.0122, 52.2297] },
  { name: "Haifa", keys: ["Haifa", "חיפה"], c: [34.9896, 32.794], port: true },
  { name: "Jerusalem", keys: ["Jerusalem", "ירושלים"], c: [35.2137, 31.7683] },
  { name: "Tel Aviv", keys: ["Tel Aviv", "תל אביב", "Tel Aviv-Yafo"], c: [34.7818, 32.0853] },
  { name: "Jaffa", keys: ["Jaffa", "יפו", "Yafo"], c: [34.7516, 32.0504], port: true },
  { name: "Baghdad", keys: ["Baghdad", "בגדאד", "בגדד"], c: [44.3661, 33.3152] },
  { name: "Casablanca", keys: ["Casablanca", "קזבלנקה"], c: [-7.5898, 33.5731], port: true },
  {
    name: "Thessaloniki",
    keys: ["Thessaloniki", "Salonika", "Salonica", "סלוניקי"],
    c: [22.9444, 40.6401],
    port: true,
  },
  { name: "Izmir", keys: ["Izmir", "Smyrna", "איזמיר"], c: [27.1428, 38.4237], port: true },
  {
    name: "Istanbul",
    keys: ["Istanbul", "Constantinople", "איסטנבול"],
    c: [28.9784, 41.0082],
    port: true,
  },
  { name: "Aden", keys: ["Aden", "עדן"], c: [45.0187, 12.7855], port: true },
  { name: "Sanaa", keys: ["Sanaa", "Sana'a", "צנעא"], c: [44.2075, 15.3694] },
  { name: "Alexandria", keys: ["Alexandria", "אלכסנדריה"], c: [29.9187, 31.2001], port: true },
  { name: "Cairo", keys: ["Cairo", "קהיר"], c: [31.2357, 30.0444] },
  { name: "Beirut", keys: ["Beirut", "ביירות"], c: [35.5018, 33.8938], port: true },
  { name: "Damascus", keys: ["Damascus", "דמשק"], c: [36.2765, 33.5138] },
  { name: "Aleppo", keys: ["Aleppo", "חלב"], c: [37.1343, 36.2021] },
  { name: "Tripoli", keys: ["Tripoli", "טריפולי"], c: [13.1913, 32.8872], port: true },
  { name: "Tunis", keys: ["Tunis", "תוניס"], c: [10.1815, 36.8065], port: true },
  { name: "Fez", keys: ["Fez", "Fes", "פאס"], c: [-5.0078, 34.0181] },
  { name: "Vilnius", keys: ["Vilnius", "Vilna", "וילנה"], c: [25.2797, 54.6872] },
  { name: "Chisinau", keys: ["Chisinau", "Kishinev", "קישינב"], c: [28.8575, 47.0105] },
  { name: "Lodz", keys: ["Lodz", "Łódź", "לודז'"], c: [19.456, 51.7592] },
  { name: "Krakow", keys: ["Krakow", "Kraków", "קרקוב"], c: [19.945, 50.0647] },
  { name: "Lviv", keys: ["Lviv", "Lemberg", "לבוב"], c: [24.0316, 49.842] },
  { name: "Minsk", keys: ["Minsk", "מינסק"], c: [27.5615, 53.9045] },
  { name: "Riga", keys: ["Riga", "ריגה"], c: [24.1052, 56.9496], port: true },
  { name: "Berlin", keys: ["Berlin", "ברלין"], c: [13.405, 52.52] },
  { name: "Bucharest", keys: ["Bucharest", "București", "בוקרשט"], c: [26.1025, 44.4268] },
  { name: "Bukhara", keys: ["Bukhara", "בוכרה"], c: [64.421, 39.7681] },
  {
    name: "Berdychiv",
    keys: ["Berdychiv", "Berdichev", "ברדיצ'ב", "ברדיצ׳ב"],
    c: [28.584, 49.892],
  },
  { name: "Algiers", keys: ["Algiers", "אלג'יר", "אלג׳יר"], c: [3.0588, 36.7538], port: true },
  { name: "Sao Paulo", keys: ["Sao Paulo", "São Paulo", "סאו פאולו"], c: [-46.6333, -23.5505] },
  { name: "Tabriz", keys: ["Tabriz", "תבריז"], c: [46.2919, 38.08] },
  { name: "Innsbruck", keys: ["Innsbruck", "אינסברוק"], c: [11.4041, 47.2692] },
  { name: "Vienna", keys: ["Vienna", "Wien", "וינה"], c: [16.3738, 48.2082] },
  { name: "Lod", keys: ["Lod", "לוד", "Lydda"], c: [34.895, 31.9514] },
  {
    name: "Buenos Aires",
    keys: ["Buenos Aires", "בואנוס איירס"],
    c: [-58.3816, -34.6037],
  },
  { name: "Marseille", keys: ["Marseille", "מרסיי"], c: [5.3698, 43.2965], port: true },
  { name: "New York", keys: ["New York", "ניו יורק"], c: [-74.006, 40.7128], port: true },
  { name: "Ellis Island", keys: ["Ellis Island"], c: [-74.0396, 40.6995], port: true },
  { name: "Tehran", keys: ["Tehran", "טהרן"], c: [51.389, 35.6892] },
  { name: "Safed", keys: ["Safed", "Tzfat", "צפת"], c: [35.496, 32.9646] },
  { name: "Tiberias", keys: ["Tiberias", "טבריה"], c: [35.5312, 32.7959] },
  {
    name: "Kharkiv",
    keys: ["Kharkiv", "Kharkov", "חרקוב", "Харьков", "Харків"],
    c: [36.2304, 49.9935],
  },
  { name: "Moscow", keys: ["Moscow", "Москва", "מוסקבה"], c: [37.6173, 55.7558] },
  { name: "Ashdod", keys: ["Ashdod", "אשדוד", "Ашдод"], c: [34.6553, 31.8044] },
  {
    name: "Ben Gurion Airport",
    keys: ["Ben Gurion", 'נתב"ג', "נתב״ג", "Natbag"],
    c: [34.8706, 32.0055],
  },
  { name: "Kyiv", keys: ["Kyiv", "Kiev", "קייב", "Киев", "Київ"], c: [30.5234, 50.4501] },
  { name: "Addis Ababa", keys: ["Addis Ababa", "אדיס אבבה"], c: [38.7578, 9.032] },
  { name: "Beer Sheva", keys: ["Beer Sheva", "Be'er Sheva", "באר שבע"], c: [34.7915, 31.2529] },
  { name: "Tbilisi", keys: ["Tbilisi", "טביליסי"], c: [44.8271, 41.7151] },
  { name: "Baku", keys: ["Baku", "באקו"], c: [49.8671, 40.4093] },
  { name: "Tashkent", keys: ["Tashkent", "טשקנט"], c: [69.2401, 41.2995] },
];

function norm(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export type GazetteerHit = { name: string; label: string; c: LonLat; port: boolean };

/** Israeli arrivals the short form can pin. Canonical gazetteer names. */
export const ISRAEL_CANONICAL = [
  "Haifa",
  "Jaffa",
  "Tel Aviv",
  "Jerusalem",
  "Ashdod",
  "Beer Sheva",
  "Ben Gurion Airport",
  "Lod",
  "Safed",
  "Tiberias",
] as const;

export function gazetteerLookup(
  name: string | null | undefined,
): { name: string; c: LonLat; port: boolean } | null {
  if (!name?.trim()) return null;
  const direct = find(norm(name));
  if (direct) return direct;
  const head = norm(name.split(",")[0] ?? "");
  return find(head);
}

/** Places whose name or alias contains the query. The label is the alias that matched. */
export function gazetteerSuggest(query: string, limit = 6): GazetteerHit[] {
  const q = norm(query);
  if (q.length < 1) return [];
  const hits: GazetteerHit[] = [];
  for (const entry of ENTRIES) {
    const key = entry.keys.find((alias) => norm(alias).includes(q));
    if (!key) continue;
    hits.push({ name: entry.name, label: key, c: entry.c, port: Boolean(entry.port) });
    if (hits.length >= limit) break;
  }
  return hits;
}

export function israelSuggest(query: string): GazetteerHit[] {
  const allowed = new Set<string>(ISRAEL_CANONICAL);
  const q = norm(query);
  const hits: GazetteerHit[] = [];
  for (const entry of ENTRIES) {
    if (!allowed.has(entry.name)) continue;
    const key =
      entry.keys.find((alias) => (q ? norm(alias).includes(q) : /[\u0590-\u05ff]/.test(alias))) ??
      entry.keys[0]!;
    if (q && !entry.keys.some((alias) => norm(alias).includes(q))) continue;
    hits.push({ name: entry.name, label: key, c: entry.c, port: Boolean(entry.port) });
  }
  return hits;
}

function find(key: string): { name: string; c: LonLat; port: boolean } | null {
  const entry = ENTRIES.find((item) => item.keys.some((alias) => norm(alias) === key));
  return entry ? { name: entry.name, c: entry.c, port: Boolean(entry.port) } : null;
}

export function samePlace(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  if (norm(a) === norm(b)) return true;
  const left = gazetteerLookup(a);
  const right = gazetteerLookup(b);
  return Boolean(left && right && left.name === right.name);
}
