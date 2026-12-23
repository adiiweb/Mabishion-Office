# Verification — 2026-12-23

Supabase project hchxelqrzfyasoyvqgus, organization Mabishion Free. Correct identity verified by Composio; health auth/db/rest ACTIVE_HEALTHY. The exact local office-api source was provided to the deployment API. A bundle-only call succeeded and subsequent Get Function returned 404; a real deploy then returned ACTIVE version 1 with verify_jwt true, confirmed independently via Get Function. Provider source SHA-256 31c8d32b4550212b8b251692c8205e1954de2bc14858430e47dec88d7ea2fca5; provider bundle hash is not asserted identical to the local unbundled-file SHA.

- GET /functions/v1/office-api without authorization: 401 UNAUTHORIZED_NO_AUTH_HEADER.
- GET with intentionally invalid JWT: 401 UNAUTHORIZED_INVALID_JWT_FORMAT.
- Auth config update verified disable_signup=true, external_anonymous_users_enabled=false, external_email_enabled=true, mailer_allow_unverified_email_sign_ins=false.
- Still **not end-to-end live**: exact hosted origin secret missing, owner Auth user/login, frontend deployment and real approval persistence not verified. No live account publishing or paid action.
- Previous Office v3 untouched. The current deployment is the independent pilot API, not full v3 migration.
