import { mapFamilyTree, type FamilyRows } from "@fj/db/map";
import {
  buildStoryPackage,
  narrateStoryboard,
  renderStoryToFile,
  type FilmTimeline,
  type Storyboard,
  type StoryOutline,
} from "@fj/film/api";
import {
  assertPlaceYearQuery,
  collectPersonNames,
  createNarrationProvider,
  researchQueries,
  validateFamilyTree,
  type DossierClaim,
  type FamilyTree,
  type ImageCredit,
} from "@fj/research";
import type { FamilyMedia } from "@fj/pipeline/media";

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
};

export type BuildStoryResult = {
  job: typeof JOB_BUILD_STORY;
  familyId: string;
  lang: "he" | "en";
  outline: StoryOutline;
  storyboard: Storyboard;
  timeline: FilmTimeline;
  rows: FamilyRows;
  researchQueries: string[];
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
  const queries = researchQueries(input.tree);
  for (const query of queries) assertPlaceYearQuery(query, names, input.consentNameSearch === true);

  const { outline, storyboard, warnings } = buildStoryPackage({
    tree: input.tree,
    claims: input.claims,
    media: input.media,
    periodImages: input.periodImages,
  });
  const provider = createNarrationProvider(input.env ?? process.env);
  const timeline = await narrateStoryboard(storyboard, provider, lang);
  return {
    job: JOB_BUILD_STORY,
    familyId: input.familyId,
    lang,
    outline,
    storyboard,
    timeline,
    rows: mapFamilyTree(input.familyId, input.tree),
    researchQueries: queries,
    warnings: [...validation.warnings, ...warnings],
    narrationProvider: provider.id,
  };
}

export { renderStoryToFile };
