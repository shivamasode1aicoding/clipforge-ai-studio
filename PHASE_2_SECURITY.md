# Phase 2 security improvements

## Dedicated hashing secret
- `CLIPFORGE_RATE_LIMIT_HMAC_SECRET` was generated in the encrypted project secret store, not in source or a committed environment file.
- The server hashes `ip:<address>` and `session:<identifier>` using HMAC-SHA256 with this secret only. There is no service-role-key or empty-key fallback.
- Missing configuration fails closed: no quota RPC or job insertion occurs; the endpoint returns a generic error.
- Keep the same secret in all instances of an environment. Rotation changes identifier digests, so existing hourly counters will not match new requests for up to one hour. Existing records are not migrated or deleted.

## Hosting and trusted IP limitation
The project configuration targets Cloudflare, but the local preview runs behind a development server. Neither the checked-in configuration nor the available hosting documentation proves that the actual deployment overwrites `cf-connecting-ip` or prevents direct-origin bypass. The app is not published. A Cloudflare header, hostname, or response header alone is not sufficient proof of trustworthy visitor identity.

Therefore IP trust is **disabled by default**. Do not set `CLIPFORGE_TRUST_CLOUDFLARE_IP=true` until the hosting configuration verifies all of these:
1. Requests pass through a trusted Cloudflare edge that replaces client-supplied `cf-connecting-ip` with the actual visitor address.
2. Direct access to the application origin cannot bypass that edge.
3. Any intermediate proxy or Worker preserves the authenticated visitor address rather than accepting a client-controlled value or substituting a shared proxy address.
4. Deployed tests with forged headers and rotating sessions show that one actual network receives five accepted jobs and a sixth 429, regardless of forged values.

Once verified, set the server-only flag to the exact string `true` and deploy. The server then accepts only a syntactically valid single IPv4/IPv6 address from `cf-connecting-ip`. `X-Forwarded-For` and `X-Real-IP` are never used. If no trusted address is available, only the five-per-hour browser-session limit is enforced; clearing cookies can bypass that session-only protection. Network protection is not claimed complete until hosting verification is done. Shared networks still share five jobs per hour when IP enforcement is enabled.

## Preserved boundaries
- The RPC remains `claim_job_rate_limit`, with limit 5 and window 3600 seconds for IP and session digests.
- The 60-second source repeat check still runs before claiming quota.
- HTTP 429 retains the friendly message, retry delay, `Retry-After`, and `Cache-Control: no-store`.
- No frontend, RLS, table permissions, migrations, storage or R2 integration changes.
- No existing database records are deleted or modified by this verification. Tests use a mocked database; calling the live quota RPC could prune expired rate-limit rows, so live successful-job/quota tests are deliberately not run.

## Verification
Security regression tests cover dedicated-key HMACs, fail-closed configuration, proxy opt-in, ignored forwarded headers, IPv4/IPv6 validation, session-only fallback, valid URL/upload requests, invalid requests, duplicate timing and HTTP 429. These tests exercise the actual endpoint handler and hashing code against a mocked database, not a production proxy. Live production proxy trust and production secret availability remain deployment checks.

### Results
- All 41 automated tests pass (16 new security tests and 25 existing tests); no final test failures.
- The running homepage renders without browser errors. Three invalid requests to the live local endpoint return 400 without database operations.
- Read-only database checks confirm RLS is enabled with an existing policy on all five private tables and neither browser role has SELECT/INSERT/UPDATE/DELETE privileges. Only the backend role among the checked roles can execute `claim_job_rate_limit`.
- Application diagnostics report `build OK`; the dedicated secret is available to the sandbox server environment. No secret value was inspected or printed.
- Successful creation, duplicate rejection and 429 responses were verified against the actual handler with mocked database calls. No new live jobs or quota claims were made; no production concurrency or proxy-spoofing test was performed.

## Follow-up trusted proxy review — 2026-12-10

### Exact observable environment
- The active development backend is the supervised Lovable sandbox server at `http://localhost:8080`, serving the TanStack Start app. The dev-server log identifies `oj dev (tanstack start)` and the Vite integration. `POST /api/jobs` executes application server code; it is not a Supabase Edge Function. Supabase is the separate database service, not the host of this endpoint.
- The project URL lookup returns preview `https://id-preview--1a885e3d-e0cf-52db-89ce-dc2176774f07.lovable.app`, primary `https://video-to-vertical-magic.lovable.app`, and `published_url: null`. No custom domain is returned. A primary address does not prove publication.
- `vite.config.ts` uses `@lovable.dev/vite-tanstack-config` with the custom `src/server.ts` entry and no explicit hosting preset override. Installed package version 2.28.0 sets Nitro's default preset to `cloudflare-module`, but supports a managed `lovable-fetch-bundle` alternative. This establishes the build default, not the actual remote request chain or a deployed Cloudflare Worker configuration.
- Read-only external GET requests to `/api/jobs` returned 401 at the preview address and 404 at the unpublished primary address. Both responses included `server: cloudflare` and `cf-ray`, proving a Cloudflare edge answered those requests, not that the application received a trustworthy visitor-IP header. Neither response exercises the job handler. The localhost GET returned HTML with status 200; this is not evidence of a successful API operation.
- Official Lovable documentation describes managed hosting but does not establish the exact preview/published proxy chain, guaranteed visitor-IP header replacement across intermediary hops, or blocked alternate-origin access. References: https://docs.lovable.dev/features/hosting and https://docs.lovable.dev/features/edge-functions .

### Trusted visitor IP and origin protection
- **Verified trusted visitor-IP header: none.** `cf-connecting-ip` remains only the candidate consumed by the existing opt-in code. No server-visible request trace or platform configuration proves it represents the actual visitor after all proxy hops. `X-Forwarded-For` and `X-Real-IP` remain ignored.
- **Direct-origin protection: unverified, not confirmed blocked.** No deployed origin hostname, Worker routes, origin firewall/ingress policy, or alternate-domain inventory is available to establish or test isolation. Preview access control is not proof of backend-origin isolation; localhost reachability is not proof of public origin bypass either.
- The current sandbox has `CLIPFORGE_TRUST_CLOUDFLARE_IP` not enabled, and the dedicated HMAC secret is present (presence checked without reading or printing its value). No flag or secret was changed. Secret/flag availability in a future published environment must be checked separately.
- IP-based quota enforcement stays disabled. The existing backend session limit remains five accepted new jobs per 3600 seconds, with the 60-second repeat check before quota claims and dedicated-secret HMAC hashing. A visitor clearing cookies can evade session-only limiting; it must not be presented as network protection.

### Manual prerequisites before any opt-in
1. Establish the actual deployed backend and all ingress paths for the intended environment. Publication requires a separate explicit action; this review did not publish the app.
2. Obtain hosting configuration evidence that the edge replaces client-supplied `cf-connecting-ip` and that every intermediate proxy/Worker preserves the real visitor identity, rather than a proxy IP or caller-selected value.
3. Inventory and close or equivalently protect every alternate origin route, including any default Worker hostname if present. Prove direct-origin requests cannot bypass the trusted ingress; a DNS record or Cloudflare response header alone is insufficient.
4. Use a dedicated isolated test deployment/database, not existing job records, to check forged headers and rotated sessions: one actual network must receive five accepted jobs and a sixth 429, and independent networks must not collapse into one intermediary-proxy identity. Test session-only five-per-hour enforcement and the one-minute repeat rule too.
5. Only after these checks pass, enable the exact server-only value `CLIPFORGE_TRUST_CLOUDFLARE_IP=true` in that environment and publish the configuration. Keep the dedicated HMAC secret private and consistent across instances; do not rotate it as part of proxy verification.

### Scope and verification limits
This review changes documentation only: no frontend, endpoint, RLS policy, database record, environment secret, storage integration or advertising changes. Public requests are read-only and do not create jobs or claim quota. Existing automated security tests verify the code with mocked database calls; they cannot prove the production proxy chain. Production header integrity, direct-origin isolation and network-level enforcement remain blocked pending deployment configuration evidence.