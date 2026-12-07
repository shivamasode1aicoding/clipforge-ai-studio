# ClipForge AI — Phase 1 database foundation

## Scope
The existing external Supabase project now contains the database foundation.
No application UI, routes, styling, animations or existing API contract were changed.
No accounts, profiles, Edge Functions, server endpoints, buckets, processing,
advertising or paid services were added. This phase does not make Generate Clips live.

## Tables
- `jobs`: all requested fields; UUID ID; SHA-256 hexadecimal session token digest;
  status `queued / processing / completed / failed`; source type `upload / url`;
  private source reference; optional duration/error; creation/update/expiry timestamps.
- `clips`: all requested fields, private storage key, job foreign key,
  start/end/duration, title, aspect ratio (default `9:16`) and creation timestamp.
- `download_events`: all requested fields; job and clip relationship; `free / rewarded` type.
  The composite clip/job foreign key prevents referring to a clip from another job.
- `rewarded_ad_events`: all requested fields; job relationship, provider,
  transaction ID and `pending / verified / rejected` status (default `pending`).
  Provider/transaction pairs are unique to prevent duplicate transaction recording.

Deleting a job cascades to its clips and event records. No automatic cleanup is scheduled.
`expires_at` is required with no default: future backend code must supply the chosen retention period.

## Permissions and RLS
RLS is enabled on all four tables. Each has a `deny_browser_access` policy:
`FOR ALL TO anon, authenticated USING (false) WITH CHECK (false)`.
Neither browser role has any table privileges; `PUBLIC` privileges are also revoked.
There are no public read, insert, update or delete paths.

Only trusted backend `service_role` access is granted:

| Table | SELECT | INSERT | UPDATE | DELETE |
| --- | --- | --- | --- | --- |
| jobs | yes | yes | yes | yes |
| clips | yes | yes | yes | yes |
| download_events | yes | yes | no | yes |
| rewarded_ad_events | yes | yes | yes | yes |

The service role bypasses RLS. Future endpoints must verify session possession before
accessing any job; RLS does not authorize an account-free visitor for the backend.
No public-callable database RPCs were added. Validation triggers are invoker functions
with fixed empty search paths and no execution grants to browser roles.

## Database safeguards and verification
- Reject session token values that are not 64-character lowercase SHA-256-format digests.
  Format validation cannot prove hashing occurred: future backend code must generate
  cryptographically random tokens and hash them before writing records.
- Validate finite nonnegative job durations, valid positive clip intervals and nonempty references.
- Update job `updated_at` automatically on changes.
- Serialize free-download event inserts by locking the parent job row;
  reject a third free event. The backend must preserve this ledger until job deletion
  and perform reservation/authorization atomically. No signed downloads exist yet.
- Reward events default to unverified and reject reused provider transaction IDs.
  These records alone do not grant extra downloads; provider verification and
  one-time reward consumption must be implemented in an approved later phase.

`src/test/database-foundation.sql` was executed through the migration tool. It checks
RLS, browser-denied privileges, backend reads, rejection of raw-format tokens,
two permitted free events, rejection of a third, cross-job clip rejection,
pending rewards and duplicate transaction rejection. All fixtures were rolled back.
Concurrent requests were not load-tested; serialization is enforced by the job-row lock.

## Environment variables
No new environment variables or secrets are required for this database-only phase.

Existing browser integration uses the publishable key only:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Future backend operations will require server-only `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY`; existing Supabase secret bindings are already present.
Never place the service-role key in `VITE_*`, frontend code, database records or logs.
`SUPABASE_PUBLISHABLE_KEY` is needed only if a future server operation uses a publishable client.
The unchanged frontend's `VITE_API_BASE_URL` remains a future processing-service setting.
No processing API URL was supplied or connected in this phase.

## Remaining work — requires approval for the next phase
- Secure server handlers for job creation, status reads/updates and download authorization;
  token generation, possession verification, rate limiting and abuse protection.
- Server-side source validation, including SSRF protection and supported-provider rules.
- Private storage and short-lived signed transfers; external worker integration.
- Expiry enforcement and deletion of database records and stored media.
- Verified rewarded-ad callbacks and atomic, replay-safe consumption of reward entitlements.
- End-to-end and concurrency testing of those future server flows.

Authentication, profiles and public video buckets remain intentionally absent.
# Phase 2 — Secure job creation
`POST /api/jobs` (app server route; new Supabase Edge Functions are not available in this project).
Body: `{"sourceType":"url","sourceUrl":"https://…"}` or
`{"sourceType":"upload","fileName":"x.mp4","fileSize":123,"mimeType":"video/mp4"}`.
Response 201: `{ jobId, jobToken, status: "queued", expiresAt }` (24 h expiry). The token is shown once; only its SHA-256 is stored.
Protections: JSON-only, 4 KB body cap, strict fields, http/https only, no credentials, custom ports,
IP literals, localhost or internal hosts; MP4/MOV/WEBM with matching MIME, 1 B–2 GB; same source
refused for 60 s (409); generic errors without database details. Uploads record declared metadata only;
no file transfer, fetching or processing happens yet. The frontend is not yet wired to this endpoint.
