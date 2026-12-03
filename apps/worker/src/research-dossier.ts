/**
 * Place-and-year research step for build_story.
 * Adapted from family-migration-story scripts/research (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 *
 * Calls the clients in @fj/research. Does not reimplement them.
 * A person's name is never added to a query. consentNameSearch only relaxes the
 * guard; this step still searches by place and year.
 */
import {
  collectPersonNames,
  dossierFromPasses,
  researchTarget,
  researchTargets,
  type FamilyTree,
  type FetchLike,
  type ResearchDossier,
  type TargetPass,
} from "@fj/research";

export { claimsForStory } from "@fj/research";

export type GatherDossierInput = {
  tree: FamilyTree;
  consentNameSearch?: boolean;
  fetch?: FetchLike;
  env?: NodeJS.ProcessEnv;
};

export async function gatherDossier(input: GatherDossierInput): Promise<ResearchDossier> {
  const env = input.env ?? {};
  const names = collectPersonNames(input.tree);
  const consent = input.consentNameSearch === true;
  const passes: TargetPass[] = [];
  for (const target of researchTargets(input.tree)) {
    passes.push(
      await researchTarget({
        target,
        names,
        consentNameSearch: consent,
        fetch: input.fetch,
        env: {
          EUROPEANA_API_KEY: env.EUROPEANA_API_KEY,
          OPENALEX_API_KEY: env.OPENALEX_API_KEY,
        },
      }),
    );
  }
  return dossierFromPasses(input.tree, passes);
}
