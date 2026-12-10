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