<!-- Adapted from family-migration-story references/research-playbook.md (MIT, Fatih Kadir Akın).
     https://github.com/f/family-migration-story
     Copyright 2026 Fatih Kadir Akın. Rewritten here for diaspora-to-Israel journeys. -->

# Deep research playbook: a diaspora place in its years

Contents: 1. Ground rules · 2. The loop for one place · 3. The ten questions · 4. Search order and tools · 5. Writing queries · 6. Judging sources · 7. Reading the record · 8. The world-events spine · 9. The other side of the mirror · 10. Done when

The goal is not a Wikipedia summary of each town. It is: _what was this place like in the years this family was there, why did they live there, and what pushed or pulled them toward Israel?_ Every sentence that reaches the story must trace back to a source, and the confidence must survive the trip.

`build_story` runs this loop in code. It calls `lookupPlace`, `searchPapers`, `searchInternetArchive`, `searchEuropeana` (only when `EUROPEANA_API_KEY` is set), and `searchCommons`, using `researchTargets` and `queriesForTarget`. The dossier on the job result is that pass: places, claims, world events, credited images, and open questions. A person still has to read the PDFs the machines only title. This file is how to read them, and how the worker grades what it can see.

Archive addresses and the consent rule for name indexes are in [archives-by-region.md](archives-by-region.md).

## 1. Ground rules

- **Search places and periods, never people.** External searches contain place names, years, and topics only. A family member's name stays in local files. `assertPlaceYearQuery` refuses a known name when `consentNameSearch` is off. The worker never adds a name, even when consent is on. Name indexes (JewishGen, Yad Vashem Pages of Testimony, JDC, Arolsen, passenger lists, FamilySearch) wait for a separate, explicit search.
- **One claim, one source, one confidence.** Each finding is a `DossierClaim` with `documented`, `probable`, `tradition`, or `speculative`. If nothing was cited, the claim is `speculative` and the story does not treat it as the family's record.
- **Primary beats secondary beats tertiary.** A census table, a yearbook, a treaty, or a peer-reviewed paper beats Wikipedia beats a municipal website. Wikipedia is for orientation and for its footnotes.
- **Read the language of the place.** Odessa in Russian and Yiddish, Warsaw in Polish and Yiddish, Casablanca in French and Arabic, Baghdad in Arabic and Judeo-Arabic, Sana'a in Arabic, Gondar in Amharic, Iași in Romanian. Quote briefly.
- **Keep the dead ends.** An unanswered question goes to `openQuestions`, with the archive that probably holds it.

## 2. The loop for one place

`researchTargets` lists each place string, the year window (thirty years before the first recorded year, twenty after the last), and the role (birth, registry, residence, emigration). Then, for each target, in the order the family lived them:

1. **Resolve it.** `lookupPlace` returns a Wikidata item: coordinates, names, and Wikipedia links. Prefer Hebrew, then the local language, then English. Pick the candidate that fits (a port on the Black Sea, not a namesake). Old names matter: Lemberg / Lwów / Lviv, Salonika / Selanik / סלוניקי, Jaffa / יפו, Kishinev / Chișinău.
2. **Fix the period.** Use the target window. That is when the family was already there, or had just arrived.
3. **Answer the ten questions** below, in the search order in §4.
4. **Write claims as you go.** The worker writes one claim per resolved place, per scholarly hit, and per archive hit. A reader replaces a title-only claim with a page citation when the PDF has been read.
5. **Collect images.** `searchCommons` with place and year. Keep public domain, CC0, CC BY, and CC BY-SA, and only when author, license, and file page are all present.
6. **Note open questions,** including the other side of the mirror (§9) whenever the record says someone emigrated or arrived.

## 3. The ten questions

For each place and period, answer most of these. They are what turns a list of birthplaces into a story.

1. **Name and state.** What was the place called then, in which languages, and which state was it in? A Russian gubernia, a Polish voivodeship, a Romanian județ, an Ottoman vilayet, the Moroccan mellah of a city, the Yemeni imamate, a governorate in Iraq, a region of Ethiopia. When did the name and the border change?
2. **Who lived there.** Size of the Jewish community in those years, and the other communities beside it. Languages: Yiddish, Ladino, Judeo-Arabic, Judeo-Berber, Amharic, Russian, Polish, Romanian, Arabic, French. Use a census, a yearbook, or a community survey, not a round number from memory.
3. **What people did.** The port, the workshop, the Alliance school, the market, the regiment, the collective farm, the transit camp. One concrete trade is enough for a scene.
4. **Violence in a lifetime.** Pogroms in the Pale, the Farhud, the Shoah in that town, the Iași death train, a camp, a civil war. Do not invent a transport or a camp for a person. A place history can be cited; a name on a list is a name search.
5. **Migrations.** Aliyah, legal and illegal immigration, a ship or a train that is documented as a route, an airlift (On Wings of Eagles, Ezra and Nehemiah, Moses, Solomon), an exit visa from the USSR. Who organised it, by land or sea or air, and which way. The family's own vehicle is unknown unless the record or the family says so, and the family saying so is tradition.
6. **The other side of the mirror.** See §9.
7. **Disaster and disease.** Fire, earthquake, cholera, typhus, famine, the Spanish flu, a siege.
8. **Laws and papers.** The White Paper of 17 May 1939, the Law of Return, a Soviet exit visa, Iraq's denaturalization law of 9 March 1950, Moroccan independence, a name changed at the port or in a ma'abara, a Hebrew date written as if it were a civil day.
9. **What is still there.** A synagogue, a cemetery, a street with the old name, a museum, a dish, a dialect, a building that is now something else.
10. **What the record implies.** A birthplace abroad and a later death in Haifa or Ramat Gan is a migration, not yet a ship. A year with no day was often filled in later. A surname taken in Israel may translate, Hebraicize, or drop the town. Say which of those the record actually shows.

## 4. Search order and tools

| step | what            | how                                                                                                                                                                                                     |
| ---- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Orientation     | Wikipedia in Hebrew and in the local language, then English. Links come back from `lookupPlace`. Follow the footnotes.                                                                                  |
| 2    | Scholarship     | `searchPapers` (OpenAlex and Crossref). No key required. An optional `OPENALEX_API_KEY` raises the shared budget. Several phrasings: the old name, the new name, the language of the scholarship.       |
| 3    | Digitised books | `searchInternetArchive`. Yearbooks, travel accounts, consular reports, Yizkor books. Europeana only with `EUROPEANA_API_KEY`. The public demo key is refused.                                           |
| 4    | Statistics      | One census figure anchors a scene. See [archives-by-region.md](archives-by-region.md) for JewishGen locality pages (the place page, not the name index), YIVO, and the Israel State Archives catalogue. |
| 5    | Press           | A newspaper of that week, for the event as it was reported. If a site blocks a script, stop. Do not work around the block.                                                                              |
| 6    | Images          | `searchCommons`, then Europeana if a key is set. Free licenses only, with author and license.                                                                                                           |
| 7    | Oral            | What the family typed. That is `tradition` until a document agrees.                                                                                                                                     |

The worker's claim text quotes the source title. It does not invent a population figure the API did not return. Upgrade the wording after a person has read the page.

## 5. Writing queries

A query has a **place form**, a **period**, and a **topic**. The worker sends the place, the year window, and a topic such as "Jewish community" or "emigration". Rotate the place form when searching by hand.

- **Place forms:** the name in the tree, the Hebrew name, the name in the language of the time (Odesa, Warszawa, Bagdad, Ṣanʿāʾ, Gonder), and the region (the Pale, the mellah, the Atlas, the Governorate of Baghdad).
- **Period markers:** a year, a decree ("White Paper 1939", "הספר הלבן"), an airlift, a pogrom, independence.
- **Topics, in the local language as well as English:** aliyah / עלייה, pogrom / פרעות, mellah / الملاح, exit visa, transit camp, ma'abara / מעברה, census / מפקד / перепись.

Examples, place and year only:

- `Odessa 1880-1920 Jewish community`
- `ורשה 1920 הגירה`
- `Baghdad 1941 Farhud`
- `Casablanca 1956 emigration`
- `Aden 1948 Jewish refugees`
- `Gondar 1984 Beta Israel`
- `Iași 1941`

Five to fifteen queries for a place the family lived in. Fewer for a port they only passed.

## 6. Judging sources

| grade | examples                                                                                                             | confidence it can carry                         |
| ----- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| A     | a census or yearbook table; a treaty or statute; a peer-reviewed paper or thesis that cites the archive and the page | `documented`                                    |
| B     | a scholarly book without the archival detail; a museum label; a reputable newspaper of the time                      | `documented` if two agree, otherwise `probable` |
| C     | Wikipedia; a municipal page; an association site                                                                     | `probable` at best; follow its sources          |
| D     | a blog, a forum, what the family remembers                                                                           | `tradition`                                     |

The worker applies a narrow version of this, because it has not read the page:

| what came back                                            | confidence    | claim it is allowed to make                                                 |
| --------------------------------------------------------- | ------------- | --------------------------------------------------------------------------- |
| OpenAlex or Crossref record with a DOI                    | `documented`  | a scholarly source exists for this place and period, titled as the API said |
| Internet Archive item whose title is a census or yearbook | `documented`  | that digitised item exists                                                  |
| other Internet Archive item, or a Europeana item          | `probable`    | that item exists                                                            |
| Wikidata label and coordinates                            | `probable`    | this string resolves to this place; not a census                            |
| oral history on the machine                               | `tradition`   | the family said this                                                        |
| nothing cited                                             | `speculative` | perhaps this is the place; the family record does not document the town     |

Check a number that will sit on screen against a second source. When sources disagree, keep both.

## 7. Reading the record

- **Born abroad, died in Israel.** That is a migration to explain, not a ship to name.
- **A day of 1 January, or a Hebrew date copied as civil.** Often only the year was known. Say so.
- **A surname that appears only after arrival.** It may translate the old name, Hebraicize it, or replace a town name. It is a lead, not a proof of the town.
- **An emigration event with no vehicle.** Draw a dotted route and call it representative. The exact road, ship, or flight is a separate claim.
- **Two spellings.** Clerks wrote what they heard. Test each reading against the period before choosing a Wikidata item.

## 8. The world-events spine

The story cross-cuts family moments with the country and the world. `worldEventsForTargets` keeps a dated event when the family's window covers its date, and, if the event belongs to an origin, when a place in the tree matches that origin (USSR and the Pale, Poland, Romania, Iraq, Yemen and Aden, Morocco, Tunisia, Ethiopia). Destination events — the White Paper, the partition vote, independence, the Six-Day War — stay whenever the years cover them, because this product is a journey toward Israel.

Each event has a date, a scope (`world`, `country`, `region`), bilingual text, and a source URL. Prefer an event that touched the family's places over a generic headline. The spine does not say an ancestor was in the crowd. Dates that appear on screen have to be real dates: 13 March 1881, 19 April 1903, 17 May 1939, 1 June 1941, 14 May 1948, 16 December 1948, 9 March 1950, 21 November 1984, 24 May 1991, and the others in `packages/research/src/world-spine.ts`.

Replace a Wikipedia URL with the statute, the newspaper, or the archive page once that page has been read. Wikipedia alone is grade C.

## 9. The other side of the mirror

When people leave, someone remains, and someone is already living where they arrive. Say both, or say that you could not.

- **The Pale, Poland, Romania.** After a family left, a Jewish community often remained until the Shoah, and a smaller one sometimes returned. Name the community that stayed only from a source. Do not invent a neighbour.
- **Iraq, Yemen, Morocco, Tunisia, Libya, Egypt.** Departure was often most of a community, not one household. Who remained, and what the quarter became, is part of the story. So is the camp or the apartment in Israel, and the people who were already there.
- **Ethiopia.** Families walked to Sudan or were airlifted from Addis Ababa. Villages did not empty on one day. The operation is documented; a particular family's path is not, unless they say so.
- **The USSR from the 1970s.** An exit visa was a family decision inside a quota. Refuseniks, those who stayed, and those who left later are the mirror. Do not collapse them into one wave.

The worker always leaves this as an open question on an emigration or arrival. It does not invent the answer from a paper title.

## 10. Done when

- every target place is resolved, or the dossier says it was not;
- every place has claims, and a migration has a why, a when, and a how — or an open question instead of a guess;
- the world spine is filtered to this family's years and origins;
- anything weaker than `documented` is phrased that way in the narration (`story-guide.md`);
- period images carry author, license, and page;
- no query contained a person's name.
