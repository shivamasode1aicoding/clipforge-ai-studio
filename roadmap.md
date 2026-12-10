# Frontend completion
- [x] Review the original brief and all content pages.
- [x] Check phone, tablet and desktop pages in both themes.
- [x] Fix mobile rewarded-ad button and upload cancellation/error states.
- [x] Run frontend rule tests and verify forms and demonstration flow.
- [x] Save completed changes.
- [x] Add the owner-provided public contact address to Contact and Copyright Policy pages.

Future integrations are outside the frontend brief: real video processing, private storage, server-enforced downloads, banner ads and verified rewarded ads. Policy drafts require owner/legal review before launch.

# Database foundation — Phase 1
- [x] Create the four private tables with hashes, relationships and validation.
- [x] Verify browser-denied permissions, RLS and two-free-download enforcement.
- [x] Document configuration and future-phase boundaries, preserving the frontend.
- [x] Save the database foundation and verification results.

# Secure job creation — Phase 2
- [x] Validated account-free job-creation endpoint with hashed access tokens.
- [x] Test success, invalid input, duplicates and denied direct database access.
- [x] Server-side five-jobs-per-hour rate limiting and one-minute repeat protection.

# Phase 2 security improvements
- [x] Save a dedicated server-only HMAC secret and remove credential reuse.
- [x] Gate network-IP trust on verified proxy configuration; retain session limits.
- [x] Run security regression tests without changing existing database records.
- [x] Document configuration, proxy limitations and verification results.
- [ ] Verify hosting header replacement and blocked direct-origin access — requires hosting configuration evidence not available in this project.
