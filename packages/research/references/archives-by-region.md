<!-- Adapted from family-migration-story references/archives-by-region.md (MIT, Fatih Kadir Akın).
     https://github.com/f/family-migration-story -->

# Archives for diaspora-to-Israel journeys

The questions to ask of each place, and how to grade what comes back, are in [research-playbook.md](research-playbook.md). How the film says it is in [story-guide.md](story-guide.md).

Research a **place and a span of years**. Do not put a person's name in a query unless that person has agreed, for that search, that their name may leave the machine. The scripts refuse a known given name or surname when consent is off.

`EUROPEANA_API_KEY` is required for Europeana. The public demo key (`api2demo`) is not in the repo and the client rejects it. Requests send `FamilyJourney/0.1`, not a personal non-commercial user-agent.

The basemap, when a film is rendered, is [Natural Earth](https://www.naturalearthdata.com/) (public domain, via the `world-atlas` package the original project used). Period pictures come from Wikimedia Commons and keep the author, the license, and the file page.

## Everywhere

- **Wikipedia**, Hebrew and the local language first, then English. Follow the footnotes.
- **Wikidata** (`lookupPlace`): coordinates and names. Old names matter (Salonika / Selanik / סלוניקי, Lemberg / Lviv, Jaffa / יפו).
- **OpenAlex and Crossref** (`searchPapers`): articles and theses. No key. An optional `OPENALEX_API_KEY` raises the shared budget.
- **Internet Archive**: yearbooks, travel accounts, consular reports, old maps. Search the spellings of the time ("Salonica", "Lemberg", "Bagdad").
- **HathiTrust** and **Google Books** (no API here): which page a fact is on.
- **Europeana**: photographs, postcards, maps. Set `EUROPEANA_API_KEY`.
- **Wikimedia Commons**: freely licensed images for the film. Public domain, CC0, CC BY, and CC BY-SA only, with a credit on the card.
- **Natural Earth**: coastlines and borders for the map. Borders on the map are today's; the credits should say so.
- **YIVO Encyclopedia of Jews in Eastern Europe**: a first orientation for a town.

## Eastern Europe

JewishGen's locality pages and the town's Hebrew/Yiddish/Polish/Russian names. JRI-Poland, LitvakSIG, Gesher Galicia, and JewishGen's Ukraine and Bessarabia databases are **name indexes**: consent first. For the place itself, use gazetteers, Yizkor books on the Internet Archive or the New York Public Library's Yizkor collection, and the town's interwar census summaries when a book cites them.

## Central and Western Europe

City archives and deportation memorial books describe the place. Name lists (deportation rolls, cemetery indexes) wait for consent. Arolsen Archives is in the name-search section below.

## Ottoman, Balkan, and Middle Eastern communities

Salonika, Izmir, Istanbul, Baghdad, Aleppo, Damascus, Beirut, Cairo, Alexandria, Tripoli, Tunis, Fez, Casablanca, Sana'a, and Aden are origins for many Israeli families. Read the community's history in the years the family record gives: population, the quarter, the port, the school network (Alliance, or a local talmud torah). Ottoman yearbooks and consular reports are place sources. Do not use a Turkish population-registry PDF importer; that path was dropped.

## Ships and ports

Ellis Island and other passenger manifests, Haifa and Jaffa arrivals, and shipping news in period newspapers. A ship's existence and route can be checked without a passenger's name. Saying a specific ancestor was on a specific ship is a name search, or it is family tradition and must be phrased that way ("the family says").

Search pages:

- Statue of Liberty passenger search (Ellis Island): name search, consent first.
- Wikimedia Commons for a ship or a port in the year, with a credit.

## Israel and the journey's institutions

- **Israel State Archives** — government files on immigration, housing, and the first years. Search the file catalogue by place, camp, or office, not by the family name, unless the user consents.
- **Central Zionist Archives** — offices of the Zionist movement, immigration departments, and land companies. Same rule: place and office before a person's name.
- **JDC Archives** — relief, DP camps, and emigration. Their name search needs consent; country and camp files are place research.
- **Yad Vashem** — the Shoah. Pages of Testimony and much of the names database are a name search. Place histories (a ghetto, a camp, a transport's route as published) can be read as place-and-year research and cited. Do not invent a transport for a person.

## Name-based record searches

These send a name to someone else's service. Run one search at a time, only after the user asks and agrees:

- JewishGen and its host databases
- Yad Vashem Pages of Testimony
- JDC name search
- Arolsen Archives
- Ellis Island and other passenger-list indexes
- FamilySearch (stubbed here; an approved application key is required; hits are shown and not stored)
- Cemetery sites and commercial genealogy sites

Without that consent, stay with the place, the years, and what the user typed into the journey form.
