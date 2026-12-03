import assert from "node:assert/strict";
import test from "node:test";
import {
  ORAL_HISTORY_KEY,
  QUESTION_KEYS,
  RESEARCH_META,
  RESEARCH_QUESTIONS,
  grandmaPrompts,
  isQuestionKey,
  questionsInAskOrder,
} from "../src/questions.ts";
import { whatsAppInvite } from "../src/whatsapp.ts";

test("there are exactly ten questions, in the gentle product order", () => {
  assert.equal(RESEARCH_QUESTIONS.length, 10);
  assert.deepEqual(
    questionsInAskOrder().map((question) => question.key),
    [...QUESTION_KEYS],
  );
  assert.deepEqual(RESEARCH_META.ask_order, QUESTION_KEYS);
  const sensitive = questionsInAskOrder()
    .filter((question) => question.sensitive)
    .map((question) => question.key);
  assert.deepEqual(sensitive, [
    "q7_disasters_and_disease",
    "q4_wars_and_violence",
    "q6_other_side_of_mirror",
  ]);
  for (const question of RESEARCH_QUESTIONS) {
    assert.equal(question.ru.needs_native_review, true);
    assert.equal(question.skip_allowed, true);
    assert.ok(question.he.q && question.en.q && question.ru.q);
    assert.ok(question.he.helper && question.en.helper);
  }
  assert.equal(isQuestionKey(ORAL_HISTORY_KEY), false);
});

test("the suitcase is oral history and is the fifth grandma prompt", () => {
  const prompts = grandmaPrompts();
  assert.deepEqual(
    prompts.map((prompt) => prompt.key),
    [
      "q9_what_is_still_there",
      "q1_name_and_state",
      "q3_what_people_did",
      "q5_migrations",
      ORAL_HISTORY_KEY,
    ],
  );
  assert.equal(
    RESEARCH_QUESTIONS.some((question) => (question.key as string) === ORAL_HISTORY_KEY),
    false,
  );
});

test("the WhatsApp helper only builds a link the buyer opens", () => {
  const invite = whatsAppInvite({
    lang: "he",
    phone: "+972 50-123-4567",
    tellUrl: "https://example.com/he/journey/tell?family=abc",
    place: "חרקוב",
  });
  assert.match(invite.url, /^https:\/\/wa\.me\/972501234567\?text=/);
  const text = decodeURIComponent(invite.url.split("text=")[1] ?? "");
  assert.match(text, /מה נשאר מהמקום/);
  assert.match(text, /מה לקחתם איתכם במזוודה/);
  assert.equal(/מלחמה|גירוש/.test(text), false);
  const open = whatsAppInvite({ lang: "ru" });
  assert.match(open.url, /^https:\/\/wa\.me\/\?text=/);
  assert.equal(open.ruNeedsNativeReview, true);
  const blocked = whatsAppInvite({ lang: "en", tellUrl: "javascript:alert(1)" });
  assert.equal(blocked.text.includes("javascript:"), false);
});
