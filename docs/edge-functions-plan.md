# Edge Functions plan

Production research and photo jobs run on Supabase Edge Functions in project `gvnbcrfwhqawwbmybjaq` (free plan). There is no separate worker process in production. `apps/worker` stays the local fallback: it still polls the file queue, and it can poll Supabase if you point it at the project. Film rendering (`renderStoryToFile`, Remotion, ffmpeg) stays out of this plan.

Limits below are from the Supabase docs fetched for this change:

- [Edge Functions limits](https://supabase.com/docs/guides/functions/limits)
- [Edge Functions pricing](https://supabase.com/docs/guides/functions/pricing)
- [pg_net](https://supabase.com/docs/guides/database/extensions/pg_net)
- [Database webhooks](https://supabase.com/docs/guides/database/webhooks)

The limits page does not publish a separate request-body cap. A Supabase staff note on the docs (issue 28053, July 2024) put the hosted request ceiling at 5 GB and the response at no fixed cap. The practical ceiling is the 256 MB memory limit. This pipeline never posts the photo or the family tree to the function. `pg_net` sends `{ "job_id": "..." }` and the function reads `jobs.payload` from Postgres.

## Free-plan limits that decide the split

| Limit                   | Free plan                                                     | What it means here                                                                                                                                                       |
| ----------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Wall clock              | 150s per worker                                               | One place+year research pass fits. Wan image-to-video often does not if the function waits for it.                                                                       |
| Request idle timeout    | 150s                                                          | Same window. A function that does not respond in time returns 504.                                                                                                       |
| CPU time                | 2s per request, async I/O excluded                            | HTTP to Wikidata, OpenAlex, Crossref, Internet Archive, Europeana, Commons, and fal is I/O. `buildStoryPackage` is CPU and is its own invocation. Remotion does not fit. |
| Memory                  | 256 MB                                                        | No image bytes, no browser, no ffmpeg.                                                                                                                                   |
| Invocations             | 500,000 / month, then the free plan stops (no overage charge) | One invocation per place+year, plus one assemble, plus one submit and one webhook per photo step. A family is tens of calls, not thousands.                              |
| Egress                  | 5 GB uncached + 5 GB cached, then the free plan stops         | Dossier JSON is small. fal downloads the public Storage URL itself; that is Storage egress, still inside the same 5 GB.                                                  |
| Function bundle         | 20 MB via the CLI                                             | Import the research and story modules. Do not import Remotion.                                                                                                           |
| `pg_net` client timeout | default 2s                                                    | The trigger only waits for HTTP 202. Work continues with `EdgeRuntime.waitUntil` inside the 150s wall clock.                                                             |
| `pg_cron`               | minute precision, available on the free plan                  | Requeue a chunk that died mid-flight. Do not poll fal.                                                                                                                   |
| Database                | 500 MB, project may pause after inactivity                    | A paused project does not run triggers or cron.                                                                                                                          |

Paid plans raise the wall clock to 400s and the invocation quota to 2 million, then $2 per extra million. This design stays inside the free wall clock so the free project can run it.

## What fits

| Step                                          | Fits on Edge Functions             | How it runs                                                                                                                        |
| --------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `lookupPlace` (Wikidata)                      | Yes                                | One place per invocation. Place string only.                                                                                       |
| `searchPapers` (OpenAlex, Crossref)           | Yes                                | Same invocation as the other clients for that place. OpenAlex key is optional and free.                                            |
| `searchInternetArchive`                       | Yes                                | Same invocation. Slow responses are the main timeout risk; a dead invocation is retried, not resumed mid-request.                  |
| `searchEuropeana`                             | Yes, if `EUROPEANA_API_KEY` is set | The public demo key `api2demo` is refused. No key means this client is skipped.                                                    |
| `searchCommons`                               | Yes                                | Author, license, and file page are required. NC and ND licenses are dropped.                                                       |
| Wikidata entity read                          | Yes                                | Second call inside `lookupPlace`.                                                                                                  |
| `buildStoryPackage`                           | Yes, as its own invocation         | Pure TypeScript. No Remotion. A very large tree could exceed 2s of CPU; the local worker can still run the one-shot `build_story`. |
| Narration stub                                | Yes                                | Default. No network, no bill.                                                                                                      |
| `restore`, `colorize`, `animate` submit       | Yes                                | `POST https://queue.fal.run/{model}` and return. The function does not call `https://fal.run` and does not poll.                   |
| fal webhook                                   | Yes                                | Marks the job succeeded and inserts the next photo step. Animation is not auto-chained; the album screen enqueues it.              |
| `assemble` (storyboard from clips, no render) | Yes                                | `buildStoryboard` is in-memory.                                                                                                    |

Chaining is one database job, not a function calling another function. Each chunk updates `jobs` and sets `status` back to `queued`. The trigger `fj_jobs_dispatch` calls `net.http_post` to `process-job`. A second claim of a job that is already `running` or `succeeded` is a no-op. Failures increment `attempt` and requeue until `max_attempts` (3). A successful chunk resets `attempt`, so each place gets its own retries. `pg_cron` (`fj-requeue-stuck-jobs`, every 2 minutes) requeues a `running` row with no `falRequestId` that is older than 4 minutes, and posts again for queued rows whose first dispatch was missed. A row that is waiting on fal is left alone for 30 minutes and then failed, so a lost webhook does not submit a second paid fal job.

## What does not fit

| Step                                                                                    | Why                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `renderStoryToFile` / Remotion                                                          | Needs a browser, ffmpeg, and more than 2s of CPU and 256 MB. Company license past Remotion's size threshold. Separate service later.                                                    |
| Synchronous `fal.run` for animate                                                       | Wan image-to-video commonly runs past 150s. Waiting would burn the wall clock and often 504.                                                                                            |
| Polling the fal queue from the function or from `pg_cron`                               | Holds a worker open or spends invocations, and a retry can double-charge. The webhook is the completion path.                                                                           |
| Paid narration (`NARRATION_PROVIDER=fal` or `elevenlabs`) inside the edge assemble step | Several clips can exceed 150s and each clip is a paid API call. The edge path forces the stub unless `EDGE_ALLOW_PAID_NARRATION=1`. The local worker still honors `NARRATION_PROVIDER`. |
| Name-index sites (FamilySearch, Arolsen, Ellis Island, JDC)                             | Not called. `consentNameSearch` only relaxes the guard. Queries stay place and year.                                                                                                    |
| One invocation for every place in a tree                                                | A tree with many towns, each with several archive calls, can pass 150s. The cursor is one place per invocation.                                                                         |

## Money

Supabase free-plan quotas above are not a bill. Past the quota the project is throttled rather than charged. These are the things that do cost money:

- **fal.ai** (`fal_key` in Vault, or `FAL_KEY` in the environment): restore, colorize, and animate. Each submission is a paid inference. The webhook path submits once. Do not retry a row that already has `falRequestId`. Approximate list prices are in the model table below.
- **fal.ai or ElevenLabs narration**, only if you set `EDGE_ALLOW_PAID_NARRATION=1` and the provider key. Off by default.
- **Europeana and OpenAlex keys** are application keys, not metered by this repo. Europeana is optional.
- **Remotion** company license is out of scope and not incurred here.
- **Supabase Pro** is not required for this design. Upgrading is what would start a subscription fee.

Wikidata, Wikimedia Commons, Internet Archive, OpenAlex (without a key), and Crossref are public HTTP APIs. The user-agent is `FamilyJourney/0.1`.

## Models

Chosen from the fal catalog on 2026-12-03. Endpoint ids and request bodies live in `packages/pipeline/src/fal-models.ts`. Prices are fal's list prices from each model's `llms.txt` page, not a quote. A 2 megapixel scan is the example size for color.

| Step     | Endpoint                                 | Why                                                                                                                       | Approx. cost                                               |
| -------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Restore  | `fal-ai/image-apps-v2/photo-restoration` | Old photos, scratches, resolution. Commercial use on fal. `fix_colors` is sent false so color stays a separate choice.    | $0.04 per image                                            |
| Colorize | `fal-ai/ddcolor`                         | Optional. Black-and-white to color, including faces. Commercial use on fal.                                               | $0.001 per megapixel (about $0.002 for a 2 megapixel scan) |
| Animate  | `fal-ai/ltx-video/image-to-video`        | About 5 seconds. The prompt asks for a fixed camera and slight motion. It does not ask the photograph to breathe or zoom. | $0.02 per video                                            |

One photo is about **$0.06** without color and about **$0.062** with color at 2 megapixels. Ten photos with color are about **$0.62**. Queue time is not billed.

CodeFormer (`fal-ai/codeformer`, about $0.0021 per megapixel) is not used. fal marks that endpoint commercial, and the upstream weights are under the S-Lab license, which is non-commercial. Wan image-to-video is not used: it is a longer, more expensive generative clip than this still needs.

## Secrets to set after merge

Do not put these in git. There is no Supabase management token in this setup, so app secrets go in Vault through SQL. `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected into Edge Functions. Do not create a secret whose name starts with `SUPABASE_`.

A function reads `Deno.env` first and Vault second, once per request. The Vault names are `fj_dispatch_secret`, `fal_key`, and `europeana_api_key`. `fj_get_secret` refuses any other name.

| What the code looks up | Vault name           | Required                                                   |
| ---------------------- | -------------------- | ---------------------------------------------------------- |
| `FJ_DISPATCH_SECRET`   | `fj_dispatch_secret` | Yes. The pg_net trigger reads this same name.              |
| `FAL_KEY`              | `fal_key`            | Yes, for restore / colorize / animate                      |
| `EUROPEANA_API_KEY`    | `europeana_api_key`  | No. Never the demo key.                                    |
| `fj_dispatch_url`      | `fj_dispatch_url`    | Yes for the trigger. Not readable through `fj_get_secret`. |

```sql
select public.fj_set_secret('fj_dispatch_secret', '<random string>');
select public.fj_set_secret('fal_key', '<fal key>');
-- optional
select public.fj_set_secret('europeana_api_key', '<application key>');
select vault.create_secret(
  'https://gvnbcrfwhqawwbmybjaq.supabase.co/functions/v1/process-job',
  'fj_dispatch_url'
);
```

`fj_set_secret` updates the row when the name already exists. The Next server may still set `FJ_DISPATCH_SECRET` so an upload or journey insert pokes `process-job`. That poke is safe to repeat. The database trigger chains the following chunks. `OPENALEX_API_KEY`, narration keys, and `FAL_*_MODEL` overrides stay environment variables; they are not in the Vault whitelist.

## Apply

1. Run `packages/db/migrations/0006_edge_job_chain.sql`, then `packages/db/migrations/0007_app_secrets.sql`.
2. Run the SQL above. Do not set Edge Function secrets through the management API.
3. `supabase functions deploy process-job` and `supabase functions deploy fal-webhook` from this repo. `verify_jwt` is false in `supabase/config.toml`. Both functions accept `x-fj-dispatch` or, for fal, the `token` query on the webhook URL.
4. No extra fal dashboard webhook is required: the submit call passes `fal_webhook`.
5. Kick rows queued before the dispatch secret existed: `select public.fj_dispatch_queued();`

## Functions

| Function      | Role                                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `process-job` | Claims one queued job and runs one chunk: one place, or story assembly, or a fal queue submit.                               |
| `fal-webhook` | Completes a photo step from the fal payload and inserts the next step (`colorize` after `restore` when color was requested). |

Shared code: `packages/research/src/target-pass.ts` and `packages/research/src/chain.ts` (Deno imports them through the import map). `apps/worker` still calls the same target pass in a loop for local runs.
