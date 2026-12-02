import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  europeanaSearchUrl,
  parseEuropeana,
  parseInternetArchive,
  diasporaArchiveLinks,
} from "../src/archives.ts";
import { parseCommonsPages } from "../src/commons.ts";
import { FamilySearchStub, fieldsUserChoseToEnter } from "../src/familysearch.ts";
import { formQuery, parseOpenAlex } from "../src/papers.ts";
import { parsePlaceEntity } from "../src/places.ts";
import { APP_USER_AGENT } from "../src/ua.ts";

const here = path.dirname(fileURLToPath(import.meta.url));

test("the app user-agent is not the personal non-commercial string", () => {
  assert.match(APP_USER_AGENT, /FamilyJourney\//);
  assert.equal(APP_USER_AGENT.toLowerCase().includes("personal, non-commercial"), false);
  assert.equal(APP_USER_AGENT.toLowerCase().includes("non-commercial"), false);
});

test("Europeana requires a real key and never the demo key", () => {
  assert.throws(() => europeanaSearchUrl("Jaffa 1920", 5, undefined), /EUROPEANA_API_KEY/);
  assert.throws(() => europeanaSearchUrl("Jaffa 1920", 5, "api2demo"), /demo key/);
  const url = europeanaSearchUrl("Jaffa 1920", 5, "test-key");
  assert.equal(url.includes("wskey=test-key"), true);
  assert.equal(url.includes("api2demo"), false);
});

test("archive link list names the diaspora-to-Israel collections", () => {
  const names = diasporaArchiveLinks("Haifa 1948").map((link) => link.name);
  for (const required of [
    "JewishGen",
    "Yad Vashem — Pages of Testimony and documents",
    "Israel State Archives",
    "Central Zionist Archives",
    "JDC Archives",
    "Arolsen Archives",
    "Ellis Island / Statue of Liberty passenger search",
    "Wikimedia Commons",
    "Natural Earth (public-domain basemap)",
  ]) {
    assert.ok(names.includes(required), required);
  }
  assert.equal(diasporaArchiveLinks("Haifa")[0]?.nameSearch, true);
});

test("parsers read OpenAlex, Internet Archive, Europeana, Commons, and Wikidata shapes", () => {
  const papers = parseOpenAlex({
    results: [
      {
        title: "Port Jews of Odessa",
        publication_year: 2011,
        authorships: [{ author: { display_name: "A. Writer" } }],
        doi: "https://doi.org/10.1/odessa",
      },
    ],
  });
  assert.equal(papers[0]?.title, "Port Jews of Odessa");
  assert.equal(papers[0]?.via, "openalex");

  const books = parseInternetArchive({
    response: {
      docs: [{ identifier: "odessa1900", title: "Odessa", date: "1903-01-01", mediatype: "texts" }],
    },
  });
  assert.equal(books[0]?.url, "https://archive.org/details/odessa1900");

  const photos = parseEuropeana({
    items: [
      {
        year: ["1910"],
        title: ["Jaffa port"],
        type: "IMAGE",
        guid: "https://example.test/item?session=1",
        language: ["he"],
      },
    ],
  });
  assert.equal(photos[0]?.url, "https://example.test/item");

  const commons = parseCommonsPages({
    query: {
      pages: {
        "1": {
          title: "File:Jaffa.jpg",
          imageinfo: [
            {
              descriptionurl: "https://commons.wikimedia.org/wiki/File:Jaffa.jpg",
              width: 100,
              height: 80,
              extmetadata: {
                Artist: { value: "Unknown author Unknown author" },
                LicenseShortName: { value: "CC BY-SA 4.0" },
              },
            },
          ],
        },
      },
    },
  });
  assert.equal(commons[0]?.author, "Unknown author");
  assert.equal(commons[0]?.license, "CC BY-SA 4.0");

  const place = parsePlaceEntity("Q39659", {
    labels: { he: { value: "אודסה" }, en: { value: "Odessa" } },
    claims: {
      P625: [{ mainsnak: { datavalue: { value: { longitude: 30.7233, latitude: 46.4825 } } } }],
    },
  });
  assert.equal(place.label, "אודסה");
  assert.deepEqual(place.coords, [30.7233, 46.4825]);
});

test("OpenAlex select keeps commas unencoded", () => {
  const query = formQuery({ select: "id,title", filter: "from_publication_date:1990-01-01" });
  assert.equal(query.includes("select=id,title"), true);
  assert.equal(query.includes("%2C"), false);
  assert.equal(query.includes("from_publication_date:1990-01-01"), true);
});

test("FamilySearch stub does not persist, and only typed fields are kept", async () => {
  const client = new FamilySearchStub(undefined);
  const result = await client.search({ surname: "Cohen", place: "Odessa" }, { nameSearch: true });
  assert.equal(result.persist, false);
  assert.equal(result.hits.length, 0);
  assert.match(result.message, /not stored|Nothing was fetched/);
  const entered = fieldsUserChoseToEnter(
    {
      displayOnly: true,
      source: "familysearch",
      label: "Miriam Cohen",
      place: "Odessa",
      url: "https://www.familysearch.org/tree/person/private",
    },
    { given: "Miriam", place: "Odessa" },
  );
  assert.deepEqual(entered, { given: "Miriam", place: "Odessa" });
  assert.equal(JSON.stringify(entered).includes("familysearch"), false);
});

test("source does not ship the Europeana demo key or the Turkish e-Devlet importer", () => {
  const root = path.resolve(here, "..");
  const files = walk(root).filter((file) => !file.endsWith("THIRD_PARTY_LICENSE"));
  const blob = files.map((file) => readFileSync(file, "utf8")).join("\n");
  assert.equal(blob.includes("api2demo"), true, "the rejection of the demo key should be explicit");
  assert.equal(/wskey["'=:\s]+api2demo/.test(blob), false);
  assert.equal(blob.includes("import_edevlet"), false);
  assert.equal(blob.includes("e-Devlet"), true);
  assert.equal(blob.includes("personal, non-commercial"), false);
});

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "test") continue;
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}
