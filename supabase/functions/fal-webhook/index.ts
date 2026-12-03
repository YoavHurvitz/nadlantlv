/**
 * fal queue completion. Does not poll and does not submit a second request.
 */
import { applyFalWebhook } from "../../../apps/worker/src/edge-run.ts";
import { authorized } from "../_shared/auth.ts";
import { secretLookup } from "../_shared/runtime.ts";
import { edgeJobStore } from "../_shared/store.ts";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  if (!(await authorized(req, secretLookup())))
    return new Response("unauthorized", { status: 401 });
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response("json", { status: 400 });
  }
  try {
    const outcome = await applyFalWebhook(body, { store: edgeJobStore() });
    const status = outcome.status === "failed" ? 400 : 200;
    return Response.json(outcome, { status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "fal webhook failed";
    console.error(`fal-webhook: ${message}`);
    return Response.json({ status: "failed", message }, { status: 500 });
  }
});
