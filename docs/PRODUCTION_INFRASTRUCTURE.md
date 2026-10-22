# PomoTM Production Infrastructure / Cloudflare / D1 Canonical Record

## 1. Purpose

This document is the canonical repository record for PomoTM's Production infrastructure, including Cloudflare Accounts, Workers, D1 databases, bindings, Custom Domains, and the Production Stripe API path.

Developers and AI agents must read this document before changing Production code or infrastructure. Repository configuration and schema files describe intended configuration; they are not, by themselves, proof of live Production state.

This file is the infrastructure member of the five-file canonical document set. Application behavior belongs in `SPECIFICATION.md`, security boundaries in `SECURITY.md`, repository onboarding in `README.md`, and mandatory change workflow in `AGENTS.md`. The five files must be checked together when a change crosses responsibilities.

Status labels used throughout this document:

- **CURRENT VERIFIED**: Confirmed against the live environment by read-only inspection on the Last Verified date.
- **HISTORICAL**: Previously observed but not reconfirmed during the latest audit.
- **NOT VERIFIED**: Not confirmed and must not be treated as current fact.
- **PERMISSION BLOCKED**: Read-only verification was attempted but the available API permission did not allow it.

## 2. Last Verified

| Field | Value |
|---|---|
| Latest Production re-verification | `2026-10-08 JST` for the frontend deployment; Production D1 and Stripe API details remain verified to the separately stated earlier dates |
| Base Account A/B inventory audit | `2026-10-04 JST` |
| Cloudflare timestamps | UTC |
| Audit mode | Authorized Production frontend deployment followed by read-only Cloudflare API and public HTTP verification; earlier D1 and cross-Account audits remain recorded separately in Audit History |
| Successful Cloudflare write operations during latest audit | 1 authorized frontend deployment: static asset upload, Worker version creation, and 100% deployment |
| D1 write operations | 0 |
| DNS, Custom Domain, Stripe, Firebase, or Secret changes | 0 |
| Overall result | `PASS` within the authorized frontend deployment scope; unrelated specified fields remain NOT VERIFIED or PERMISSION BLOCKED |

The frontend Worker version, deployment, traffic, binding absence, both Custom Domains, HTTP responses, and deployed source markers were reverified read-only after the authorized deployment on 2026-10-08 JST. D1 identities, the complete seven-table Production schema inventory, indexes, foreign keys, and aggregate row counts remain verified to the 2026-10-04 JST audit; they were not re-queried or changed by the frontend deployment. Personal account email addresses, user IDs, user records, and secret values are intentionally excluded.

The current frontend deployment was created from repository candidate `17421b87f74697e256918199e52128c1b4746b56` on 2026-10-08 JST and is at 100% traffic on Version ID `8f1029bf-674d-4822-921a-3e7edf7059d2`. The Production Stripe API remained untouched; its Version 5 deployment was last reverified at 100% traffic on 2026-10-04 JST. The frontend deployment performed no D1 write or migration, Stripe or Firebase operation, DNS or Custom Domain change, secret change, or environment-variable change.

Recovery verification (`2026-10-16 JST`): **HISTORICAL evidence review only**. No live Cloudflare, D1, Stripe, Firebase, DNS, or AdSense query was performed during this recovery. Every `CURRENT VERIFIED` entry below retains its dated audit meaning as defined in section 1; none was reverified or promoted by this recovery, and the live state as of the recovery date is **NOT VERIFIED**.

## 3. Production Architecture Overview

The currently verified Production request and data path is:

```text
pomotm.com / www.pomotm.com
    |
    | Workers Custom Domain (Account A)
    v
Account A / Worker: pomo-tm
Version ID 8f1029bf-674d-4822-921a-3e7edf7059d2 / 100% traffic / Static Assets
    |
    | The deployed JavaScript references the Production API hostname
    v
Account B / Worker: pomo-tm-stripe-api
Version 5 / 100% traffic
    |
    | D1 binding: DB
    v
Account B / D1: pomo-db
Database ID: 6a87c217-8355-48d8-972e-32410952df34
```

The frontend Worker does not bind D1 directly. The absence of a D1 binding on `pomo-tm` does not mean Production has no database connection. Browser code calls the separate Production Stripe API Worker, and that Worker owns the `DB` binding to Production D1.

This architecture currently crosses two Cloudflare Accounts: frontend Zone and Custom Domains are in Account A, while the Production Stripe API Worker and Production D1 are in Account B.

## 4. Cloudflare Account Structure

| Status | Account | Account ID | Type | Zone ownership |
|---|---|---|---|---|
| CURRENT VERIFIED | Account A | `fd3330ae75a239cf46dd8f3fd36a5e4c` | `standard` | `pomotm.com` |
| CURRENT VERIFIED | Account B | `45aacf5c7f08196a208da898f8bdb97b` | `standard` | No Zones |

API access to both Account IDs succeeded during the read-only audit. An explicit Account `status` field was not returned and remains NOT VERIFIED.

## 5. Account A Resources

### CURRENT VERIFIED

| Resource type | Resource | Current state |
|---|---|---|
| Zone | `pomotm.com` | Active; Zone ID `ebeb32848408b6998e8ef1004da09f4f` |
| Worker | `pomo-tm` | Production frontend; immutable Version ID is recorded in section 7; numeric Dashboard label NOT VERIFIED; Static Assets |
| Worker | `pomo-tm-stripe-api-test` | Test API Worker; D1 binding `DB` to `pomo-db-test` |
| D1 | `pomo-db-test` | ID `609f10e6-d313-427b-ab63-909072088abe`; seven application tables; test resource, not Production frontend D1 |
| D1 | `pomo_db` | ID `2172510d-7a5e-49a2-b59f-cd9caca94ca5`; total table count 0 |
| KV | Account inventory | 0 namespaces |
| Queues | Account inventory | 0 queues |
| Durable Objects | Account inventory | 0 namespaces |
| R2 | Account inventory | PERMISSION BLOCKED; API returned 403 |

`pomo_db` in Account A and Production `pomo-db` in Account B are different resources. Their names, Account ownership, and Database IDs must not be conflated.

The test path is separate from Production:

```text
Account A / pomo-tm-stripe-api-test
    |
    | D1 binding: DB
    v
Account A / pomo-db-test
Database ID: 609f10e6-d313-427b-ab63-909072088abe
```

The latest verified test Worker state was Version 3 (`6fc55912-e247-4b5d-b05e-c3b566166244`), Deployment `0e700899-34a2-4a58-a718-2f086807d7cc`, with 100% traffic in the `production` Worker environment. This is a test service despite the Cloudflare environment name.

The test D1 currently has the same seven application-table names and schema structure as Production, without `game_progress`. Its 2026-10-04 JST aggregate counts were `users=2`, `accounts=0`, `sessions=0`, `rankings=0`, `user_items=0`, `subscriptions=1`, and `stripe_webhook_events=10`. These are dated test observations, not Production facts or permanent expected values.

## 6. Account B Resources

### CURRENT VERIFIED

| Resource type | Resource | Current state |
|---|---|---|
| Worker | `pomo-tm-stripe-api` | Production Stripe API Worker; Version 5; 100% traffic |
| Worker | `pomo-tm` | Separate static Worker; Version 4; no Production Custom Domain |
| D1 | `pomo-db` | Production D1; ID `6a87c217-8355-48d8-972e-32410952df34` |
| Zones | Account inventory | 0 |
| Workers Custom Domains | Account inventory | 0 |
| KV | Account inventory | 0 namespaces |
| Queues | Account inventory | 0 queues |
| Durable Objects | Account inventory | 0 namespaces |
| R2 | Account inventory | PERMISSION BLOCKED; API returned 403 |

The duplicate Worker name `pomo-tm` exists in both Accounts. The live `pomotm.com` Custom Domains are associated with Account A's `pomo-tm`, not Account B's Worker.

Account B's `pomo-tm` was last verified at Version 4 (`039aaa96-3082-4e43-92af-04d11688571a`), Deployment `246f540e-205b-43b4-bd2b-38d25e9d027e`, with 100% traffic, Static Assets enabled, and workers.dev enabled. It had no bindings or Custom Domains.

## 7. Production Frontend Worker

### CURRENT VERIFIED

| Field | Value |
|---|---|
| Account | Account A |
| Worker | `pomo-tm` |
| Current Version | Numeric Dashboard label NOT VERIFIED; use the immutable Version ID below |
| Version ID | `8f1029bf-674d-4822-921a-3e7edf7059d2` |
| Current Deployment ID | `3f9f4c5b-6d04-4cff-882a-214f52fad5d3` |
| Deployment timestamp | `2026-10-08T05:26:47.923767Z` |
| Traffic | 100% |
| Environment | `production` |
| Compatibility date | `2026-09-21` |
| Compatibility flags | None |
| Static Assets | yes |
| workers.dev | disabled |
| Custom Domains | `pomotm.com`, `www.pomotm.com` |
| D1 binding | None |
| KV binding | None |
| R2 binding | None |
| Queue binding | None |
| Service binding | None |
| Durable Object binding | None |
| Variables | None reported by Worker settings |
| Secrets | None reported by Worker settings |

The deployed frontend returned HTTP 200 on both Custom Domains on 2026-10-08 JST. `/`, `/privacy`, `/terms`, and `/404` returned the expected static content with the GA4 loader, configured Measurement ID, `dataLayer`, and `gtag` configuration. Public JavaScript contained the Premium status and `/premium/cancel` markers, while `/game-data`, `/game-data/claim`, `game_progress`, and the game-data owner marker were absent. This confirms the current frontend artifact boundary but does not replace an authenticated Premium-user browser E2E test or reverify the unchanged Stripe API Worker and D1.

After the deployment, the user opened `https://pomotm.com` in a real browser and observed `1 user` in Google Analytics Realtime for that Production visit. This is **CURRENT VERIFIED** evidence that the deployed Google tag sent Analytics data from a real browser and that GA4 Realtime received the visit. It is a point-in-time verification of this access, not a permanent traffic count or verification of every Analytics event and reporting view.

## 8. Production Stripe API Worker

### CURRENT VERIFIED

| Field | Value |
|---|---|
| Account | Account B |
| Worker | `pomo-tm-stripe-api` |
| Current Version | 5 |
| Version ID | `c99d3fb0-5b46-4448-987a-7b07da8985b3` |
| Current Deployment ID | `1f6ad884-94f3-4361-811a-84682ddda65b` |
| Deployment timestamp | `2026-09-28T04:56:54.647335Z` |
| Traffic | 100% |
| Environment | `production` |
| Compatibility date | `2026-09-21` |
| Compatibility flags | None |
| Static Assets | no |
| workers.dev | enabled |
| Production hostname | `pomo-tm-stripe-api.pomo-tm.workers.dev` |
| Custom Domains | None |
| Routes | None |
| D1 binding | `DB` -> `pomo-db` |
| D1 Database ID | `6a87c217-8355-48d8-972e-32410952df34` |
| KV binding | None |
| R2 binding | None |
| Queue binding | None |
| Service binding | None |
| Durable Object binding | None |

The Worker-to-D1 binding is CURRENT VERIFIED. Do not replace its Database ID from repository assumptions or from Account A's similarly named resources.

Production Version 5 remained at 100% traffic on 2026-10-04, and its read-only source retrieval contained `/checkout`, `/premium`, `/premium/cancel`, and `/webhook` but not `/game-data` or `/game-data/claim`. The earlier 2026-09-28 credential-free probes with the allowed Production Origin returned `401` from both `GET /premium` and `POST /premium/cancel`, confirming that both routes reached the authentication boundary and that the cancellation route was no longer the Version 4 `404 not_found`. The cancellation probe had no credentials and therefore did not reach Stripe or D1 mutation. No authenticated cancellation or real subscription mutation was attempted.

## 9. Production D1

### Identity

Unless a field is marked otherwise, this identity metadata is **CURRENT VERIFIED**.

| Field | Value |
|---|---|
| Account | Account B |
| Account ID | `45aacf5c7f08196a208da898f8bdb97b` |
| Database | `pomo-db` |
| Database ID | `6a87c217-8355-48d8-972e-32410952df34` |
| Created | `2026-09-21T08:46:39.190Z` |
| D1 version | `production` |
| Replication | disabled |
| Total application table count reported by D1 metadata | 7, observed `2026-10-04 JST` |
| File size observed during audit | 131072 bytes |
| Region | NOT VERIFIED; current metadata did not return a region value |
| Explicit operational status field | NOT VERIFIED; current metadata did not return one |
| Schema verification timestamp | `2026-10-04 JST` |

The database's existence, identity, binding, replication mode, complete application table-name inventory, table SQL, explicit and SQLite-generated indexes, and foreign keys are CURRENT VERIFIED. The Cloudflare-internal `_cf_KV` table is not counted as one of the seven application tables and is not a Cloudflare KV namespace.

### Current table inventory

| Table or inventory scope | Status | Observed row count | Verification date |
|---|---|---:|---|
| `users` | CURRENT VERIFIED | 3 | `2026-10-04 JST` |
| `accounts` | CURRENT VERIFIED | 0 | `2026-10-04 JST` |
| `sessions` | CURRENT VERIFIED | 0 | `2026-10-04 JST` |
| `rankings` | CURRENT VERIFIED | 0 | `2026-10-04 JST` |
| `user_items` | CURRENT VERIFIED | 0 | `2026-10-04 JST` |
| `subscriptions` | CURRENT VERIFIED | 1 | `2026-10-04 JST` |
| `stripe_webhook_events` | CURRENT VERIFIED | 4 | `2026-10-04 JST` |
| `game_progress` | CURRENT VERIFIED absent; repository migration UNAPPLIED | Not applicable | `2026-10-04 JST` read-only schema inventory |
| Complete Production application table inventory | CURRENT VERIFIED | 7 tables | `2026-10-04 JST` |

The row counts are point-in-time READ-ONLY observations, not schema guarantees or expected permanent values. They can change through normal Production activity and must always be recorded with an observation timestamp.

The 2026-09-28 aggregate-only SELECT additionally observed one `users` row currently marked Premium, one `subscriptions` row with `active` or `trialing` status and a future `current_period_end`, and zero rows with `cancel_at_period_end = 1`. These are dated aggregate observations, not proof of an end-to-end browser purchase or cancellation flow, and no individual record was retrieved.

### Repository-only pending game-data schema

`schema.sql` and `migrations/0002_game_progress.sql` define an intended `game_progress` table with one row per authenticated Firebase UID, a versioned JSON snapshot, an optimistic-lock revision, timestamps, and an `ON DELETE CASCADE` foreign key to `users(id)`. This is **REPOSITORY VERIFIED / PRODUCTION CURRENT VERIFIED ABSENT / MIGRATION UNAPPLIED** as of `2026-10-04 JST`.

No Production D1 write, migration, Worker deploy, or frontend deploy was executed during the 2026-10-04 audit or this documentation synchronization. Do not treat `game_progress`, the repository `/game-data` routes, or the client synchronization UI as available in Production. Before release, compare the migration with the verified live inventory and `users` foreign-key target, reverify the live schema read-only, obtain explicit write authorization, apply the migration, verify table SQL/columns/indexes/constraints read-only, deploy the backend before the frontend, then update this document with the actual Version, Deployment, traffic, endpoint, and schema evidence.

### `users` — CURRENT VERIFIED

Source: read-only Cloudflare D1 API queries against `sqlite_schema`, `PRAGMA foreign_key_list`, and `PRAGMA index_list` on `2026-10-04 JST`; the earlier `PRAGMA table_info` result remains consistent.

| cid | Column | Type | NOT NULL | Default | Primary key |
|---:|---|---|---:|---|---:|
| 0 | `id` | `TEXT` | yes | `NULL` | yes |
| 1 | `name` | `TEXT` | no | `NULL` | no |
| 2 | `email` | `TEXT` | no | `NULL` | no |
| 3 | `password_hash` | `TEXT` | no | `NULL` | no |
| 4 | `email_verified` | `TEXT` | no | `NULL` | no |
| 5 | `image` | `TEXT` | no | `NULL` | no |
| 6 | `is_premium` | `INTEGER` | yes | `0` | no |
| 7 | `premium_until` | `TEXT` | no | `NULL` | no |
| 8 | `guest_id` | `TEXT` | no | `NULL` | no |
| 9 | `created_at` | `TEXT` | yes | `CURRENT_TIMESTAMP` | no |
| 10 | `updated_at` | `TEXT` | yes | `CURRENT_TIMESTAMP` | no |

Current indexes:

| Index | SQL | Classification |
|---|---|---|
| `sqlite_autoindex_users_1` | `NULL` | CURRENT VERIFIED; SQLite-generated autoindex |
| `sqlite_autoindex_users_2` | `NULL` | CURRENT VERIFIED; SQLite-generated autoindex |
| `sqlite_autoindex_users_3` | `NULL` | CURRENT VERIFIED; SQLite-generated autoindex |

The primary-key flag on `id`, column types, nullability, defaults, full `CREATE TABLE` SQL, `CHECK` constraints, and unique declarations causing the three autoindexes are CURRENT VERIFIED. `users` has no foreign key.

### `subscriptions` — CURRENT VERIFIED

Source: read-only Cloudflare D1 API queries against `sqlite_schema`, `PRAGMA foreign_key_list`, and `PRAGMA index_list` on `2026-10-04 JST`; the earlier `PRAGMA table_info` result remains consistent.

| cid | Column | Type | NOT NULL | Default | Primary key |
|---:|---|---|---:|---|---:|
| 0 | `id` | `TEXT` | yes | `NULL` | yes |
| 1 | `user_id` | `TEXT` | yes | `NULL` | no |
| 2 | `provider` | `TEXT` | yes | `'stripe'` | no |
| 3 | `status` | `TEXT` | yes | `NULL` | no |
| 4 | `stripe_customer_id` | `TEXT` | no | `NULL` | no |
| 5 | `price_id` | `TEXT` | no | `NULL` | no |
| 6 | `cancel_at_period_end` | `INTEGER` | yes | `0` | no |
| 7 | `current_period_start` | `TEXT` | no | `NULL` | no |
| 8 | `current_period_end` | `TEXT` | no | `NULL` | no |
| 9 | `canceled_at` | `TEXT` | no | `NULL` | no |
| 10 | `stripe_event_created` | `INTEGER` | yes | `0` | no |
| 11 | `created_at` | `TEXT` | yes | `CURRENT_TIMESTAMP` | no |
| 12 | `updated_at` | `TEXT` | yes | `CURRENT_TIMESTAMP` | no |

Current indexes:

| Index | SQL | Classification |
|---|---|---|
| `idx_subscriptions_stripe_customer_id` | `CREATE UNIQUE INDEX idx_subscriptions_stripe_customer_id ON subscriptions (stripe_customer_id) WHERE stripe_customer_id IS NOT NULL` | CURRENT VERIFIED; partial unique index |
| `idx_subscriptions_user_status` | `CREATE INDEX idx_subscriptions_user_status ON subscriptions (user_id, status)` | CURRENT VERIFIED |
| `sqlite_autoindex_subscriptions_1` | `NULL` | CURRENT VERIFIED; SQLite-generated autoindex |

The primary-key flag on `id`, column types, nullability, defaults, full `CREATE TABLE` SQL, status and boolean `CHECK` constraints, `user_id` foreign key to `users(id)` with `ON DELETE CASCADE`, and the indexes above are CURRENT VERIFIED. `sqlite_autoindex_subscriptions_1` is the primary-key autoindex.

### Remaining application tables — CURRENT VERIFIED

Source: read-only Cloudflare D1 API queries against `sqlite_schema`, `PRAGMA foreign_key_list`, and `PRAGMA index_list` on `2026-10-04 JST`.

| Table | Verified columns and constraints | Verified indexes |
|---|---|---|
| `accounts` | `id` TEXT PK; `user_id`, `provider_type`, `provider_id`, `provider_account_id` required; optional access/refresh/ID token metadata; timestamps; `user_id` -> `users(id)` `ON DELETE CASCADE`; unique `(provider_id, provider_account_id)` | `idx_accounts_user_id`; PK and unique autoindexes |
| `sessions` | `id` TEXT PK; required `user_id`, unique `session_token`, `expires`, timestamps; `user_id` -> `users(id)` `ON DELETE CASCADE` | `idx_sessions_user_id`; `idx_sessions_expires`; PK and unique autoindexes |
| `rankings` | integer autoincrement PK; optional `user_id`; required `user_name`; non-negative `score`; timestamp; `user_id` -> `users(id)` `ON DELETE SET NULL` | `idx_rankings_score_created_at`; `idx_rankings_user_id` |
| `user_items` | integer autoincrement PK; required `user_id` and `item_id`; non-negative `quantity`; boolean `is_unlocked`; optional activity/unlock timestamps; unique `(user_id, item_id)`; `user_id` -> `users(id)` `ON DELETE CASCADE` | `idx_user_items_user_id`; unique autoindex |
| `stripe_webhook_events` | `id` TEXT PK; required `event_type`; `processed_at` defaults to `CURRENT_TIMESTAMP`; no foreign key | `idx_stripe_webhook_events_processed_at`; PK autoindex |

The verified SQL for these five tables, `users`, and `subscriptions` matches the corresponding seven-table portion of the current repository `schema.sql`. This match does not establish migration application history; Production has no `d1_migrations` table, and D1 `user_version` / `schema_version` were not obtained.

## 10. Frontend -> Stripe API -> D1 Dependency

### CURRENT VERIFIED

| From | Dependency | To | Evidence |
|---|---|---|---|
| `pomotm.com` and `www.pomotm.com` | Workers Custom Domain | Account A / `pomo-tm` | Cloudflare Workers Custom Domain inventory |
| Account A / `pomo-tm` | HTTPS API reference in deployed JavaScript | `pomo-tm-stripe-api.pomo-tm.workers.dev` | Read-only GET of deployed frontend and JavaScript assets |
| Account B / `pomo-tm-stripe-api` | D1 binding `DB` | Account B / `pomo-db` | Worker settings and D1 metadata |

The frontend has no direct D1 binding. All Production D1 access represented by this architecture belongs behind the Production Stripe API Worker.

## 11. Custom Domains / Zone

### CURRENT VERIFIED

| Field | Value |
|---|---|
| Account | Account A |
| Zone | `pomotm.com` |
| Zone ID | `ebeb32848408b6998e8ef1004da09f4f` |
| Status | `active` |
| Type | `full` |
| Plan | `Free Website` |
| Nameservers | `rohin.ns.cloudflare.com`, `veronica.ns.cloudflare.com` |
| SSL/TLS mode | `full` |
| Zone Worker Routes | 0 |
| `pomotm.com` | Custom Domain -> Account A / `pomo-tm` |
| `www.pomotm.com` | Custom Domain -> Account A / `pomo-tm` |
| HTTP response | Both hostnames returned 200 during the audit |

Public A and AAAA answers were observed for both hostnames. Exact edge addresses are not treated as canonical configuration because they may change.

The following remain outside CURRENT VERIFIED state:

- Record-level DNS inventory: PERMISSION BLOCKED.
- Per-record `proxied` flags: PERMISSION BLOCKED.
- Cloudflare DNSSEC API state: PERMISSION BLOCKED.
- A public DS answer was not observed, but that observation alone must not be used to assert the Cloudflare DNSSEC setting.

## 12. D1 Schema Status

### CURRENT VERIFIED

- Production `pomo-db` exists in Account B.
- D1 metadata reported seven application tables on `2026-10-04 JST`.
- Replication is disabled.
- The complete current application inventory is `users`, `accounts`, `sessions`, `rankings`, `user_items`, `subscriptions`, and `stripe_webhook_events`.
- Full `CREATE TABLE` SQL, explicit indexes, SQLite-generated indexes, foreign keys, and documented constraints for all seven tables were directly observed read-only.
- The complete timestamped aggregate counts are recorded in section 9.
- `game_progress` is absent from the live schema; `migrations/0002_game_progress.sql` remains unapplied.
- The detailed verified schemas and index definitions are recorded in section 9.

### NOT VERIFIED

- Current Production row data; intentionally neither queried nor documented
- D1 migration application history; no `d1_migrations` table exists
- D1 `user_version` and `schema_version`; the read-only API did not return them
- Production D1 region; current metadata did not return it

The latest schema synchronization uses only read-only `SELECT` and `PRAGMA` queries executed through the Cloudflare D1 API on `2026-10-04 JST`. No D1 write was performed. The verified live SQL currently matches the seven existing application-table definitions in `schema.sql`, but repository files remain deploy intent rather than independent proof of Production state. The live absence of `game_progress` was established directly, not inferred from the migration file.

Before any Production D1 migration, obtain the real Production schema through an explicitly authorized read-only procedure, compare it with the proposed migration, and record the result here. After an authorized application, run read-only verification against the real database before changing any item to CURRENT VERIFIED. Running a database migration without updating this document in the same change set is prohibited.

## 13. Worker/D1 Bindings

| Status | Worker | Account | Binding | Target |
|---|---|---|---|---|
| CURRENT VERIFIED | `pomo-tm` | A | No D1 binding | Frontend does not access D1 directly |
| CURRENT VERIFIED | `pomo-tm-stripe-api-test` | A | `DB` | `pomo-db-test` / `609f10e6-d313-427b-ab63-909072088abe` |
| CURRENT VERIFIED | `pomo-tm` | B | No D1 binding | Separate static Worker |
| CURRENT VERIFIED | `pomo-tm-stripe-api` | B | `DB` | `pomo-db` / `6a87c217-8355-48d8-972e-32410952df34` |

No current Worker settings reported KV, R2, Queue, Service, or Durable Object bindings on these four Workers.

### Repository configuration versus deployed state

Repository configuration is deploy input and does not override the CURRENT VERIFIED Worker settings above.

| Classification | Repository fact | Live-state interpretation |
|---|---|---|
| REPOSITORY VERIFIED 2026-10-06 / Production CURRENT VERIFIED 2026-10-08 | `wrangler.production.json` explicitly targets Account A frontend `pomo-tm`, `./out`, `workers_dev: false`, and both Production Custom Domains with no D1 or other bindings. `wrangler.test.json` uses the separate repository target `pomo-tm-frontend-test`, workers.dev, `./out`, and only `pomo_db_test` -> `pomo-db-test`, with no Production Custom Domain. No default root Wrangler config remains. | Candidate `17421b87f74697e256918199e52128c1b4746b56` was built in a clean worktree and deployed with `wrangler.production.json`. The resulting Version ID is at 100% traffic, both Production Custom Domains respond, and the deployed frontend version reports no D1, KV, R2, Queue, Service, or Durable Object binding. The Test config and Test D1 were not deployed. |
| REPOSITORY VERIFIED 2026-10-22 / deployed resources unchanged | `workers/stripe-api/wrangler.jsonc` explicitly pins Production `pomo-tm-stripe-api` to Account B with `DB` -> `pomo-db`, and `env.test` explicitly pins `pomo-tm-stripe-api-test` to Account A with `DB` -> `pomo-db-test`. `stripe-worker:dry-run` explicitly selects the top-level Production environment with `--env=""`; `stripe-worker:dry-run:test` explicitly selects `--env test`. | This repository-only account pinning has not been deployed and does not change or reverify live Worker settings. The last recorded live Production state remains Version 5 with `DB` -> `pomo-db`; the separately named test Worker retains its last recorded test binding. |
| REPOSITORY VERIFIED / live schema effects CURRENT VERIFIED / application history NOT VERIFIED | `migrations/0001_stripe_webhook_events.sql` defines `subscriptions.stripe_event_created`, `stripe_webhook_events`, and its processed-at index | Those schema effects are present in Production, but no `d1_migrations` record proves that this file was the application path |
| REPOSITORY VERIFIED / Production CURRENT VERIFIED absent / migration UNAPPLIED | `schema.sql` and `migrations/0002_game_progress.sql` define `game_progress` | `game_progress` is absent from Production and Version 5 has no game-data routes; repository source does not prove deployment |

On 2026-10-06 JST, Wrangler 4.135.0 dry-runs against the existing `out` directory read 56 assets for each frontend config. `wrangler.production.json` reported `No bindings found`; `wrangler.test.json` reported only `pomo_db_test` -> `pomo-db-test`. Both exited at `--dry-run` without deployment. The application build was not rerun during this configuration-only validation, and the result does not establish current live Worker settings.

The earlier five-document synchronization itself performed no deployment. The authorized 2026-09-28 Premium release created the Version 5 Stripe API deployment and the now-historical Version 25 frontend deployment. The authorized 2026-10-08 frontend-only release superseded that frontend version without deploying the Test environment, the Stripe API Worker, or any D1 binding or migration.

## 14. Variables / Secrets Status

### Production Stripe API Worker — CURRENT VERIFIED

Values are intentionally not recorded.

| Type | Name | Status |
|---|---|---|
| Variable | `APP_ORIGINS` | `configured=yes` |
| Variable | `APP_URL` | `configured=yes` |
| Variable | `FIREBASE_APP_ID` | `configured=yes` |
| Variable | `FIREBASE_PROJECT_NUMBER` | `configured=yes` |
| Variable | `FIREBASE_WEB_API_KEY` | `configured=yes` |
| Variable | `STRIPE_PRICE_ID_PREMIUM_MONTHLY` | `configured=yes` |
| Secret | `STRIPE_SECRET_KEY` | `secret exists=yes` |
| Secret | `STRIPE_WEBHOOK_SECRET` | `secret exists=yes` |

The Account A test Stripe API Worker reported the same variable and secret names, but its values and Production equivalence were not compared. The Production frontend Worker reported no variables or secrets in Worker settings.

Firebase identifiers or keys that are intentionally public in a client architecture must still be documented only as presence state here. Secret values, debug tokens, private keys, service-account material, and `.env.production` values are never permitted in this document.

## 15. Historical vs Current Information

| Item | Classification | Record |
|---|---|---|
| Account A frontend current deployment and 100% traffic | CURRENT VERIFIED | Version ID `8f1029bf-674d-4822-921a-3e7edf7059d2`; Deployment `3f9f4c5b-6d04-4cff-882a-214f52fad5d3`; candidate `17421b87f74697e256918199e52128c1b4746b56` |
| Account A frontend Version 25 | HISTORICAL | Version ID `26a959d4-dd67-4dcd-ae09-6954ef08a9b6`; superseded by the authorized 2026-10-08 frontend deployment |
| Account B Stripe API Version 5 and 100% traffic | CURRENT VERIFIED | Version ID `c99d3fb0-5b46-4448-987a-7b07da8985b3`; Deployment `1f6ad884-94f3-4361-811a-84682ddda65b` |
| Account A frontend Version 24 | HISTORICAL | Superseded by Version 25 during the authorized 2026-09-28 release |
| Account B Stripe API Version 4 | HISTORICAL | Superseded by Version 5 during the authorized 2026-09-28 release; its cancellation route returned `404 not_found` |
| Stripe Worker -> Production D1 binding | CURRENT VERIFIED | `DB` -> `6a87c217-8355-48d8-972e-32410952df34` |
| Production D1 application table count and inventory | CURRENT VERIFIED | D1 metadata and schema queries identified all seven application tables on `2026-10-04 JST` |
| `users` existence, schema, constraints, foreign keys, and indexes | CURRENT VERIFIED | Directly observed through read-only D1 API queries on `2026-10-04 JST` |
| `users` row count | CURRENT VERIFIED point-in-time observation | 3 rows observed on `2026-10-04 JST`; not a permanent specification value |
| `subscriptions` existence, schema, constraints, foreign keys, and indexes | CURRENT VERIFIED | Directly observed through read-only D1 API queries on `2026-10-04 JST` |
| `subscriptions` row count | CURRENT VERIFIED point-in-time observation | 1 row observed on `2026-10-04 JST`; not a permanent specification value |
| Aggregate current Premium entitlement | CURRENT VERIFIED point-in-time observation | One Premium-marked user and one active/trialing future-period subscription observed on `2026-09-28 JST`; no identity or row data retrieved |
| Aggregate period-end cancellation state | CURRENT VERIFIED point-in-time observation | 0 subscriptions with `cancel_at_period_end = 1` on `2026-09-28 JST` |
| Production `GET /premium` route | CURRENT VERIFIED | Unauthenticated allowed-Origin probe returned `401 login_required` on `2026-09-28 JST` |
| Production `POST /premium/cancel` route | CURRENT VERIFIED | Unauthenticated allowed-Origin probe reached the authentication boundary and returned `401` on `2026-09-28 JST`; no subscription or D1 mutation occurred |
| Production GA4 browser delivery and Realtime | CURRENT VERIFIED | On `2026-10-08 JST`, the user opened `https://pomotm.com` in a real browser and confirmed that Google Analytics Realtime displayed `1 user` for that Production access |
| Repository `/game-data` and `/game-data/claim` routes | REPOSITORY VERIFIED / Production CURRENT VERIFIED absent | Repository source implements them, but the deployed Version 5 source markers and Version 25 frontend assets do not contain the game-data implementation |
| Production `game_progress` table | CURRENT VERIFIED absent | Complete read-only schema inventory on `2026-10-04 JST` did not contain the table; migration remains unapplied |
| `accounts`, `sessions`, `rankings`, `user_items`, and `stripe_webhook_events` | CURRENT VERIFIED | Current table SQL, indexes, foreign keys, and counts were directly re-queried on `2026-10-04 JST` |
| Complete current table inventory | CURRENT VERIFIED | Seven application tables, listed in section 9 |
| Production D1 region `APAC` | HISTORICAL | Previously reported; current API returned no region value |
| Stripe Webhook URL `https://pomo-tm-stripe-api.pomo-tm.workers.dev/webhook` | HISTORICAL | Stripe-side current configuration was not queried |
| Stripe Webhook endpoint ID `we_1UIPyTReeXHjmkuQWcnqpuIp` | HISTORICAL | Stripe-side current configuration was not queried |

Historical observations must never be promoted to CURRENT VERIFIED without a new read-only verification against the authoritative system.

## 16. Known Gaps / NOT VERIFIED

| Item | Status | Reason |
|---|---|---|
| Production D1 actual row data | NOT VERIFIED and intentionally excluded | No row-level data was supplied or recorded |
| Production D1 region | NOT VERIFIED | Current metadata did not provide it |
| D1 migration application history | NOT VERIFIED | No `d1_migrations` table exists; live schema effects do not prove which migration file or procedure produced them |
| D1 `user_version` and `schema_version` | NOT VERIFIED | The read-only D1 API did not return those values |
| R2 bucket inventory in both Accounts | PERMISSION BLOCKED | Read-only API returned 403 |
| Record-level DNS inventory | PERMISSION BLOCKED | Read-only API returned 403 |
| DNS record `proxied` flags | PERMISSION BLOCKED | Read-only API returned 403 |
| DNSSEC API state | PERMISSION BLOCKED | Read-only API returned 403 |
| Explicit Cloudflare Account status field | NOT VERIFIED | Account response did not expose a status field |
| General Account settings beyond the verified Workers account settings | NOT VERIFIED | The attempted general Account settings endpoint was unavailable; no settings are inferred |
| Current Stripe-side Webhook endpoint configuration | NOT VERIFIED | Stripe was not queried during this audit |
| Authenticated end-to-end purchase, Premium UI, and cancellation flow | NOT VERIFIED | No real charge, authenticated browser session, or real subscription cancellation was performed |
| Numeric Dashboard version label for the 2026-10-08 frontend deployment | NOT VERIFIED | Wrangler and the Cloudflare deployment API returned the immutable Version ID and Deployment ID but not the Dashboard's numeric display label |

The Production D1, complete seven-table application inventory, table SQL, indexes, foreign keys, and timestamped aggregate counts are verified to the scope documented in section 9. `game_progress` is verified absent. This schema verification does not establish migration application history, row-level content, region, or the unavailable items above.

## 17. Migration Implications

No target Account is selected by this document.

### If Account A becomes the consolidation target

- Recreate or move the Production Stripe API Worker into Account A through a separately authorized migration.
- Migrate Production D1 schema and data from Account B to a new, verified Account A D1 database.
- Recreate the `DB` binding using the new Database ID.
- Reconfigure variables and secrets without exporting secret values to files or documentation.
- Update the deployed frontend API hostname and verify the built assets.
- Update and verify the Stripe Webhook endpoint only during an authorized Stripe change.
- Define rollback for Worker traffic, D1 consistency, and Stripe event processing.
- Account A already owns the Zone and Custom Domains, so Zone transfer would not be required.

### If Account B becomes the consolidation target

- Decide which `pomo-tm` Worker version is authoritative; the two Accounts currently contain different Workers with the same name.
- Move or recreate the `pomotm.com` Zone, DNS configuration, and Workers Custom Domains in Account B through a separately authorized migration.
- Verify nameservers, TLS certificates, DNSSEC, DNS records, and HTTP behavior before switching traffic.
- Decide whether Account A's test Worker and test D1 also move.
- Production Stripe API and Production D1 already reside in Account B.
- Define rollback for DNS, Custom Domains, frontend version, and TLS issuance.

## 18. Change Management Rules

Any of the following changes must update this document in the same work item and Git change set:

- D1 `CREATE TABLE`, `DROP TABLE`, table addition, or table deletion
- D1 `ALTER TABLE`, `ADD COLUMN`, column rename, column type/default/nullability change, or other row-structure change
- D1 `CREATE INDEX`, `DROP INDEX`, `UNIQUE`, `FOREIGN KEY`, `PRIMARY KEY`, or other constraint change
- D1 migration, seed migration, or data migration
- D1 database replacement, rename, replication, region, or Account change
- Worker D1 binding change
- Production Worker code or configuration change
- Worker version creation, deployment, traffic split, or rollback
- Production API hostname or route change
- Workers Custom Domain change
- Zone, DNS record, nameserver, SSL/TLS, or DNSSEC change
- Stripe Webhook endpoint change
- Production Firebase configuration change
- Production architecture or cross-Account dependency change
- Addition or removal of KV, R2, Queue, Service, or Durable Object dependencies

Applying only a DB migration and failing to update this document is prohibited. The document update must include:

1. The new current state and resource IDs.
2. A new Last Verified date.
3. Evidence and scope of verification.
4. Updated CURRENT VERIFIED, HISTORICAL, NOT VERIFIED, and PERMISSION BLOCKED classifications.
5. An Audit History entry.
6. Migration and rollback implications when applicable.

The inverse is also prohibited: a planned repository schema or unapplied migration must not be documented as live CURRENT VERIFIED state. Production D1 and this canonical record are synchronization targets, but CURRENT VERIFIED is assigned only after the authorized Production change has been applied and the real database has been rechecked with read-only queries.

### Required Production D1 change sequence

For every table, schema, index, constraint, migration, binding, database identity, seed/data migration, or Production row-structure change:

1. Read this canonical record.
2. Inspect the current repository schema and migrations.
3. State whether a Production change is required.
4. Encode the proposed change as a migration.
5. Compare the migration with this record and document the intended difference.
6. Review impact, data safety, dependencies, and rollback before Production application.
7. Apply the Production change only with explicit authorization.
8. Reinspect Production with read-only queries after application.
9. Verify the affected live table inventory, columns, indexes, and constraints.
10. Update this record to CURRENT VERIFIED only for facts proven by the live reinspection.
11. Record row counts only as observation-time values with a date and timezone.
12. Run `git diff --check`.
13. Run typecheck, build, tests, or other validation appropriate to the changed scope.
14. Report the migration's applied or unapplied state, live verification evidence, canonical-document changes, and validation results.

When a table is added or removed, update the table inventory. When a column changes, update the table's column definition. When an index or constraint changes, update the matching index or constraint record. A new table requires synchronized documentation of its inventory entry, columns, indexes, constraints, foreign keys, migration file, application state, and Production verification result. Creating only the migration and omitting these records is prohibited.

## 19. Verification Rules

AI agents and developers working on Production DB or Cloudflare changes must:

1. Read this document before inspecting or changing implementation files.
2. Check the current Git state and preserve unrelated or pre-existing changes.
3. Verify the live environment with read-only operations when the task requires current facts.
4. Keep Cloudflare Account A and Account B credentials and resource IDs separate.
5. Never treat repository configuration, `schema.sql`, migration files, comments, or historical audit notes as proof of current live state.
6. Mark each migration as applied and read-only verified, or unapplied; never infer application from the migration file's presence.
7. Perform only explicitly authorized infrastructure writes.
8. After an authorized D1 write, perform read-only verification before updating live facts to CURRENT VERIFIED.
9. Update this document in the same change set as any DB or infrastructure change.
10. Update table inventory, column definitions, indexes, and constraints whenever their live counterparts change.
11. Preserve the four status classifications and mark unavailable evidence explicitly.
12. Treat row counts as dated observations rather than permanent expected values.
13. Run relevant typecheck, tests, dry-run validation, and `git diff --check` after implementation changes.
14. Compare Git state before and after the task and report every file changed by the task.

Read-only verification must not invoke a webhook POST, send Queue messages, mutate KV/R2, create Worker versions, deploy Workers, change DNS, or execute D1 write SQL.

## 20. Security / Secret Handling

Never place any of the following in this document or another tracked file:

- Cloudflare API Token or token value
- Stripe Secret Key
- Stripe Webhook Secret
- Firebase secret or service-account material
- Access Token, Cookie, password, credential, or private key
- `.env.production` values
- Worker Secret values
- Secret dumps or copied Dashboard output containing sensitive values
- Individual user IDs, personal email addresses, password hashes, session values, or other Production row data

For variables and secrets, record only safe metadata such as the name and `configured=yes` or `secret exists=yes`. Schema column names such as `password_hash` may be recorded as structural facts, but values must never be recorded. Aggregate row counts may be recorded only as dated observations and must not include row-level identifiers or content. Do not copy response fields containing values into terminal output, reports, patches, commits, issues, or chat transcripts.

## 21. Git / Repository Rules

- This canonical Markdown file contains no secret values and must remain Git-managed.
- `.env.production`, API tokens, credentials, private keys, Stripe secrets, Cloudflare tokens, and secret dumps must never be committed.
- `.gitignore` must continue to exclude `.env.production` and other local secret files.
- Do not remove, restore, reformat, or overwrite unrelated working-tree changes.
- Before and after infrastructure work, run:

```text
git status --short
git diff --stat
git rev-parse HEAD
git diff --check
```

- Review staged and unstaged diffs for accidentally included secret values before commit.
- Do not commit generated build output, local Wrangler state, or copied Cloudflare/Stripe credential material.

## 22. Audit History

| Date | Type | Result | Summary |
|---|---|---|---|
| `2026-09-27 JST` | Cloudflare Account A/B read-only audit | PARTIAL PASS | Verified Accounts, Workers, current versions/deployments, traffic, Worker settings, D1 identities and bindings, total D1 table count, Zone, Custom Domains, storage counts, and deployed frontend API reference. D1 schema details, R2 inventory, record-level DNS, DNSSEC API state, and Stripe-side Webhook configuration remained unverified or permission blocked. No infrastructure or data writes were performed. |
| `2026-09-27 JST` | Canonical record creation | Documentation only | Created this canonical record, added the repository agent rule, linked the Stripe Worker documentation, and added `.env.production` to `.gitignore`. No application logic or live infrastructure was changed. |
| `2026-09-27 JST` | Premium completion implementation | Code only; not deployed | Completed the repository implementation for period-end Premium cancellation, authoritative Premium-state synchronization, Premium ad/AdSense suppression, and the ad-free Focus-to-Bonus-Break path. No Worker version was created, no Cloudflare or Stripe setting was changed, and live Production remains at the CURRENT VERIFIED versions above until a separately authorized deployment. No D1 schema, migration, database, or binding change was made. |
| `2026-09-27 JST` | Production D1 current-state synchronization | Documentation only | Recorded the user-supplied Cloudflare Dashboard read-only results for `users` and `subscriptions`: current columns, nullability, defaults, primary-key flags, indexes, and timestamped aggregate row counts. Kept the other five historically observed table names and the complete current table inventory outside CURRENT VERIFIED. Strengthened the mandatory D1 migration, live verification, and canonical synchronization workflow. No Production write or deployment was performed. |
| `2026-09-28 JST` | Five-document canonical synchronization | Documentation only | Reconciled the canonical documents with current repository source and configuration. Recorded the root Wrangler test-binding drift and kept local Premium cancellation behavior separate from verified Version 4. No new Production verification, infrastructure write, D1 query/write, deployment, or external-service change was performed. |
| `2026-09-28 JST` | Premium Production implementation investigation and deployment attempt | PARTIAL / PERMISSION BLOCKED | Reverified frontend Version 24 and Stripe API Version 4 at 100% traffic. Public frontend assets contained no cancellation marker; `GET /premium` rejected missing authentication with 401 while `POST /premium/cancel` returned 404. Aggregate-only D1 SELECT observed 3 users, 1 current Premium user, 1 current entitled subscription, and 0 scheduled cancellations. Typecheck, build, and both Worker dry-runs passed; repository lint remained blocked by the existing ESLint 10 / eslint-plugin-react incompatibility. Account B rejected Worker Version creation, so no backend or frontend deployment was completed and both Production deployments remained unchanged. |
| `2026-09-28 JST` | Premium Production release | PASS within release scope | Account B permission was available. Deployed Stripe API Version 5 first, verified Deployment `1f6ad884-94f3-4361-811a-84682ddda65b` at 100%, retained `DB` -> `pomo-db` and both secrets, and confirmed `/premium/cancel` now returns an unauthenticated 401 instead of 404. Then deployed frontend Version 25, verified Deployment `211d7179-7dc3-4f53-b93d-3517392e0dec` at 100%, no Worker bindings, both Custom Domains, HTTP 200, and the Premium/cancellation markers in public assets. No D1, Stripe account, Firebase, DNS, Custom Domain, secret, or environment-variable value change was made; authenticated purchase/cancellation E2E remains NOT VERIFIED. |
| `2026-09-28 JST` | Guest-to-account game-data repository implementation | Code/schema proposal only; not deployed | Added repository migration `0002_game_progress.sql`, authenticated game-data API/client code, UID-separated local cache, insert-only Guest claim, revision-protected saves, and explicit user choice when Guest and D1 data coexist. Production `game_progress` and endpoints remain NOT VERIFIED because no D1 write, migration application, Worker deploy, frontend deploy, or Production probe was performed. |
| `2026-10-04 JST` | Cloudflare two-Account read-only audit and canonical synchronization | PARTIAL PASS / documentation only | Reverified both Accounts, all four Workers, current Version 25 and Version 5 deployments at 100% traffic, bindings, Custom Domains, KV and Queue inventories, deployed source markers, and the Account B Production D1. Direct read-only `SELECT` and `PRAGMA` established the complete seven-table Production schema, indexes, foreign keys, timestamped counts, and the absence of `game_progress`; Version 5 and Version 25 also lacked game-data deployment markers. R2, record-level DNS, DNSSEC, region, migration history, D1 version pragmas, Stripe-side Webhook state, and authenticated E2E remained PERMISSION BLOCKED or NOT VERIFIED. Updated only canonical documentation; no Cloudflare, D1, Stripe, Firebase, DNS, secret, environment, application code, schema, migration, or deployment write was performed. |
| `2026-10-06 JST` | Frontend Production/Test deploy configuration separation | Repository configuration only; not deployed | Replaced the ambiguous root frontend Wrangler input with explicit `wrangler.production.json` and `wrangler.test.json`. Production targets `pomo-tm`, `./out`, both Custom Domains, and no bindings; Test uses a distinct Worker name, workers.dev, no Production domains, and only the test D1 binding. Updated npm scripts and canonical instructions, then validated both configs with Wrangler dry-run. No Worker version, deployment, traffic, binding, D1, DNS, secret, or other Production resource was changed; current live alignment remains NOT VERIFIED. |
| `2026-10-08 JST` | GA4 and repository-source-aligned frontend Production deployment | PASS within frontend scope | Built candidate `17421b87f74697e256918199e52128c1b4746b56` in a clean worktree with the Production GA4 Measurement ID, verified four static HTML outputs, Premium cancellation markers, zero custom GA4 events, and absence of game-data markers, then deployed only `./out` through `wrangler.production.json`. Created Version ID `8f1029bf-674d-4822-921a-3e7edf7059d2` and Deployment `3f9f4c5b-6d04-4cff-882a-214f52fad5d3` at 100% traffic. Both Custom Domains returned HTTP 200; the deployed frontend had no D1 or other service binding. The user then opened `https://pomotm.com` in a real browser and confirmed `1 user` in Google Analytics Realtime, directly verifying browser delivery and Realtime receipt for that Production visit. No D1 migration/write, Stripe/Firebase operation, DNS or Custom Domain change, secret change, API Worker deploy, or game-data deployment was performed. Authenticated Premium cancellation E2E remains NOT VERIFIED. |
| `2026-10-14 JST` | AdSense display-boundary hardening | Repository implementation only; not deployed | Moved the AdSense loader out of the Root Layout and limited it to the home route with `afterInteractive`; removed the unused Desktop/Mobile empty placeholders and their 30-second refresh state. Privacy, Terms, and 404 static routes are intended not to load the AdSense library. No manual ad unit, slot, or `adsbygoogle.push` was added. Same-URL modal states cannot guarantee Auto Ads exclusion after the home loader has run; AdSense console settings and live Production ad delivery remain NOT VERIFIED. No deployment, Cloudflare/D1/Stripe/Firebase/DNS write, secret change, or Production resource change was performed. |
| `2026-10-16 JST` | Canonical record recovery after local overwrite | Documentation recovery only; no live audit | Reconstructed the last known main-worktree record from exact prior session output, cross-checked it against commit `7a9adc0`, current repository configuration, schema, migrations, and the other canonical documents, and retained all Production claims at their dated verification scope. No Production query, deployment, Cloudflare/D1/Stripe/Firebase/DNS/AdSense operation, secret access, or repository change outside this file was performed. |
| `2026-10-22 JST` | API Worker Account pinning | Repository configuration only; not deployed | Explicitly pinned the Production API Worker to Account B and `env.test` to Account A, separated Production and Test API dry-run commands, and documented the Account B-only authentication procedure. Local Wrangler configuration validation and dry-runs do not establish deployed state. No Worker deploy, D1 query/write/migration, binding, DNS, secret, or other Production resource change was performed. |
