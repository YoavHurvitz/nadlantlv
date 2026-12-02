import assert from "node:assert/strict";
import test from "node:test";
import { asrDrift, flagDrift } from "../src/asr.ts";
import {
  ELEVENLABS_MODEL,
  FAL_TTS_MODEL,
  createNarrationProvider,
  elevenSpeechRequest,
  falSpeechRequest,
  wordsFromCharacterAlignment,
} from "../src/narration.ts";

test("the default narrator is a Hebrew and English stub and does not call the network", async () => {
  const provider = createNarrationProvider({});
  assert.equal(provider.id, "stub");
  assert.deepEqual(provider.languages, ["he", "en", "ru"]);
  const hebrew = await provider.synthesize({ text: "מרים נולדה באודסה בשנת 1924.", lang: "he" });
  assert.equal(hebrew.stub, true);
  assert.equal(hebrew.audioUrl, null);
  assert.ok(hebrew.words.length >= 3);
  assert.ok(hebrew.durationSec > 1);
  const english = await provider.synthesize({
    text: "Miriam was born in Odessa in 1924.",
    lang: "en",
  });
  assert.equal(english.lang, "en");
  const russian = await provider.synthesize({ text: "Мириам родилась в Одессе.", lang: "ru" });
  assert.equal(russian.lang, "ru");
  assert.equal(russian.stub, true);
});

test("fal and ElevenLabs requests target Hebrew-capable models and stay idle without keys", () => {
  const fal = falSpeechRequest({ text: "שלום", lang: "he" }, { FAL_KEY: "fal-test" });
  assert.equal(fal.url, `https://fal.run/${FAL_TTS_MODEL}`);
  assert.equal(fal.body.language_code, "he");
  assert.equal(fal.body.timestamps, true);
  assert.equal(fal.url.includes("multilingual-v2"), false);

  const eleven = elevenSpeechRequest(
    { text: "Hello", lang: "en" },
    { ELEVENLABS_API_KEY: "xi-test" },
  );
  assert.equal(eleven.body.model_id, ELEVENLABS_MODEL);
  assert.equal(eleven.body.model_id, "eleven_v3");
  assert.match(eleven.url, /\/with-timestamps$/);
  assert.equal(String(eleven.body.model_id).includes("multilingual_v2"), false);

  assert.throws(() => falSpeechRequest({ text: "שלום", lang: "he" }, {}), /FAL_KEY/);
  assert.equal(createNarrationProvider({ NARRATION_PROVIDER: "fal" }).id, "stub");
  assert.equal(createNarrationProvider({ NARRATION_PROVIDER: "elevenlabs" }).id, "stub");
});

test("character alignment becomes word timestamps", () => {
  const words = wordsFromCharacterAlignment({
    characters: ["ש", "ל", "ו", "ם", " ", "ע", "ו", "ל", "ם"],
    character_start_times_seconds: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8],
    character_end_times_seconds: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9],
  });
  assert.deepEqual(
    words.map((word) => word.word),
    ["שלום", "עולם"],
  );
  assert.equal(words[0]?.startSec, 0);
  assert.equal(words[1]?.endSec, 0.9);
});

test("asr drift flags a swallowed Hebrew line and accepts a close one", () => {
  const script = "מרים נולדה באודסה בשנת 1924";
  assert.ok(asrDrift(script, script, "he") > 0.95);
  assert.ok(asrDrift(script, "נולדה באודסה", "he") < 0.86);
  const flagged = flagDrift(
    [{ id: "s1", text: "ten families left the port", heard: "families left" }],
    "en",
  );
  assert.equal(flagged.length, 1);
  assert.equal(
    flagDrift(
      [{ id: "s1", text: "ten families left the port", heard: "10 families left the port" }],
      "en",
    ).length,
    0,
  );
});
