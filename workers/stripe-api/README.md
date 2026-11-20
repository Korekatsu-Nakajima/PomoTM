# PomoTM Stripe API Worker

This Worker is deliberately separate from the `pomo-tm` static Assets Worker. It owns Stripe secret access, Firebase Authentication and App Check verification, D1 subscription state, authenticated game-data and Study-history ownership, and Stripe webhook verification.

## Canonical production infrastructure record

Before changing this Worker, its Production deployment, D1 schema, migration, `DB` binding, variables, secrets, API hostname, or Stripe Webhook endpoint, read [`../../docs/PRODUCTION_INFRASTRUCTURE.md`](../../docs/PRODUCTION_INFRASTRUCTURE.md). Any such change must update that document in the same change set. Applying a Production DB migration without the matching canonical-document update is prohibited.

Do not infer the live Production schema from `schema.sql` or migration files, and never copy secret values into repository documentation.

## Required bindings and variables

The repository configuration pins Production to Account B and `DB` to the reviewed Production `pomo-db` Database ID. The `env.test` override pins Test to Account A and `DB` to `pomo-db-test`. These IDs are deploy inputs, not evidence of current live state; do not replace either binding from similarly named resources in the other Account.

Set these secrets with `wrangler secret put --config workers/stripe-api/wrangler.jsonc <NAME>`:

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`

Set these Worker variables in Cloudflare:

- `STRIPE_PRICE_ID_PREMIUM_MONTHLY`
- `FIREBASE_WEB_API_KEY`
- `FIREBASE_PROJECT_NUMBER`
- `FIREBASE_APP_ID`
- `APP_ORIGINS` (comma-separated exact origins)
- `APP_URL` (canonical PomoTM origin used for Checkout return URLs)

Set the static app build variable `NEXT_PUBLIC_PREMIUM_API_BASE_URL` to the deployed HTTPS origin of this Worker.

## Required migration review

`migrations/0001_stripe_webhook_events.sql` defines the Stripe event ordering column and webhook idempotency table expected by this Worker. The equivalent Production schema is CURRENT VERIFIED as of 2026-10-04, but the migration application history is NOT VERIFIED because Production has no `d1_migrations` record. Do not run this migration blindly against the existing database.

`migrations/0002_game_progress.sql` added the UID-owned, revision-protected `game_progress` table required by `/game-data` and `/game-data/claim`. It was applied and read-only verified on 2026-10-22 JST; exact live classification remains in the canonical infrastructure record.

`migrations/0003_study_progress.sql` defines nullable `users.study_time_zone`, UID-owned `focus_sessions`, a composite `(user_id, session_id)` primary key, and a `(user_id, completed_at)` index. The deployed compatibility contract also retains `focus_duration_seconds` and the `focusDurationSeconds` / `focusSessions` / `focusSeconds` JSON fields even though the user-facing product term is Pomo. The canonical infrastructure record documents that SHA-256 `93D6B130DCC3FE37F66E60EF738DD82714F7AB1118EF9FA34429002F78739C3F` was applied and read-only verified on 2026-11-17 JST, followed by the backend-first Study API and frontend release. Do not reapply or rewrite this migration. Production schema facts, current deployment evidence, and the remaining authenticated-E2E gap are maintained only in the canonical infrastructure record; this repository file is not proof of current live state.

## Authenticated game-data API

- `GET /game-data` returns only the authenticated Firebase user's snapshot or an empty result.
- `POST /game-data/claim` inserts Guest data only when the authenticated user has no existing row; it never overwrites an existing row.
- `PUT /game-data` requires the current revision, rejects concurrent changes with HTTP 409, and atomically returns the snapshot and revision produced by that update via `UPDATE ... RETURNING`.
- The client never supplies a UID. The Worker derives ownership from the verified Firebase ID token and also requires a valid App Check token and allowed Origin.
- Payloads are limited to 8 KiB and validated server-side. Counts and item quantities must be non-negative safe integers up to `Number.MAX_SAFE_INTEGER`; 50,000 is not a gameplay cap. Camera, language, sound, tokens, PII, and secrets are not part of the game snapshot.
- If Guest and account data both exist, the frontend performs no write until the user explicitly selects which copy to use.

## Authenticated Study API

- `GET /study-progress` returns only the authenticated user's account time zone, daily aggregates, and report totals.
- `POST /study-sessions` appends at most 100 completed 25-minute Pomo sessions. `(user_id, session_id)` prevents double registration during retries and Guest import.
- The client never supplies a UID. The Worker derives ownership from the verified Firebase ID token and also requires App Check and an exact allowed Origin.
- The first valid browser IANA zone initializes `users.study_time_zone` only while it is NULL. Later devices read the saved zone and cannot overwrite it through these endpoints.
- Completion times remain canonical UTC ISO-8601. Calendar and streak calculations use `Intl.DateTimeFormat` with the stored IANA zone so DST is respected; fixed offsets are not used.
- Guest imports preserve their Session IDs and UTC timestamps and are append-only. Request bodies are limited to 64 KiB and validated server-side.

## Stripe Dashboard

Create a recurring JPY monthly Price with an amount of 240. Put its real Price ID in `STRIPE_PRICE_ID_PREMIUM_MONTHLY`. The Worker validates the Price currency, amount, and monthly recurrence before creating Checkout.

Create a webhook endpoint at the deployed Worker `/webhook` URL and subscribe only to:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Store the endpoint signing secret as `STRIPE_WEBHOOK_SECRET`.

## Local and dry-run checks

Copy `.dev.vars.example` to `.dev.vars` only for local testing and never commit real values. Run:

```bash
npm run stripe-worker:dry-run
npm run stripe-worker:dry-run:test
```

The first command validates the Account B Production input without deploying. The second explicitly selects `env.test` and validates the Account A Test input. End-to-end Checkout and webhook tests require real Stripe test-mode values, a configured D1 binding, and Firebase/App Check tokens.

For an authorized Production deployment, use an Account B-only Wrangler profile in a clean process. Do not leave Account A's `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_ACCOUNT_ID` in that process because environment credentials take precedence over a selected profile. For example, after creating and independently verifying a local profile named `account-b`, PowerShell operators should remove those process variables and then run `npx wrangler deploy --env="" --config workers/stripe-api/wrangler.jsonc --profile account-b`. The empty `--env` explicitly selects the top-level Production environment; Test must use `--env test`. Never put the token value in the command line, this file, or another tracked file. The pinned Account B `account_id` makes a wrong credential fail against the intended Account instead of selecting Account A; it does not establish write permission. Production deployment still requires separate explicit authorization.

Implementation references:

- [Stripe Checkout Sessions](https://docs.stripe.com/api/checkout/sessions/create)
- [Stripe webhook signatures](https://docs.stripe.com/webhooks/signature)
- [Firebase ID token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens)
- [Firebase App Check custom backend verification](https://firebase.google.com/docs/app-check/custom-resource-backend)
