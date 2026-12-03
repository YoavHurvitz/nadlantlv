/**
 * One queued job, one chunk. Research is place and year.
 * Adapted from family-migration-story (MIT, Fatih Kadir Akın).
 * https://github.com/f/family-migration-story
 */
import { authorized } from "../_shared/auth.ts";
import { keepAlive, runJob, secretLookup } from "../_shared/runtime.ts";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const lookup = secretLookup();
  if (!(await authorized(req, lookup))) return new Response("unauthorized", { status: 401 });
  let jobId = "";
  try {
    const body = (await req.json()) as { job_id?: string };
    jobId = body.job_id?.trim() ?? "";
  } catch {
    return new Response("json", { status: 400 });
  }
  if (!jobId) return new Response("job_id", { status: 400 });
  keepAlive(
    runJob(jobId, lookup).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "process-job failed";
      console.error(`process-job ${jobId}: ${message}`);
    }),
  );
  return Response.json({ accepted: true }, { status: 202 });
});
