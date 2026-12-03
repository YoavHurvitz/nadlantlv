import { mapFamilyTree, type FamilyRows } from "@fj/db/map";
import {
  buildStoryPackage,
  narrateStoryboard,
  renderStoryToFile,
  type FilmTimeline,
  type Storyboard,
  type StoryFiles,
  type StoryOutline,
} from "@fj/film/api";
import {
  assertPlaceYearQuery,
  collectPersonNames,
  createNarrationProvider,
  validateFamilyTree,
  type DossierClaim,
  type FamilyTree,
  type FetchLike,
  type ImageCredit,
  type ResearchDossier,
} from "@fj/research";
import type { FamilyMedia } from "@fj/pipeline/media";
import { claimsForStory, gatherDossier } from "./research-dossier.ts";

export const JOB_BUILD_STORY = "build_story";

export type BuildStoryInput = {
  familyId: string;
  tree: FamilyTree;
  media?: FamilyMedia[];
  periodImages?: ImageCredit[];
  claims?: DossierClaim[];
  consentNameSearch?: boolean;
  lang?: "he" | "en";
  env?: NodeJS.ProcessEnv;
  /** Injected in tests. Production uses the platform fetch. */
  fetch?: FetchLike;
};

export type BuildStoryResult = {
  job: typeof JOB_BUILD_STORY;
  familyId: string;
  lang: "he" | "en";
  outline: StoryOutline;
  storyboard: Storyboard;
  files: StoryFiles;
  timeline: FilmTimeline;
  rows: FamilyRows;
  researchQueries: string[];
  dossier: ResearchDossier;
  warnings: string[];
  narrationProvider: "stub" | "fal" | "elevenlabs";
};

export async function buildStory(input: BuildStoryInput): Promise<BuildStoryResult> {
  const lang = input.lang ?? "he";
  const validation = validateFamilyTree(input.tree);
  if (!validation.ok) {
    throw new Error(`familytree.json is not usable: ${validation.errors.join("; ")}`);
  }
  const names = collectPersonNames(input.tree);
  const dossier = await gatherDossier({
    tree: input.tree,
    consentNameSearch: input.consentNameSearch,
    fetch: input.fetch,
    env: input.env ?? process.env,
  });
  for (const query of dossier.queries) {
    assertPlaceYearQuery(query, names, input.consentNameSearch === true);
  }

  const { outline, storyboard, warnings, files } = buildStoryPackage({
    tree: input.tree,
    claims: [...(input.claims ?? []), ...claimsForStory(dossier.claims)],
    world: dossier.world,
    media: input.media,
    periodImages: [...(input.periodImages ?? []), ...dossier.images],
  });
  const provider = createNarrationProvider(input.env ?? process.env);
  const timeline = await narrateStoryboard(storyboard, provider, lang);
  return {
    job: JOB_BUILD_STORY,
    familyId: input.familyId,
    lang,
    outline,
    storyboard,
    files,
    timeline,
    rows: mapFamilyTree(input.familyId, input.tree),
    researchQueries: dossier.queries,
    dossier,
    warnings: [...validation.warnings, ...dossier.warnings, ...warnings],
    narrationProvider: provider.id,
  };
}

export { renderStoryToFile };
