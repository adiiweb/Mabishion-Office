# Mabishion Office independent hosted pilot

Status: **Prepared; not deployed end-to-end.**

- Private repository: https://github.com/adiiweb/Mabishion-Office
- Supabase: https://supabase.com/dashboard/project/hchxelqrzfyasoyvqgus under Mabishion Free; created without card entry. No previous projects changed.
- Four tables created; actual dashboard query confirmed RLS enabled, no anon SELECT and no authenticated INSERT privileges on each. Tables empty.
- Original Office v3 stays unchanged (its ZIP is at repository root). Its D1 and ChatGPT-only connector bindings must be migrated separately; do not claim feature parity.
- This pilot uses manual stage evidence and portable AI handoffs, not active model orchestration, ZIP artifacts or independent automated build QA. Agent configuration is saved as data; it does not grant execution authority. Platform drafts export only, never publish.
- Tests: 9/9 original portable workflow; 3/3 mocked backend tests. No hosted login, persistence, security boundary or delivery test has run yet.
- Deployment prerequisites: approved Cloudflare account, free Pages hosting of only the login shell/pilot client, confirm actual origin; configure Supabase Auth owner-only email session (disable signups, precreate owner record), allow that redirect URL; insert publishable project key into frontend with frontend-bundle.mjs. Never place service-role key in frontend/GitHub. Set OFFICE_ORIGIN secret to exact HTTPS origin; backend refuses all calls without correct configuration. Deploy bundled office-api.ts with explicit per-request Supabase Auth validation. Test CORS OPTIONS, gateway/invalid token denial, nonowner denial, owner creation and one explicit fictional founder decision after reload, direct unauthenticated data/file denial. Do not open real integrations or payments.
- 001_office.sql: replay only on a fresh database; already applied to the new Mabishion project. workflow.mjs, backend.mjs, backend.test.mjs, bundle scripts and frontend template are source. office-api.ts and index.html are generated. The frontend has a placeholder publishable key, and will not execute with a real account until configured.
