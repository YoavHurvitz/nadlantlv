# Family Journey

Working title. An interactive map of a family's migration to Israel.

People enter family history and upload old photos. The pipeline restores a photo, optionally colorizes it, animates it into a short clip, and (later) assembles those clips with a map route into a keepsake film. A physical keepsake ships after that. The interface is Hebrew (default, RTL) and English.

The previous project in this repo (`nadlantlv`) was removed. It is still in git history.

Renaming the GitHub repository itself is a settings change the owner has to make. Package names here are already `@fj/*`.

## Layout

```
apps/web        Next.js App Router, Tailwind, shadcn/ui, next-intl, MapLibre
apps/worker     Job runner. Polls the queue and calls the media provider.
packages/db     Supabase schema + SQL migration, and the job store
packages/pipeline   Step order and fal.ai / Replicate / stub providers
packages/film   Remotion composition (clips + map route)
```

With no keys, uploads use a JSON queue in `.data/` and a stub provider that returns the original image. The page plays that still with a slow zoom so the path is visible. Set `MEDIA_PROVIDER=fal` and `FAL_KEY` to call fal.ai (photo restoration with color left off, DDColor, and a short LTX clip, unless you override the model ids). Replicate needs `REPLICATE_API_TOKEN` and its model ids. Real providers need a public image URL, so use Supabase Storage for that — the local `/api/media` path is not reachable by them.

## Local

Requirements: Node 22, pnpm 10.

```bash
pnpm install
cp .env.example .env
pnpm dev
```

- Web: http://localhost:3000 (redirects to `/he`)
- Worker: logs `[fj] worker up (store=file, provider=stub)`

`pnpm dev` runs both. Upload photos on `/he/upload`. The worker picks up restore, then colorize if the buyer asked for color. Animation is a separate job the album screen enqueues after the still looks right. With `MEDIA_PROVIDER=stub` (the default, and what CI uses) the upload page advances those jobs itself, so no model is called. `MEDIA_PROVIDER=fal` only queues the job for the worker.

Apply `packages/db/migrations/0001_init.sql` through `0006_edge_job_chain.sql` in the Supabase SQL editor, then fill `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. The service role stays on the server. Do not prefix it with `NEXT_PUBLIC_`.

Production does not run `apps/worker`. `process-job` and `fal-webhook` claim the queue. See `docs/edge-functions-plan.md` for limits, the secret list, and the Vault rows to create after merge. Do not deploy those functions from CI. Locally, leave Supabase empty and the upload page still advances the stub provider. `pnpm dev:worker` remains the fallback if you want the one-shot worker against the file queue or against Supabase.

Remotion studio (optional):

```bash
pnpm --filter @fj/film studio
```

The `assemble` step is in the worker. It writes a storyboard (clips + route + duration). Rendering that composition to a file is the next piece of work, not part of the upload path.

`build_story` is a separate worker step. It takes a family id and a `familytree.json` payload (GEDCOM import or the journey form) and builds an outline plus a storyboard that places restored, colorized, and animated clips next to map segments and credited Commons images. Research queries use place and year unless `consentNameSearch` is set. See `NOTICE.md` for the MIT adaptation of [family-migration-story](https://github.com/f/family-migration-story). Remotion needs a company license past the size threshold at <https://www.remotion.dev/license>.

## Scripts

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm format
```

## Branch workflow

`main` is protected. Work happens on a feature branch and lands through a pull request. Vercel should build a preview for each PR. Do not deploy to production without the owner's OK.

## Not built yet

- Sign-in UI (Supabase Auth and `profiles` are in the schema)
- Editing people and journey stops; the map still shows a sample route
- Swapping the default fal model ids, if a different restore, colorize, or animate model is a better fit
- Rendering the Remotion composition to a video file
- Design (this UI is a placeholder)
- Checkout for the physical keepsake (`orders` is only a table)
