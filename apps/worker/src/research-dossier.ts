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
  attachAnswerClaims,
  collectPersonNames,
  dossierFromPasses,
  foldAnswersIntoTree,
  mergeAnswerTargets,
  researchTarget,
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
  const tree = foldAnswersIntoTree(input.tree);
  const names = collectPersonNames(tree);
  const consent = input.consentNameSearch === true;
  const { targets, withheld } = mergeAnswerTargets(tree, names);
  const passes: TargetPass[] = [];
  for (const target of targets) {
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
  const dossier = attachAnswerClaims(dossierFromPasses(tree, passes), tree);
  if (withheld > 0) {
    dossier.warnings.push(
      "Skipped a research query because the place label contained a person's name. Search stays place and year.",
    );
  }
  return dossier;
}
