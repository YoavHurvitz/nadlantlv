import { displayName, gazetteerLookup, yearOf, type FamilyTree } from "@fj/research";

/** Rows shaped for the existing `people` and `journey_stops` tables. */
export type PersonInsert = {
  family_id: string;
  name: string;
  relationship: string | null;
  birth_year: number | null;
  notes: string | null;
};

export type JourneyStopInsert = {
  family_id: string;
  place_name: string;
  country: string | null;
  lat: number;
  lng: number;
  year: number | null;
  sort_order: number;
  note: string | null;
};

export type FamilyRows = {
  people: PersonInsert[];
  journeyStops: JourneyStopInsert[];
  /** Places with no coordinates. The table requires lat/lng, so these are not inserted. */
  unplaced: string[];
};

export type CoordLookup = (place: string) => { lat: number; lng: number } | null | undefined;

export function mapFamilyTree(
  familyId: string,
  tree: FamilyTree,
  coordsFor?: CoordLookup,
): FamilyRows {
  const people: PersonInsert[] = tree.people.map((person) => {
    const parents = [
      person.father ? `father ${person.father}` : null,
      person.mother ? `mother ${person.mother}` : null,
    ]
      .filter(Boolean)
      .join(", ");
    const notes = [person.notes, parents || null, `id ${person.id}`].filter(Boolean).join("\n");
    return {
      family_id: familyId,
      name: displayName(person),
      relationship: person.relation ?? null,
      birth_year: yearOf(person.birth?.date),
      notes: notes || null,
    };
  });

  const journeyStops: JourneyStopInsert[] = [];
  const unplaced: string[] = [];
  const push = (place: string | null | undefined, year: number | null, note: string) => {
    if (!place?.trim()) return;
    const known = gazetteerLookup(place);
    const extra = known ? null : (coordsFor?.(place) ?? null);
    const point = known ? { lat: known.c[1], lng: known.c[0] } : extra;
    if (!point) {
      if (!unplaced.includes(place)) unplaced.push(place);
      return;
    }
    journeyStops.push({
      family_id: familyId,
      place_name: place,
      country: null,
      lat: point.lat,
      lng: point.lng,
      year,
      sort_order: journeyStops.length,
      note,
    });
  };

  for (const person of tree.people) {
    push(person.birth?.place, yearOf(person.birth?.date), `birth ${person.id}`);
    if (person.death?.place || person.death?.date) {
      push(
        person.death?.place || person.birth?.place,
        yearOf(person.death?.date),
        `death ${person.id}`,
      );
    }
    for (const residence of person.residences ?? []) {
      push(
        residence.place,
        yearOf(residence.date) ?? yearOf(person.birth?.date),
        residence.type || "residence",
      );
    }
  }
  for (const event of tree.events ?? []) {
    if (!event.place) continue;
    push(event.place, yearOf(event.date), event.type || "event");
  }

  return { people, journeyStops, unplaced };
}
