# Credits

The research and map-story film in this repository adapt [family-migration-story](https://github.com/f/family-migration-story) by Fatih Kadir Akın, copyright 2026, MIT License. The license text is in `packages/research/THIRD_PARTY_LICENSE`.

What was kept, in TypeScript: GEDCOM 5.5 / 5.5.1 / 7 import, the `familytree.json` shape and its checks, place-and-year research targets, Wikidata / OpenAlex / Crossref / Internet Archive / Wikimedia Commons clients, the rule that a name is not sent out without consent, map geometry (Mercator, curved routes, representative dotted paths), the scene shape of the Remotion film (one timeline, chapter timing, Commons credits), and `MapStory` (animated map, route draw, photo cards, fact chips, chapter cards, credits, labels in an HTML layer). `buildStoryPackage` emits `story.json`, `routes.json`, `places.json`, `meta.json`, and `timeline.json`.

`build_story` calls those clients for each place and year and writes a dossier: claims graded documented, probable, tradition, or speculative; Commons images with author, license, and file page; a world-events spine; and open questions. `packages/research/references/research-playbook.md` and `story-guide.md` adapt the upstream playbook and story guide for diaspora-to-Israel journeys (the USSR, Morocco, Iraq, Poland, Romania, Yemen, Ethiopia, and the other origins in `archives-by-region.md`).

What was not brought over: the Turkish e-Devlet (Alt-Üst Soy) PDF importer, yazgi-tts, and the Europeana public demo key.

This product tells diaspora-to-Israel journeys, in Hebrew first and English beside it. Russian is reserved on the narration interface. Period images stay credited. The basemap is Natural Earth (public domain). Family photographs and the restored, colorized, or animated clips from the photo pipeline are a separate layer, credited to the family.

Remotion needs a company license once an organization passes the size threshold published at <https://www.remotion.dev/license>. Writing the finished film to a file is still a TODO.

FamilySearch hits, when a real client exists, are for the signed-in user to look at. They are not written to `people` or `journey_stops`. Only a person, a place, and a year that the user types are stored.
