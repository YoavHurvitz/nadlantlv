/**
 * FamilySearch import boundary.
 * The API needs an approved application key, which this repo does not ship.
 * Hits are for the signed-in user's personal use: show them, do not persist them.
 * Only fields the user types into the journey form are stored.
 */

export type FamilySearchQuery = {
  given?: string;
  surname?: string;
  birthYear?: number;
  place?: string;
};

export type FamilySearchHit = {
  /** Always true. There is no storage path for this object. */
  displayOnly: true;
  source: "familysearch";
  label: string;
  lifespan?: string;
  place?: string;
  url?: string;
};

export type FamilySearchSearchResult = {
  status: "stub" | "not_configured";
  persist: false;
  message: string;
  hits: FamilySearchHit[];
};

export interface FamilySearchClient {
  search(
    query: FamilySearchQuery,
    consent: { nameSearch: true },
  ): Promise<FamilySearchSearchResult>;
}

export class FamilySearchStub implements FamilySearchClient {
  private readonly appKey: string | undefined;

  constructor(appKey = process.env.FAMILYSEARCH_APP_KEY) {
    this.appKey = appKey;
  }

  async search(
    query: FamilySearchQuery,
    consent: { nameSearch: true },
  ): Promise<FamilySearchSearchResult> {
    if (!consent?.nameSearch) {
      throw new Error("FamilySearch is a name search. It runs only after the user consents.");
    }
    void query;
    if (!this.appKey) {
      return {
        status: "not_configured",
        persist: false,
        message:
          "FamilySearch import needs an approved application key (FAMILYSEARCH_APP_KEY). Nothing was fetched, and nothing is stored. The user can type a person, places, and years into the journey form.",
        hits: [],
      };
    }
    return {
      status: "stub",
      persist: false,
      message:
        "FamilySearch is connected only as a stub. A real client can display hits for this session. Do not write them to people or journey_stops unless the user enters those fields.",
      hits: [],
    };
  }
}

/** Copy only the fields the user chose to type. The FamilySearch record itself is dropped. */
export function fieldsUserChoseToEnter(
  hit: FamilySearchHit,
  chosen: { given?: string; surname?: string; place?: string; year?: number },
): { given?: string; surname?: string; place?: string; year?: number } {
  void hit;
  const entered: { given?: string; surname?: string; place?: string; year?: number } = {};
  if (chosen.given?.trim()) entered.given = chosen.given.trim();
  if (chosen.surname?.trim()) entered.surname = chosen.surname.trim();
  if (chosen.place?.trim()) entered.place = chosen.place.trim();
  if (chosen.year) entered.year = chosen.year;
  return entered;
}
