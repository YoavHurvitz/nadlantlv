/**
 * The ten research questions.
 * Single source: docs/research-questions-he.md §10 (product spec, 3 Dec 2026).
 * Upstream wording: family-migration-story research-playbook §3, commit 18752da.
 * https://github.com/f/family-migration-story
 *
 * Russian copy in this module needs a native-speaker proofread before it is
 * treated as final. `needs_native_review` is true on every `ru` block.
 * Do not machine-translate over these strings.
 *
 * Confidence labels (documented / probable / tradition / speculative) are not
 * defined here. They belong to packages/research/src/confidence.ts in the
 * map/report work, so the two modules can land without overwriting each other.
 */

export const RU_NEEDS_NATIVE_REVIEW = true as const;

export type QuestionLang = "he" | "en" | "ru";

export type QuestionCopy = {
  q: string;
  helper: string;
  placeholder: string;
};

export type QuestionCopyRu = QuestionCopy & {
  /** Native-speaker proofread still required. Not a machine translation to ship. */
  needs_native_review: true;
};

export const QUESTION_KEYS = [
  "q1_name_and_state",
  "q10_register_implications",
  "q3_what_people_did",
  "q9_what_is_still_there",
  "q5_migrations",
  "q8_laws_and_institutions",
  "q2_who_lived_there",
  "q7_disasters_and_disease",
  "q4_wars_and_violence",
  "q6_other_side_of_mirror",
] as const;

export type QuestionKey = (typeof QUESTION_KEYS)[number];

/** Phase 0 suitcase prompt. It is oral history, not one of the ten. */
export const ORAL_HISTORY_KEY = "oral_history_trunk" as const;

export type AnswerQuestionKey = QuestionKey | typeof ORAL_HISTORY_KEY;

export type QuestionTopic =
  | "name_and_state"
  | "register_implications"
  | "what_people_did"
  | "what_is_still_there"
  | "migrations"
  | "laws_and_institutions"
  | "who_lived_there"
  | "disasters_and_disease"
  | "wars_and_violence"
  | "other_side_of_mirror";

/**
 * Words that may leave the system on a place+year query.
 * They describe the topic. They are never a person's name or the family's sentence.
 */
export const TOPIC_QUERY_WORDS: Record<QuestionTopic, string> = {
  name_and_state: "historic place name",
  register_implications: "civil register",
  what_people_did: "local economy",
  what_is_still_there: "historic buildings",
  migrations: "emigration route",
  laws_and_institutions: "citizenship law",
  who_lived_there: "population census",
  disasters_and_disease: "famine epidemic",
  wars_and_violence: "war occupation",
  other_side_of_mirror: "population exchange",
};

export type ResearchQuestion = {
  key: QuestionKey;
  order: number;
  source_order: number;
  screen: readonly string[];
  required: false | "place_name_as_family_says";
  optional_parts?: readonly string[];
  skip_allowed: true;
  whatsapp_grandma: boolean;
  input_type: readonly string[];
  surfaces: readonly string[];
  topic: QuestionTopic;
  source_en: string;
  he: QuestionCopy;
  ru: QuestionCopyRu;
  en: QuestionCopy;
  sensitive?: boolean;
  default_include_in_film?: boolean;
  chips?: {
    he: readonly string[];
    en: readonly string[];
    /** Russian chip labels still need a native proofread. */
    ru: readonly string[];
    ru_needs_native_review: true;
  };
  note?: string;
};

export const RESEARCH_META = {
  product: "misham-kan",
  updated: "2026-12-03",
  timezone_note: "Asia/Jerusalem",
  source_repo: "https://github.com/f/family-migration-story",
  source_commit: "18752da",
  source_files: [
    "skills/family-migration-story/references/research-playbook.md",
    "skills/family-migration-story/references/story-guide.md",
    "skills/family-migration-story/references/data-formats.md",
    "skills/family-migration-story/SKILL.md",
  ],
  ru_needs_native_review: RU_NEEDS_NATIVE_REVIEW,
  ask_order: QUESTION_KEYS,
  new_screens: ["2.25", "3.3", "7.3"],
  /** Screen 2.25 (tree upload) is a separate piece of work and is not built here. */
  deferred_screens: ["2.25"],
  grandma_prompt_default_keys: [
    "q9_what_is_still_there",
    "q1_name_and_state",
    "q3_what_people_did",
    "q5_migrations",
    ORAL_HISTORY_KEY,
  ],
} as const;

/**
 * Language chips for q1, as the spec names them.
 * The labels stay in the language they name, in every interface language.
 */
export const LANGUAGE_CHIPS = [
  { id: "he", label: "עברית" },
  { id: "ru", label: "Русский" },
  { id: "en", label: "English" },
  { id: "other", label: "אחר" },
] as const;

const ru = (copy: QuestionCopy): QuestionCopyRu => ({
  ...copy,
  needs_native_review: true,
});

export const RESEARCH_QUESTIONS = [
  {
    key: "q1_name_and_state",
    order: 1,
    source_order: 1,
    screen: ["2.3", "3.1"],
    required: "place_name_as_family_says",
    optional_parts: ["historic_names", "languages", "state_changes"],
    skip_allowed: true,
    whatsapp_grandma: true,
    input_type: ["place_autocomplete", "free_text", "language_chips", "year_picker"],
    surfaces: [
      "map_pin",
      "map_cartouche",
      "film_caption",
      "book_map_spread",
      "report_then_and_now",
    ],
    topic: "name_and_state",
    source_en:
      "Name and state. What was the place called then, in which languages, and which state, province and district was it in? (Ottoman vilayet/sancak/kaza; Habsburg Bezirk; Russian oblast/okrug.) When did that change, and how?",
    he: {
      q: "איך קראו אז למקום, ובאיזו מדינה הוא היה?",
      helper: "אפשר לכתוב את השם כפי שהמשפחה אומרת אותו, גם אם הוא כבר לא מופיע במפה.",
      placeholder: "למשל חרקוב, כמו שהמשפחה קוראת, או חארקוב, או Харьков.",
    },
    ru: ru({
      q: "Как тогда называлось это место, и в каком государстве оно было?",
      helper: "Можно написать имя так, как его произносит семья, даже если его уже нет на карте.",
      placeholder: "Харьков, как говорили дома.",
    }),
    en: {
      q: "What was the place called then, and which country was it in?",
      helper: "You can write the name the family uses, even if it no longer appears on maps.",
      placeholder: "Kharkiv, as the family says it — or Kharkov.",
    },
  },
  {
    key: "q10_register_implications",
    order: 2,
    source_order: 10,
    screen: ["2.25", "3.3"],
    required: false,
    skip_allowed: true,
    whatsapp_grandma: false,
    input_type: ["gedcom_upload", "document_photo", "year_picker", "place_autocomplete"],
    surfaces: ["map_stop_link", "report", "film_caption_if_graded", "book_dates"],
    topic: "register_implications",
    note: "Source text is about Turkish civil registers (including 1 July year-only dates). Same idea, adapted to aliyah files, community registers, marriage records and GEDCOM. Registration place is not always a residence. gedcom_upload and document_photo belong to screen 2.25, which this change does not build. On 3.3 the family can type the place, the year, and a sentence.",
    source_en:
      "What the register implies. Register place, register volume/household numbers, marriage partners' origins, dates rounded to 1 July. See §7.",
    he: {
      q: "מה כתוב במסמכים הרשמיים — מקום הרישום, התאריכים, ומאין באו בני הזוג?",
      helper:
        "לא תמיד מקום הרישום הוא המקום שבו גרו. אם כתובה רק שנה, נשמור אותה כשנה, בלי להמציא יום.",
      placeholder: "למשל נרשמו באשדוד ב־1991; השנה ידועה, היום לא.",
    },
    ru: ru({
      q: "Что сказано в официальных бумагах — место регистрации, даты, и откуда были супруги?",
      helper:
        "Место регистрации не всегда место, где жили. Если известен только год, мы сохраним только год.",
      placeholder: "Зарегистрированы в Ашдоде в 1991 году; день неизвестен.",
    }),
    en: {
      q: "What do the official records say — the place of registration, the dates, and where a spouse came from?",
      helper:
        "A registration place is not always where people lived. If only a year is known, we keep it as a year.",
      placeholder: "Registered in Ashdod in 1991; the year is known, the day is not.",
    },
  },
  {
    key: "q3_what_people_did",
    order: 3,
    source_order: 3,
    screen: ["3.1", "3.3", "5.3"],
    required: false,
    skip_allowed: true,
    whatsapp_grandma: true,
    input_type: ["chips", "free_text", "voice_memo"],
    surfaces: ["film_origin", "book_origin", "report", "map_story_panel"],
    topic: "what_people_did",
    chips: {
      he: ["מלאכה", "מסחר", "לימודים", "בית", "אחר"],
      en: ["A trade", "A shop", "Studies", "Home", "Other"],
      ru: ["Ремесло", "Торговля", "Учёба", "Дом", "Другое"],
      ru_needs_native_review: true,
    },
    source_en:
      "What people did. The local economy: tobacco, fishing, silk, olives, mining, trade, a garrison, a railway. It tells you what a family member likely did.",
    he: {
      q: "במה עסקו האנשים במקום, ומה עשתה המשפחה?",
      helper: "מלאכה, מסחר, לימודים, בית — גם פרט קטן עוזר.",
      placeholder: "למשל סבתא עבדה במכון, הסבא היה מורה.",
    },
    ru: ru({
      q: "Чем занимались люди в том месте, и чем занималась семья?",
      helper: "Ремесло, торговля, учёба, дом — даже маленькая деталь поможет.",
      placeholder: "Бабушка работала на заводе, дедушка был учителем.",
    }),
    en: {
      q: "What did people do there, and what did the family do?",
      helper: "A trade, a shop, studies, the home — even a small detail helps.",
      placeholder: "She worked at the plant; he was a teacher.",
    },
  },
  {
    key: "q9_what_is_still_there",
    order: 4,
    source_order: 9,
    screen: ["4.3", "5.1", "5.3", "3.3"],
    required: false,
    skip_allowed: true,
    whatsapp_grandma: true,
    input_type: ["free_text", "voice_memo", "photo"],
    surfaces: [
      "film_origin",
      "film_family_today",
      "book_spreads",
      "report_what_remains",
      "map_story_panel",
    ],
    topic: "what_is_still_there",
    source_en:
      "What is still there: buildings, a mosque or church, a cemetery, a museum (exchange museums, local history museums), the old name on a map, a festival, a dish, a dialect.",
    he: {
      q: "מה נשאר מהמקום — בית, רחוב, בית קברות, מאכל, ניגון, או מילה שהמשפחה עוד אומרת?",
      helper: "גם משפט אחד, או ריח של תבשיל, הם דרך חזרה.",
      placeholder: "למשל העוגה שסבתא אופה, והמילה שהיא עוד אומרת ברוסית.",
    },
    ru: ru({
      q: "Что осталось от того места — дом, улица, кладбище, блюдо, напев, или слово, которое семья всё ещё говорит?",
      helper: "Даже одна фраза или запах пирога — это уже дорога назад.",
      placeholder:
        "Пирог, который бабушка печёт на праздник, и слово, которое она всё ещё говорит по-русски.",
    }),
    en: {
      q: "What remains of the place — a house, a street, a cemetery, a dish, a tune, or a word the family still says?",
      helper: "Even one sentence, or the smell of a dish, is a way back.",
      placeholder: "The cake she still bakes, and a word she still says in Russian.",
    },
  },
  {
    key: "q5_migrations",
    order: 5,
    source_order: 5,
    screen: ["2.3", "3.1", "5.3", "3.3"],
    required: false,
    skip_allowed: true,
    whatsapp_grandma: true,
    input_type: ["year_picker", "chips", "place_autocomplete", "free_text", "voice_memo"],
    surfaces: ["map_route", "film_journey", "film_arrival", "book_journey", "report"],
    topic: "migrations",
    chips: {
      he: ["רכבת", "אונייה", "מטוס", "ברגל", "לא בטוח"],
      en: ["Train", "Ship", "Plane", "On foot", "Not sure"],
      ru: ["Поезд", "Пароход", "Самолёт", "Пешком", "Не уверен"],
      ru_needs_native_review: true,
    },
    note: "Ask how and when first. Why they left is optional, later in the same question, always skippable.",
    source_en:
      "Migrations. Did people arrive (muhacir settlement after 1878, refugees after 1912-13, exchange settlers after 1923) or leave (emigration to America, flight, deportation)? Who organised it, by land or sea, along which route?",
    he: {
      q: "האם באו אל המקום, או יצאו ממנו — ואיך נעשתה הדרך?",
      helper:
        "ברגל, ברכבת, באונייה, במטוס. גם אם זוכרים רק קטע, זה מספיק. למה עזבו אפשר לספר עכשיו, אחר כך, או לדלג.",
      placeholder: "למשל יצאו מחרקוב ב־1991, רכבת, ואחר כך עלו לישראל.",
    },
    ru: ru({
      q: "Люди пришли в это место или ушли из него — и как пролегал путь?",
      helper:
        "Пешком, поездом, на пароходе, самолётом. Даже обрывок пути достаточен. Почему уехали, можно рассказать сейчас, позже, или пропустить.",
      placeholder: "Выехали из Харькова в 1991 году, поездом, а потом поднялись в Израиль.",
    }),
    en: {
      q: "Did people arrive there, or leave — and how did they travel?",
      helper:
        "On foot, by train, by ship, by plane. Even a fragment of the route is enough. Why they left can be told now, later, or skipped.",
      placeholder: "They left Kharkiv in 1991 by train, and later came to Israel.",
    },
  },
  {
    key: "q8_laws_and_institutions",
    order: 6,
    source_order: 8,
    screen: ["3.3", "5.3"],
    required: false,
    skip_allowed: true,
    whatsapp_grandma: false,
    input_type: ["confirm_finding", "free_text", "voice_memo"],
    surfaces: ["report_timeline", "film_if_graded", "book_if_approved"],
    topic: "laws_and_institutions",
    source_en:
      "Laws and institutions that touched the family: conscription, land registration, the 1934 Surname Law in Turkey, citizenship rules, exchange property rules (tasfiye, iskân), the end of the caliphate, alphabet reform, new borders.",
    he: {
      q: "האם היה חוק, גבול חדש או מוסד שנגע במשפחה באותן שנים?",
      helper: "למשל תעודות, אזרחות, גיוס, שינוי שם, רכוש. אם לא בטוחים, נשאיר למחקר.",
      placeholder: "למשל קיבלו אזרחות אחרי העלייה; את הפרטים בדיוק כבר לא זוכרים.",
    },
    ru: ru({
      q: "Был ли закон, новая граница или учреждение, которые коснулись семьи в те годы?",
      helper:
        "Например документы, гражданство, призыв, перемена имени, имущество. Если неуверены — оставим это исследованию.",
      placeholder: "Гражданство получили после приезда; точных подробностей уже не помнят.",
    }),
    en: {
      q: "Was there a law, a new border, or an institution that touched the family in those years?",
      helper:
        "Papers, citizenship, conscription, a change of name, property. If you are unsure, we can leave it to the research.",
      placeholder:
        "They received citizenship after arrival; the exact details are no longer remembered.",
    },
  },
  {
    key: "q2_who_lived_there",
    order: 7,
    source_order: 2,
    screen: ["3.3", "5.3"],
    required: false,
    skip_allowed: true,
    whatsapp_grandma: false,
    input_type: ["free_text", "voice_memo"],
    surfaces: ["map_story_panel", "report", "film_if_not_skipped"],
    topic: "who_lived_there",
    note: "Engine may research population make-up from sources. The family UI must not use ethnicity chips or stereotyped marks.",
    source_en:
      "Who lived there. Size and make-up of the population in the period: Muslims/Christians/Jews, Turkish/Greek/Bulgarian/Armenian/Kurdish/Laz/Circassian speakers, villagers/townsmen. Use yearbooks (salname), censuses, travellers' counts.",
    he: {
      q: "איך נראתה הקהילה שם באותן שנים? מי גר ברחוב, ומי היו השכנים?",
      helper: "רק מה שזוכרים, ורק אם נוח לספר. אפשר לדלג.",
      placeholder: "למשל ברחוב גרו משפחות יהודיות, והשכנים מעבר לכביש היו רוסים.",
    },
    ru: ru({
      q: "Какой была община в те годы? Кто жил на улице, кто были соседи?",
      helper: "Только то, что помнят, и только если удобно рассказать. Можно пропустить.",
      placeholder: "На улице жили еврейские семьи, а через дорогу — русские соседи.",
    }),
    en: {
      q: "What was the community like in those years? Who lived on the street, and who were the neighbours?",
      helper: "Only what is remembered, and only if it feels all right to tell. You can skip this.",
      placeholder:
        "Jewish families lived on the street; across the road the neighbours were Russian.",
    },
  },
  {
    key: "q7_disasters_and_disease",
    order: 8,
    source_order: 7,
    screen: ["3.3", "7.3", "5.3"],
    required: false,
    skip_allowed: true,
    sensitive: true,
    default_include_in_film: false,
    whatsapp_grandma: false,
    input_type: ["skip", "free_text", "voice_memo"],
    surfaces: ["report", "film_if_approved", "book_if_approved"],
    topic: "disasters_and_disease",
    source_en: "Disasters and disease: fires, earthquakes, cholera, typhus, famine, Spanish flu.",
    he: {
      q: "האם זוכרים שרפה, רעש, מחלה או רעב שנגעו בעיר או במשפחה?",
      helper: "רק אם נוח. אם לא — מדלגים, ולא נמציא דבר במקומכם.",
      placeholder: "אפשר להשאיר ריק.",
    },
    ru: ru({
      q: "Помнят ли пожар, землетрясение, болезнь или голод, которые коснулись города или семьи?",
      helper: "Только если удобно. Если нет — пропускают, и мы ничего не выдумаем вместо вас.",
      placeholder: "Можно оставить пустым.",
    }),
    en: {
      q: "Do you remember a fire, an earthquake, an illness or a famine that touched the town or the family?",
      helper:
        "Only if it feels all right. If not, skip — we will not invent anything in your place.",
      placeholder: "You can leave this blank.",
    },
  },
  {
    key: "q4_wars_and_violence",
    order: 9,
    source_order: 4,
    screen: ["3.3", "7.3", "5.3"],
    required: false,
    skip_allowed: true,
    sensitive: true,
    default_include_in_film: false,
    whatsapp_grandma: false,
    input_type: ["skip", "free_text", "voice_memo", "exclude_from_film"],
    surfaces: ["report", "film_if_approved", "book_if_approved"],
    topic: "wars_and_violence",
    source_en:
      "Wars and violence within the person's lifetime: front lines, occupations, sieges, massacres, deportations.",
    he: {
      q: "האם בחייו של האדם הזה הגיעו למקום מלחמה, גירוש או אלימות?",
      helper: "אין חובה לענות. אם מעדיפים לא לגעת בזה, מדלגים בלי הסבר, והסיפור נשאר שלכם.",
      placeholder: "אפשר לדלג.",
    },
    ru: ru({
      q: "Случались ли на этом месте, при жизни этого человека, война, изгнание или насилие?",
      helper:
        "Отвечать не обязательно. Если лучше к этому не прикасаться — просто пропустите, без объяснений, и история останется вашей.",
      placeholder: "Можно пропустить.",
    }),
    en: {
      q: "In this person's lifetime, did war, expulsion or violence reach this place?",
      helper:
        "You do not have to answer. If you would rather not touch this, skip it without explanation — the story stays yours.",
      placeholder: "You can skip this.",
    },
  },
  {
    key: "q6_other_side_of_mirror",
    order: 10,
    source_order: 6,
    screen: ["3.3", "7.3"],
    required: false,
    skip_allowed: true,
    sensitive: true,
    default_include_in_film: false,
    whatsapp_grandma: false,
    input_type: ["read_finding", "free_text", "skip"],
    surfaces: ["report", "film_if_approved", "book_if_approved"],
    topic: "other_side_of_mirror",
    source_en:
      "The other side of the mirror. If the family left place A for place B under an exchange or expulsion, who left B, and who arrived in A after them? (Greek refugees from Anatolia settled in the Macedonian towns Muslims had left; Bulgarians, Armenians, Greeks left places Muslim refugees then settled.) This is often the most moving part of the story and is well documented.",
    he: {
      q: "כשהמשפחה יצאה, האם יודעים מי הגיע אחריהם, או מי יצא מן המקום שאליו באו?",
      helper: "לפעמים גם לצד השני הייתה דרך. אפשר לקרוא מה שמצאנו, אפשר להוסיף זיכרון, ואפשר לדלג.",
      placeholder: "אפשר לדלג.",
    },
    ru: ru({
      q: "Когда семья уехала, известно ли, кто пришёл после них, или кто ушёл из того места, куда они прибыли?",
      helper:
        "Иногда и у другой стороны был свой путь. Можно прочитать то, что мы нашли, можно добавить воспоминание, можно пропустить.",
      placeholder: "Можно пропустить.",
    }),
    en: {
      q: "When the family left, do you know who arrived after them, or who left the place they came to?",
      helper:
        "Sometimes the other side had a journey too. You can read what we found, add a memory, or skip this.",
      placeholder: "You can skip this.",
    },
  },
] as const satisfies readonly ResearchQuestion[];

export const ORAL_HISTORY_TRUNK = {
  key: ORAL_HISTORY_KEY,
  not_one_of_the_ten: true,
  source: "SKILL.md Phase 0: stories about origins, a ship, a trunk, why they moved.",
  screen: ["5.1", "5.3"],
  whatsapp_grandma: true,
  he: {
    q: "מה לקחתם איתכם במזוודה?",
    helper: "חפץ, מכתב, תצלום, או רק זיכרון של הדרך.",
    placeholder: "למשל מזוודה אחת ותצלום משפחתי.",
  },
  ru: ru({
    q: "Что вы взяли с собой в чемодане?",
    helper: "Вещь, письмо, снимок, или только память о дороге.",
    placeholder: "Например один чемодан и семейная фотография.",
  }),
  en: {
    q: "What did you take with you in the suitcase?",
    helper: "An object, a letter, a photograph, or just a memory of the journey.",
    placeholder: "For example one suitcase and a family photograph.",
  },
} as const;

export type AnyPrompt = ResearchQuestion | typeof ORAL_HISTORY_TRUNK;

const BY_KEY = new Map<AnswerQuestionKey, AnyPrompt>([
  ...RESEARCH_QUESTIONS.map((question) => [question.key, question] as const),
  [ORAL_HISTORY_TRUNK.key, ORAL_HISTORY_TRUNK],
]);

export function isQuestionKey(value: string): value is QuestionKey {
  return (QUESTION_KEYS as readonly string[]).includes(value);
}

export function isAnswerQuestionKey(value: string): value is AnswerQuestionKey {
  return isQuestionKey(value) || value === ORAL_HISTORY_KEY;
}

export function questionByKey(key: QuestionKey): ResearchQuestion {
  const found = RESEARCH_QUESTIONS.find((question) => question.key === key);
  if (!found) throw new Error(`unknown question ${key}`);
  return found;
}

export function promptByKey(key: AnswerQuestionKey): AnyPrompt {
  const found = BY_KEY.get(key);
  if (!found) throw new Error(`unknown prompt ${key}`);
  return found;
}

export function questionsInAskOrder(): ResearchQuestion[] {
  return [...RESEARCH_QUESTIONS].sort((a, b) => a.order - b.order);
}

/** Screens named on the question. 2.25 is listed but not built in this change. */
export function questionsForScreen(screen: string): ResearchQuestion[] {
  return questionsInAskOrder().filter((question) =>
    (question.screen as readonly string[]).includes(screen),
  );
}

export function copyFor(
  prompt: { he: QuestionCopy; en: QuestionCopy; ru: QuestionCopy },
  lang: QuestionLang,
): QuestionCopy {
  if (lang === "en") return prompt.en;
  if (lang === "ru") return prompt.ru;
  return prompt.he;
}

export function chipsFor(question: ResearchQuestion, lang: QuestionLang): readonly string[] {
  if (!question.chips) return [];
  if (lang === "en") return question.chips.en;
  if (lang === "ru") return question.chips.ru;
  return question.chips.he;
}

export function isSensitive(question: ResearchQuestion): boolean {
  return question.sensitive === true;
}

/** Five gentle prompts for the call card. The suitcase stays oral history. */
export function grandmaPrompts(): AnyPrompt[] {
  return RESEARCH_META.grandma_prompt_default_keys.map((key) => promptByKey(key));
}

/**
 * Questions the findings screen (3.3) asks, in the product order.
 * q10 is included here because screen 2.25 is deferred: the family can type
 * the register, without uploading a tree.
 * q1 stays on 2.3 / 3.1 as the place label, not as a second form.
 */
export function findingsQuestions(): ResearchQuestion[] {
  return questionsForScreen("3.3");
}
