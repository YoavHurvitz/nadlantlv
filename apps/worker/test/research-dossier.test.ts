/**
 * build_story research step. HTTP is mocked; no archive is contacted.
 * Adapted from family-migration-story evals/gedcom-research-report (MIT).
 * https://github.com/f/family-migration-story
 */
import assert from "node:assert/strict";
import test from "node:test";
import type { FetchLike, FamilyTree } from "@fj/research";
import { buildStory } from "../src/build-story.ts";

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
  oral_history: [
    { about: ["p2"], text: "NAME_LEAK_RUTH sailed from Odessa.", from: "a granddaughter" },
  ],
};

const wikidataEntity = {
  entities: {
    Q1874: {
      labels: { he: { value: "אודסה" }, en: { value: "Odessa" } },
      descriptions: { en: { value: "city in Ukraine" } },
      claims: {
        P625: [
          {
            mainsnak: {
              datavalue: { value: { longitude: 30.7326, latitude: 46.4825 } },
            },
          },
        ],
      },
    },
  },
};

function scriptedFetch(urls: string[]): FetchLike {
  return async (url) => {
    urls.push(url);
    const decoded = decodeURIComponent(url);
    const empty = decoded.includes("Nowhere");
    const body = payloadFor(url, empty);
    return { ok: true, status: 200, json: async () => body };
  };
}

function payloadFor(url: string, empty: boolean): unknown {
  if (url.includes("wbsearchentities")) {
    return empty ? { search: [] } : { search: [{ id: "Q1874" }] };
  }
  if (url.includes("wbgetentities")) return wikidataEntity;
  if (url.includes("api.openalex.org")) {
    return empty
      ? { results: [] }
      : {
          results: [
            {
              title: "Port Jews of Odessa",
              publication_year: 2011,
              doi: "https://doi.org/10.1/odessa",
              authorships: [{ author: { display_name: "A. Writer" } }],
              primary_location: { source: { display_name: "Jewish History" } },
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
            docs: [
              {
                identifier: "odessa-census-1897",
                title: "Odessa census 1897",
                date: "1897",
                mediatype: "texts",
              },
            ],
          },
        };
  }
  if (url.includes("api.europeana.eu")) {
    return empty
      ? { items: [] }
      : {
          items: [
            {
              year: ["1900"],
              title: ["Odessa port postcard"],
              type: "IMAGE",
              guid: "https://example.test/odessa-card",
            },
          ],
        };
  }
  if (url.includes("commons.wikimedia.org")) {
    if (empty) return { query: { pages: {} } };
    return {
      query: {
        pages: {
          "1": {
            title: "File:Odessa_port.jpg",
            index: 1,
            imageinfo: [
              {
                descriptionurl: "https://commons.wikimedia.org/wiki/File:Odessa_port.jpg",
                url: "https://upload.wikimedia.org/odessa.jpg",
                width: 800,
                height: 600,
                extmetadata: {
                  Artist: { value: "A. Photographer" },
                  LicenseShortName: { value: "Public domain" },
                },
              },
            ],
          },
          "2": {
            title: "File:Odessa_nc.jpg",
            index: 2,
            imageinfo: [
              {
                descriptionurl: "https://commons.wikimedia.org/wiki/File:Odessa_nc.jpg",
                extmetadata: {
                  Artist: { value: "Someone" },
                  LicenseShortName: { value: "CC BY-NC 4.0" },
                },
              },
            ],
          },
        },
      },
    };
  }
  return {};
}

function assertNoNames(urls: string[]): void {
  const decoded = urls.map((url) => decodeURIComponent(url)).join("\n");
  assert.equal(/ruth|levi|amos|NAME_LEAK/i.test(decoded), false, decoded);
  assert.equal(decoded.includes("לוי"), false);
}

test("build_story researches each place and year and writes a dossier", async () => {
  const urls: string[] = [];
  const result = await buildStory({
    familyId: "fam_levi",
    tree,
    consentNameSearch: false,
    lang: "he",
    env: {},
    fetch: scriptedFetch(urls),
  });

  assertNoNames(urls);
  assert.equal(
    urls.some((url) => url.includes("api.europeana.eu")),
    false,
  );
  assert.equal(
    urls.some((url) => url.includes("api.openalex.org")),
    true,
  );
  assert.equal(
    urls.some((url) => url.includes("archive.org")),
    true,
  );
  assert.equal(
    urls.some((url) => url.includes("commons.wikimedia.org")),
    true,
  );
  assert.equal(
    urls.some((url) => url.includes("wikidata.org")),
    true,
  );
  for (const query of result.dossier.queries) {
    assert.match(query, /Odessa|Nowhereville/);
    assert.equal(/ruth|levi|amos/i.test(query), false);
  }

  const grades = new Set(result.dossier.claims.map((claim) => claim.confidence));
  for (const grade of ["documented", "probable", "tradition", "speculative"] as const) {
    assert.equal(grades.has(grade), true, grade);
  }

  const paper = result.dossier.claims.find((claim) => claim.topic === "scholarship");
  assert.equal(paper?.confidence, "documented");
  assert.match(paper?.sources[0] ?? "", /doi\.org/);
  assert.equal(paper?.place, "Odessa");

  const census = result.dossier.claims.find((claim) => claim.topic === "archive");
  assert.equal(census?.confidence, "documented");
  assert.match(census?.text.en ?? "", /census or yearbook/);

  const gap = result.dossier.claims.find(
    (claim) => claim.place === "Nowhereville" && claim.topic === "gap",
  );
  assert.equal(gap?.confidence, "speculative");
  assert.deepEqual(gap?.sources, []);

  const oral = result.dossier.claims.find((claim) => claim.topic === "oral");
  assert.equal(oral?.confidence, "tradition");
  assert.match(oral?.text.en ?? "", /NAME_LEAK_RUTH/);
  assert.deepEqual(oral?.people, ["p2"]);

  assert.equal(result.dossier.images.length, 1);
  const image = result.dossier.images[0]!;
  assert.equal(image.author, "A. Photographer");
  assert.equal(image.license, "Public domain");
  assert.match(image.page, /commons\.wikimedia\.org/);
  assert.equal(image.place, "Odessa");

  const odessa = result.dossier.places.find((place) => place.place === "Odessa");
  assert.equal(odessa?.qid, "Q1874");
  assert.deepEqual(odessa?.coords, [30.7326, 46.4825]);
  assert.deepEqual(odessa?.personIds, ["p2"]);

  const dates = result.dossier.world.map((event) => event.date);
  assert.ok(dates.includes("1881-03-13"));
  assert.ok(dates.includes("1903-04-19"));
  assert.equal(dates.includes("1941-06-01"), false);
  assert.equal(
    dates.some((date) => date.startsWith("1991")),
    false,
  );
  for (const event of result.dossier.world) {
    assert.ok(event.sources.length > 0);
    assert.ok(event.text.he.length > 0);
    assert.ok(event.text.en.length > 0);
  }

  assert.ok(result.dossier.openQuestions.some((line) => /other side of the mirror/i.test(line)));

  const odessaScenes = result.storyboard.scenes.filter((scene) => scene.place === "Odessa");
  const odessaSaid = odessaScenes
    .map((scene) => scene.say.map((line) => line.en).join(" "))
    .join(" ");
  assert.match(odessaSaid, /Port Jews of Odessa/);
  assert.ok(odessaScenes.some((scene) => scene.periodImage?.license === "Public domain"));

  const gapScene = result.storyboard.scenes.find((scene) => scene.place === "Nowhereville");
  assert.equal(gapScene?.confidence, "probable");
  assert.equal(
    /no source was found/i.test(gapScene?.say.map((line) => line.en).join(" ") ?? ""),
    false,
  );
});

test("Europeana is called only with a real application key", async () => {
  const urls: string[] = [];
  const withKey = await buildStory({
    familyId: "fam_levi",
    tree,
    consentNameSearch: true,
    lang: "en",
    env: { EUROPEANA_API_KEY: "test-key" },
    fetch: scriptedFetch(urls),
  });
  assertNoNames(urls);
  const europeana = urls.filter((url) => url.includes("api.europeana.eu"));
  assert.ok(europeana.length > 0);
  assert.ok(europeana.every((url) => url.includes("wskey=test-key")));
  assert.equal(
    europeana.some((url) => url.includes("api2demo")),
    false,
  );
  const heritage = withKey.dossier.claims.find((claim) => claim.topic === "heritage");
  assert.equal(heritage?.confidence, "probable");
  assert.match(heritage?.text.he ?? "", /אירופיאנה/);

  const refused: string[] = [];
  const blocked = await buildStory({
    familyId: "fam_levi",
    tree,
    consentNameSearch: false,
    lang: "he",
    env: { EUROPEANA_API_KEY: "api2demo" },
    fetch: scriptedFetch(refused),
  });
  assert.equal(
    refused.some((url) => url.includes("api.europeana.eu")),
    false,
  );
  assert.ok(blocked.dossier.warnings.some((warning) => /demo key/.test(warning)));
  assert.equal(
    blocked.dossier.claims.some((claim) => claim.topic === "heritage"),
    false,
  );
});
