<!-- Adapted from family-migration-story references/story-guide.md (MIT, Fatih Kadir Akın).
     https://github.com/f/family-migration-story
     Copyright 2026 Fatih Kadir Akın. Rewritten here for diaspora-to-Israel journeys, in Hebrew first. -->

# Writing the story

Contents: 1. What makes it work · 2. Structure · 3. Narration lines · 4. Saying how sure we are · 5. On-screen elements · 6. Images · 7. Length · 8. Hebrew narration · 9. Before anyone hears it

The film is a documentary about the viewer's own family, told on a moving map, in Hebrew first and English beside it. The dossier has the facts. The story decides the order, the voice, and what is still only probable.

`packages/film/src/story.ts` builds one timeline for every branch, in year order, and applies the wording in §4. Chapter cards, fact chips, and the photo card belong to that same scene shape.

## 1. What makes it work

- **One timeline, all branches interleaved.** Do not tell one lineage and then the other. Move through the years and cut: "1925. While the Cohens leave Odessa, the family in Casablanca is still in the mellah." The cross-cut ("באותה שנה", "meanwhile") is what makes it one family.
- **Life events, not only places.** A birth, a marriage, a death, a name taken at the port, leaving, arriving. "They married; the following year their first child was born" is the spine the history hangs on. If the marriage is inferred from the first child, say "by 1925 they were married."
- **The world in the room.** Use the dossier's world spine, with the real date: a pogrom, the White Paper, the Farhud, a declaration, an airlift. The event is context. It is not proof that this ancestor was there.
- **One concrete detail.** A ship's documented history, a census count, the name of a camp, the museum that stands there now. One detail beats three general sentences. If the detail is the family's alone, mark it as tradition.
- **Drama from the facts.** A border, a decree, a walk to Aden, a visa refused. No invented dialogue and no invented feeling stated as fact. The viewer can be invited to imagine; the film must not pretend to know.
- **Second person, in Hebrew.** "סבא־רבא שלך", "הכפר של סבתא". Given names and kinship. Surnames when the record is distinguishing two people.
- **Something on screen moves.** The map eases, a route draws, a still photograph is shown. Do not pulse or breathe a photograph. Do not spin a loader. Reduced motion is a cut, not a different story.

## 2. Structure

For a journey of a few generations, from a diaspora place to Israel:

1. **Opening.** The earliest person, the place, the state they lived in. A chapter card.
2. **Roots.** Each lineage's earliest place, interleaved by year. Who lived there, and what the work was.
3. **The break.** The war, the decree, the pogrom, the exit visa, or the airlift that moved them. The route on the map is dotted unless a source names the road, the ship, or the flight.
4. **Arrival.** The port or the airfield, the camp or the apartment, and the other side of the mirror: who remained behind, and who was already in the place they entered. If that is still an open question, say so in one line.
5. **Meeting.** The branches meet: a marriage, a move to the same city, the parents.
6. **Today.** The subject's birth, then every place lit and the ancestry shares.
7. **Credits.** Natural Earth for the basemap, modern borders named as modern, each Commons author and license, and the family's own photographs under the family's credit.

Chapter cards at the turns, not on every scene. Three to five is enough: "פרק א׳ · האימפריה · 1881–1917", "פרק ב׳ · היציאה", "פרק ג׳ · הארץ".

A title card sits on the night ground. Body scenes sit on the paper ground.

## 3. Narration lines

- Two to five lines in a scene. Each line is one sentence, or two short ones, under about 200 characters.
- The first line orients: year, place, who. The last line hands over or lands on the image.
- Prefer a verb and a number to an adjective.
- Say the family's name for the place, and the current name once: "למברג, היום לבוב."
- One date in a sentence. Do not stack 1881, 1903, and 1905 in a single breath.
- Hebrew is the line that is spoken when the film is in Hebrew. English is the pair, not a gloss stuffed into the Hebrew sentence.

## 4. Saying how sure we are

Match the wording to the claim. `story.ts` already wraps research lines this way:

| confidence  | Hebrew               | English           |
| ----------- | -------------------- | ----------------- |
| documented  | משפט ישיר, בלי גידור | a plain statement |
| probable    | "קרוב לוודאי"        | "Most likely"     |
| tradition   | "לפי המסופר במשפחה"  | "The family says" |
| speculative | "ייתכן"              | "Perhaps"         |

A tradition can still be the scene people remember. Tell it as tradition, then add the documented context: "לפי המסופר במשפחה, הם הפליגו ברוסלן. הספינה עצמה מתועדת." Do not let the documented ship quietly become their ship.

A speculative gap ("no source was found") stays on the dossier. It does not replace the family record, which remains what the user entered.

A dotted route means representative. The legend says so.

## 5. On-screen elements

- A year, large, and a short title.
- A branch chip when the scene is one lineage, and a shared chip when the lines meet.
- A few fact chips: a family fact, and one world pill taken from the spine (`W|17 במאי 1939 · הספר הלבן`).
- The route draws during the scene. A sea leg can carry a boat marker. The geometry is the shared map geometry, the same one the atlas uses, and it stays dotted until a source names the path.
- A photograph card for a period image or for a family still. The family clip is credited to the family. The Commons image is credited with author, license, and page.

The header holds the year and the title. Facts sit where they do not cover the place the scene is about. A route that ends under a photograph is two scenes: the journey, then the place with the picture.

## 6. Images

- Aim for a picture in at least half the scenes: the place in those years, the port, the ship if the ship is the subject, a document type.
- Free licenses only. Author and license on the card and again in the credits.
- Check that the file shows this place and not a namesake, and that the decade is close. The worker cannot see the pixels. A person still has to look.
- Family photographs and the restored or animated clips are the family's, shown beside the Commons frame, never instead of its credit.
- No portrait of a living private person from the web.

## 7. Length

A short film keeps one scene per migration and lets the roots be a single scene. A longer film can spend a scene on the place before the journey. Either way, every branch is in the same year order. Do not give each lineage its own reel.

## 8. Hebrew narration

- Write years as digits.
- Do not leave Latin abbreviations for a Hebrew reader to trip on. Write the place in Hebrew when the dossier has a Hebrew name, and keep the family's spelling once.
- The narration provider in this repository is the existing one (a local stub, or a configured provider). Do not add a new speech service in order to tell the story. The wording has to be right before any voice is synthesized.
- After a real voice exists, listen for a swallowed name. A wrong name is a worse error than a flat sentence.

## 9. Before anyone hears it

Show the outline first: year, title, one line, and every claim that is tradition or speculation. The world events on screen are the spine, not a guess about the family's route. Credits list Natural Earth, each Commons file, and the family photographs separately.
