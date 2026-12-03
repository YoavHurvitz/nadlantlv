import { createJobStore } from "@fj/db";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const store = createJobStore();
  const photo = await store.getPhoto(id);
  if (!photo) return Response.json({ error: "not found" }, { status: 404 });
  const jobs = await store.jobsForPhoto(id);
  return Response.json({
    ...photo,
    jobs: jobs.map((job) => ({
      id: job.id,
      step: job.step,
      status: job.status,
      error: job.error,
    })),
  });
}
