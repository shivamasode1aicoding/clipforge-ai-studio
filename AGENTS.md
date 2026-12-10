<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Frontend architecture
- Keep video processing behind the external service contract in `src/lib/clip-api.ts`; the browser validates inputs and displays confirmed job state, never processes videos locally.
- Treat demonstration screens as explicit, download-disabled previews; this separates sample layouts from real server-confirmed jobs.
- Use an upload attempt identifier when cancelling or leaving the form so an obsolete upload cannot navigate or overwrite a newer selection.

## Database foundation
- Keep job, clip, download and reward tables backend-only with RLS and no browser grants; account-free access must later verify a high-entropy session token against its SHA-256 digest in a server handler.
- Reserve free downloads by inserting events inside a transaction serialized on the job row; the database rejects a third free event rather than trusting client counters.
- Database expiry timestamps do not perform deletion; future worker/storage integration must explicitly implement cleanup and source validation before accepting real jobs.

## Job creation (Phase 2)
- Job creation lives in the TanStack server route `POST /api/jobs` (`src/routes/api/jobs.ts`), not a Supabase Edge Function; the platform does not allow new Edge Functions on this stack.
- Request validation stays pure in `src/lib/job-request.ts` (tested); privileged writes use the service-role client only in `src/lib/jobs.server.ts`.
- Job access tokens are 256-bit random values returned once; only their SHA-256 hex digest is stored.

## Rate limiting (Phase 2b)
- `POST /api/jobs` allows 5 new jobs per hour per network and per browser session via `claim_job_rate_limit` (service-role only), checked after validation and the repeat check so rejected requests cost no quota; ad-hoc because the backend has no standard rate-limit primitive.
- Hash IP and session identifiers only with server-only `CLIPFORGE_RATE_LIMIT_HMAC_SECRET`; fail closed if absent, because database credentials must not double as hashing keys.
- Accept a valid `cf-connecting-ip` only with server-side `CLIPFORGE_TRUST_CLOUDFLARE_IP=true` after verifying header replacement and blocked origin bypass; otherwise enforce session-only limits, because client headers cannot establish proxy trust. Never trust X-Forwarded-For.
