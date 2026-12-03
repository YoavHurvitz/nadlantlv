/**
 * Chunking and fal handoff. HTTP is mocked; no archive or fal host is contacted.
 * Adapted from family-migration-story evals (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 */
import assert from "node:assert/strict";
import test from "node:test";
import {
  failureDecision,
  recordPass,
  type FamilyTree,
  type FetchLike,
  type TargetPass,
} from "@fj/research";
import { applyFalWebhook, runEdgeJob } from "../src/edge-run.ts";
import { createMemoryEdgeStore, photoPatchOf, seedJob } from "../src/memory-edge-store.ts";

const tree: FamilyTree = {
  subject: "p1",
  people: [
    {
      id: "p1",
      given: "Ruth",
      surname: "Levi",
      sex: "F",
      birth: { date: "1910", place: "Nowhereville" },
      father: "p2",
    },
    {
      id: "p2",
      given: "Amos",
      surname: "Levi",
      sex: "M",
      birth: { date: "1880", place: "Odessa" },
      residences: [{ type: "emig", place: "Odessa", date: "1905" }],
    },
  ],
};

function scriptedFetch(urls: string[]): FetchLike {
  return async (url) => {
    urls.push(url);
    const decoded = decodeURIComponent(url);
    const empty = decoded.includes("Nowhere");
    return { ok: true, status: 200, json: async () => payloadFor(url, empty) };
  };
}

function payloadFor(url: string, empty: boolean): unknown {
  if (url.includes("wbsearchentities")) {
    return empty ? { search: [] } : { search: [{ id: "Q1874" }] };
  }
  if (url.includes("wbgetentities")) {
    return {
      entities: {
        Q1874: {
          labels: { he: { value: "אודסה" }, en: { value: "Odessa" } },
          descriptions: { en: { value: "city in Ukraine" } },
          claims: {
            P625: [
              {
                mainsnak: {
                  datavalue: { value: { longitude: 30.73, latitude: 46.48 } },
                },
              },
            ],
          },
        },
      },
    };
  }
  if (url.includes("api.openalex.org")) {
    return empty
      ? { results: [] }
      : {
          results: [
            {
              title: "Port Jews of Odessa",
              publication_year: 2011,
              doi: "https://doi.org/10.1/odessa",
            },
          ],
        };
  }
  if (url.includes("api.crossref.org")) return { message: { items: [] } };
  if (url.includes("archive.org")) {
    return empty
      ? { response: { docs: [] } }
      : {
          response: {
            docs: [{ identifier: "odessa-census-1897", title: "Odessa census 1897", date: "1897" }],
          },
        };
  }
  if (url.includes("commons.wikimedia.org")) return { query: { pages: {} } };
  return {};
}

test("a retry replaces the pass at that index and the third failure stops", () => {
  const pass = { place: "Odessa" } as TargetPass;
  const replaced = recordPass([pass, pass], 0, { ...pass, place: "Odessa-again" });
  assert.equal(replaced.length, 2);
  assert.equal(replaced[0]?.place, "Odessa-again");
  assert.equal(replaced[1]?.place, "Odessa");
  assert.equal(failureDecision(0, 3), "retry");
  assert.equal(failureDecision(2, 3), "fail");
});

test("build_story chains one place per invocation and does not query by name", async () => {
  const urls: string[] = [];
  const store = createMemoryEdgeStore();
  const job = seedJob(store, {
    photoId: null,
    familyId: "family-1",
    step: "build_story",
    payload: { tree, consentNameSearch: false, lang: "he" },
  });

  const first = await runEdgeJob(job.id, {
    store,
    fetch: scriptedFetch(urls),
    env: {},
  });
  assert.equal(first.status, "requeued");
  assert.equal(job.payload.researchIndex, 1);
  assert.equal(job.payload.researchPhase, "target");
  assert.equal(job.attempt, 0);
  assert.equal(job.status, "queued");

  const again = await runEdgeJob(job.id, { store, fetch: scriptedFetch(urls), env: {} });
  assert.equal(again.status, "requeued");
  assert.equal(job.payload.researchPhase, "assemble");
  assert.equal(job.payload.passes?.length, 2);

  const done = await runEdgeJob(job.id, { store, fetch: scriptedFetch(urls), env: {} });
  assert.equal(done.status, "succeeded");
  assert.equal(job.status, "succeeded");
  const result = (
    job.result as { result: { researchQueries: string[]; narrationProvider: string } }
  ).result;
  assert.equal(result.narrationProvider, "stub");
  assert.ok(result.researchQueries.some((query) => query.includes("Odessa")));
  const decoded = urls.map((url) => decodeURIComponent(url)).join("\n");
  assert.equal(/ruth|levi|amos/i.test(decoded), false, decoded);
  assert.equal(
    urls.some((url) => url.includes("fal.run") || url.includes("queue.fal.run")),
    false,
  );

  const second = await runEdgeJob(job.id, { store, fetch: scriptedFetch(urls), env: {} });
  assert.equal(second.status, "skipped");
});

test("a failed fal submit retries, then fails, and does not keep a request id", async () => {
  const store = createMemoryEdgeStore();
  const job = seedJob(store, {
    photoId: "photo-1",
    familyId: "family-1",
    step: "restore",
    payload: { imageUrl: "https://cdn.example/original.jpg", colorize: false },
    maxAttempts: 2,
  });
  let calls = 0;
  const fetch: FetchLike = async () => {
    calls += 1;
    return { ok: false, status: 503, text: async () => "down", json: async () => ({}) };
  };
  const env = {
    FAL_KEY: "test-key",
    SUPABASE_URL: "https://gvnbcrfwhqawwbmybjaq.supabase.co",
    FJ_DISPATCH_SECRET: "dispatch-test",
  };
  const first = await runEdgeJob(job.id, { store, fetch, env });
  assert.equal(first.status, "requeued");
  assert.equal(job.attempt, 1);
  assert.equal(job.payload.falRequestId, undefined);
  assert.equal(job.status, "queued");

  const second = await runEdgeJob(job.id, { store, fetch, env });
  assert.equal(second.status, "failed");
  assert.equal(job.status, "failed");
  assert.equal(calls, 2);
});

test("restore submits to the fal queue once and the webhook chains colorize, not animate", async () => {
  const urls: string[] = [];
  const store = createMemoryEdgeStore();
  const job = seedJob(store, {
    photoId: "photo-1",
    familyId: "family-1",
    step: "restore",
    payload: { imageUrl: "https://cdn.example/original.jpg", colorize: true },
  });
  const fetch: FetchLike = async (url, init) => {
    urls.push(url);
    assert.equal(init?.method, "POST");
    assert.equal(init?.headers?.Authorization, "Key test-key");
    const body = JSON.parse(init?.body ?? "{}") as {
      fix_colors?: boolean;
      remove_scratches?: boolean;
    };
    assert.equal(body.remove_scratches, true);
    assert.equal(body.fix_colors, false);
    assert.equal(urls.length, 1);
    return {
      ok: true,
      status: 200,
      json: async () => ({ request_id: "req-1" }),
    };
  };
  const waiting = await runEdgeJob(job.id, {
    store,
    fetch,
    env: {
      FAL_KEY: "test-key",
      SUPABASE_URL: "https://gvnbcrfwhqawwbmybjaq.supabase.co",
      FJ_DISPATCH_SECRET: "dispatch-test",
    },
  });
  assert.equal(waiting.status, "waiting");
  assert.equal(job.status, "running");
  assert.equal(job.payload.falRequestId, "req-1");
  assert.ok(urls[0]?.startsWith("https://queue.fal.run/fal-ai/image-apps-v2/photo-restoration"));
  assert.equal(
    urls.some((url) => url.startsWith("https://fal.run/")),
    false,
  );
  assert.equal(
    urls.some((url) => url.includes("/status")),
    false,
  );

  const duplicate = await runEdgeJob(job.id, { store, fetch, env: {} });
  assert.equal(duplicate.status, "skipped");
  assert.equal(urls.length, 1);

  const done = await applyFalWebhook(
    {
      request_id: "req-1",
      status: "OK",
      payload: { image: { url: "https://cdn.example/restored.jpg" } },
    },
    { store },
  );
  assert.equal(done.status, "succeeded");
  assert.equal(photoPatchOf(job).restoredUrl, "https://cdn.example/restored.jpg");
  assert.equal(photoPatchOf(job).status, "processing");
  const colorize = store.jobs.find((item) => item.step === "colorize");
  assert.equal(colorize?.status, "queued");
  assert.equal(colorize?.payload.imageUrl, "https://cdn.example/restored.jpg");
  assert.equal(
    store.jobs.some((item) => item.step === "animate"),
    false,
  );

  const replay = await applyFalWebhook(
    {
      request_id: "req-1",
      status: "OK",
      payload: { image: { url: "https://cdn.example/other.jpg" } },
    },
    { store },
  );
  assert.equal(replay.status, "skipped");
  assert.equal(store.jobs.filter((item) => item.step === "colorize").length, 1);
  assert.equal(photoPatchOf(job).restoredUrl, "https://cdn.example/restored.jpg");
});
