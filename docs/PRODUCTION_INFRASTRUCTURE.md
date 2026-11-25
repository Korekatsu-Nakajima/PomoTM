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
| Latest Production re-verification | `2026-11-25 JST` for the approved frontend-only release and read-only frontend/API deployment, binding, route, served-asset, and fresh-profile Chrome two-tab verification |
| Base Account A/B inventory audit | `2026-10-04 JST` |
| Cloudflare timestamps | UTC |
| Audit mode | Clean committed HEAD `658b19ef91200a4d31d9eca8b6b741e642561110`, explicit Account A frontend Production config/profile, build and dry-run, one frontend deployment, followed by read-only Version, deployment, binding, route, served-asset, backend-invariance, and fresh Guest Chrome verification |
| Successful Cloudflare write operations during latest audit | 1 deployment: Account A frontend only |
| D1 write operations | 0 |
| DNS, Custom Domain, Stripe, Firebase, or Secret changes | 0 |
| Overall result | `PASS` within frontend deployment and fresh Guest verification scope: the new frontend Version reached 100% traffic with no bindings, the Account B API deployment remained unchanged, public routes and all 15 discovered JavaScript/CSS assets returned the expected status/content type, and Production API, Japanese/English, multi-tab transfer, and scrollbar markers were served. Chrome 158 verified Waiting UI, cancel, explicit transfer, one writer, and running-timer continuity with no captured console/runtime/network error or renderer crash. Authenticated account/revision transfer, Premium/Boost transfer, forced renderer-crash recovery, and existing-user hydration remain NOT VERIFIED. |

Repository／Documentation consistency audit (`2026-11-24 JST`): committed HEAD `5c7292225cdc23a3f28edda34bd45f265a48b872`, the preserved uncommitted application changes, repository configs, schema, migrations, API contracts, and all six tracked Markdown files were inspected locally. No Cloudflare, D1, Stripe, Firebase, DNS, or deployed-asset query was performed. No live classification was promoted or refreshed by this audit; every CURRENT VERIFIED statement below retains its dated `2026-11-20 JST` or earlier evidence scope, and the deployed state after that evidence is NOT VERIFIED.

The approved 2026-11-25 frontend-only release used clean committed HEAD `658b19ef91200a4d31d9eca8b6b741e642561110`, Wrangler 4.135.0, explicit profile `account-a`, and `wrangler.production.json`. Typecheck, ESLint with the existing 16 warnings and no errors, all 145 tests, a freshly generated static Production build, and the final frontend dry-run passed. Frontend Version `52c7e9d1-b344-4964-b647-be30b26f6b56` (Deployment `586cdac7-6235-46bf-9e7b-a01b8bee6cab`, `2026-11-25T03:15:35.116289Z`) reached 100% traffic with no bindings. Both Custom Domains and Home, Study, Privacy, Terms, manifest, and static 404 output passed HTTP verification; all 15 JavaScript/CSS assets discovered across public routes returned 200 with JavaScript/CSS content types. Served assets contained the Production API host, Japanese/English localization, safe multi-tab transfer, and dark/light scrollbar markers. A fresh Guest Chrome 158 profile verified the Waiting UI, cancel without writer change, explicit transfer, exactly one writer, and a running timer continuing `24:59 -> 24:57 -> 24:56`; captured console errors, runtime exceptions, failed requests, API requests, and renderer crashes were all zero. This Guest test did not use authenticated Production data or D1. Forced renderer-crash recovery, authenticated owner/revision transfer, Premium/Boost transfer, and existing-user hydration remain NOT VERIFIED. Account B API Version `7832c2c9-50cf-4eb8-a30c-4c61e06b0491` and Deployment `16d01cca-cb45-48a2-b5ff-efc3065ffc27` remained unchanged at 100% traffic with the same `DB` binding and binding names. No backend deployment, D1 write/migration/schema change, authenticated user-data operation, Stripe/Firebase/DNS/Custom Domain/binding/secret change, or rollback occurred. Rollback candidate for the frontend is historical Version `5fd382a5-18da-4322-a794-4d0d61fdf924` and requires separate write authorization.

The approved 2026-11-24 frontend-only release used clean committed HEAD `2bdb6a33169fc083607f6359ad0b2c21ddcb5452`, Wrangler 4.135.0, explicit profile `account-a`, and `wrangler.production.json`. Typecheck, ESLint with the existing 16 warnings and no errors, all 120 tests, static Production build, and the final frontend dry-run passed. Frontend Version `5fd382a5-18da-4322-a794-4d0d61fdf924` (Deployment `b49bbfdb-5495-4e0f-a952-a5ccdbb19ebb`) reached 100% traffic with no bindings. Both Custom Domains and Home, Study, Privacy, Terms, and manifest routes returned 200; all 15 JavaScript/CSS assets discovered from Home and Study returned 200, and served assets contained the Production API host plus Japanese and English markers. Account B API Version `7832c2c9-50cf-4eb8-a30c-4c61e06b0491` and Deployment `16d01cca-cb45-48a2-b5ff-efc3065ffc27` remained unchanged at 100% traffic. Read-only D1 metadata and schema queries reconfirmed the nine application tables, `users.study_time_zone`, `focus_sessions`, its Focus columns, composite primary key, CHECK constraints, cascade foreign key, and index order with `rows_written=0` and `changed_db=false`; `d1_migrations` remains absent. No backend deployment, D1 write/migration/schema change, authenticated user-data operation, Stripe/Firebase/DNS/Custom Domain/binding/secret change, or rollback occurred. Authenticated Study/Premium, browser-console inspection, and interactive browser E2E remain NOT VERIFIED.

On 2026-11-17 JST, the `account-b` profile, Account B config pin, Production D1 name and ID, eight-table preflight inventory, `users(id)` parent key, and complete absence of `users.study_time_zone`, `focus_sessions`, the Study index, and `d1_migrations` were verified before the authorized write. Migration 0003 added only the nullable column, table, and index. Postflight read-only queries verified the complete nine-table inventory, table SQL, all columns, composite primary key, both CHECK constraints, cascade foreign key, and index column order. Aggregate counts for existing users and Premium-related data matched before and after; no row-level values, personal identifiers, or secret values were retrieved.

The current Account B API deployment is Version ID `7832c2c9-50cf-4eb8-a30c-4c61e06b0491` at 100% traffic. The current Account A frontend deployment is Version ID `52c7e9d1-b344-4964-b647-be30b26f6b56` at 100% traffic. The 2026-11-25 release changed only the Account A frontend and did not change the Account B API deployment, D1 data or schema, bindings, DNS, Custom Domains, Stripe, Firebase, secrets, or persistent environment variables.

The 2026-11-17 ブーストモード frontend release used clean committed HEAD `845d132ba614aa7e5a0c5051dbbb32ed7f874136`, Wrangler 4.135.0, `wrangler.production.json`, and profile `account-a`. Typecheck, ESLint with the existing 16 warnings and no errors, six targeted Boost tests, all 80 tests, static Production build, and explicit Production dry-run passed. Postflight confirmed the new Version at 100% traffic, HTTP 200 for both Custom Domains and public routes, the new one-second Boost supply marker, absence of the superseded decorative-carrier marker and Test marker, the Production API reference, Premium OPTIONS 204, and error-free headless Home/Study DOM loads. A byte comparison found only Cloudflare Browser Insights beacon injection plus one line break at the edge; after excluding those edge additions, the Home artifact matched the local build. Authenticated Premium entitlement, hydration, tomato supply, Boost OFF, and UFO interaction remain NOT VERIFIED because no Production Premium account operation was performed.

The 2026-11-19 Premium enhancement release used clean committed HEAD `6129fcf3fbe564fc9e78b9beb04acf19dde1592e`, Wrangler 4.135.0, explicit profiles `account-b` and `account-a`, and the pinned Production configs. Typecheck, ESLint with the existing 16 warnings and no errors, all 88 tests, static Production build, and both Production dry-runs passed. API Version `29db8179-0ad9-4a8f-9ed9-1464f61caeef` (Deployment `9000688f-5ede-4aae-84a3-82e03cf6fbdd`) was deployed first and verified at 100% traffic with `DB` -> Production D1 and both Secret binding names retained; an unauthenticated allowed-Origin Study GET returned 401. Frontend Version `2facafd0-24d2-4f1e-a529-32a6ac4f2740` (Deployment `bef1446e-bd3a-4531-9d2e-a90dd02a9058`) was then verified at 100% traffic with no bindings. Both Custom Domains and Home, Study, Privacy, Terms, and manifest routes returned 200. Served assets contained Advanced Insights, Timer Preset, Japanese/English, and Production API markers, omitted the unsupported ad-free and Test D1 markers. No D1 query/write/migration/schema change, authenticated user-data operation, Stripe/Firebase/DNS/Custom Domain/binding/secret change, or rollback occurred. Authenticated Premium and interactive browser E2E remain NOT VERIFIED.

The 2026-11-20 backward-compatibility release used committed HEAD `7d965a72a5b0ffd8125c1d9ac5b7b4f3f3439e0e` plus the reviewed, intentionally uncommitted compatibility patch and Wrangler 4.135.0 with explicit profiles and pinned Production configs. The exact Migration 0003 content matched applied commit `54e112898413003219ddf2cfdc6fb2aee6201773` and SHA-256 `93D6B130DCC3FE37F66E60EF738DD82714F7AB1118EF9FA34429002F78739C3F`. Typecheck, ESLint with the existing 16 warnings and no errors, all 106 tests, static Production build, and both dry-runs passed. Read-only D1 preflight and postflight confirmed `focus_sessions`, `focus_duration_seconds`, both CHECK constraints, the composite primary key, cascade foreign key, and index order; each query reported zero rows written and `changed_db=false`. API Version `7832c2c9-50cf-4eb8-a30c-4c61e06b0491` (Deployment `16d01cca-cb45-48a2-b5ff-efc3065ffc27`) was deployed first, reached 100% traffic, retained Production D1 and both Secret binding names, and returned 401 for unauthenticated allowed-Origin Study and Premium GET requests. Frontend Version `0ee200de-3d6b-4146-a3ab-df935dca92f7` (Deployment `4df6e958-785c-48e9-b15e-4609c3728d9c`) then reached 100% traffic with no bindings; both Custom Domains and Home, Study, Privacy, Terms, and manifest routes returned 200. Served assets contained the Production API host, stable Focus API/storage markers, and Japanese/English localization markers, and did not contain the invalid `Pomo_sessions` marker. No D1 write/migration/schema change, authenticated user-data operation, Stripe/Firebase/DNS/Custom Domain/binding/secret change, or rollback occurred. Authenticated Study/Premium and interactive browser E2E remain NOT VERIFIED.

The 2026-10-22 migration used Wrangler 4.135.0 with active profile `account-b`, the Account B-pinned API config, and SHA-256 `C67375AE26144902EED7902951E4EE81A20210F6A7C7743D99054E592BA8A089`. Wrangler processed one query successfully and reported `changes=1` and `num_tables=8`. The later Worker deployments retained the verified D1 and Secret binding names and made no additional D1, DNS, Custom Domain, Stripe, Firebase, secret, or environment-variable value change.

The 2026-11-17 migration used Wrangler 4.135.0 with active profile `account-b`, explicit top-level Production environment, the Account B-pinned API config, and SHA-256 `93D6B130DCC3FE37F66E60EF738DD82714F7AB1118EF9FA34429002F78739C3F`. Wrangler processed three schema queries successfully and reported `num_tables=9`. The SQL contains no data DML. No Worker/frontend deploy, binding, DNS, Custom Domain, Stripe, Firebase, secret, token, or persistent environment-variable change accompanied it.

Recovery verification (`2026-10-16 JST`): **HISTORICAL evidence review only**. No live Cloudflare, D1, Stripe, Firebase, DNS, or AdSense query was performed during this recovery. Every `CURRENT VERIFIED` entry below retains its dated audit meaning as defined in section 1; none was reverified or promoted by this recovery, and the live state as of the recovery date is **NOT VERIFIED**.

Repository-only Study Progress update (`2026-11-06 JST`): `schema.sql` and unapplied `migrations/0003_study_progress.sql` proposed nullable `users.study_time_zone`, a ninth application table `focus_sessions`, its composite primary key and user/completion-time index, plus corresponding Study API/frontend code. No live query, D1 migration/write, Worker/frontend deploy, binding, Cloudflare, Stripe, Firebase, DNS, Custom Domain, secret, or environment-variable change was performed. The verified Production inventory remained the eight tables and Version 6／28 deployments recorded below; all Study Production state was **NOT VERIFIED / NOT DEPLOYED** until the later release.

Repository-only data-safety gate (`2026-11-06 JST`): the frontend repository now requires explicit Guest Study import confirmation, persists an owner-hash-bound recovery transaction with a resumable 100-session cursor, stops on Firebase UID change, protects Guest game snapshots before Account Data replacement, and serializes browser writes with Web Locks plus an expiring localStorage lease fallback. Firebase provider collision handling links Google only after reauthentication to the existing email/password user and verifies that the Firebase UID is unchanged; it does not merge users by email. Local typecheck, 53 Node tests, ESLint, static frontend build, frontend Wrangler Production-config dry-run, and API Worker Wrangler dry-run completed without deploying or changing live state. At that work item's verification point, Migration `0003` was unchanged, unapplied, ledger-dependent, and Production schema/application status was **NOT VERIFIED / NOT DEPLOYED**; the later application is recorded below.

Repository-only critical data-integrity remediation (`2026-11-09 JST`): the work item added an owner-bound durable Pomo pending journal before asynchronous locking, an application-wide Firebase provider-link hydration gate, Web Locks-only protected mutation with fail-closed behavior when unavailable, exact authenticated-UID D1 receipt verification for every Study POST batch, and an owner-bound single-key canonical Game snapshot committed before compatibility mirrors. Existing game keys and D1 schema/migrations remained unchanged in that work item. At that verification point the source was not deployed; the later 2026-11-17 backend-first release is recorded below. Authenticated Production E2E remains **NOT VERIFIED**.

Authorized Study Progress release (`2026-11-17 JST`): Migration 0003 and the backend-first API/frontend deployment were **PRODUCTION CURRENT VERIFIED** on that audit date. The live schema contained `users.study_time_zone`, `focus_sessions`, its composite PK, both CHECK constraints, cascade FK, and `(user_id, completed_at)` index. The API exposed Study routes with the expected unauthenticated 401 boundary, and the frontend exposed `/study`. Authenticated Study synchronization E2E remains **NOT VERIFIED**.

Authorized Premium enhancement release (`2026-11-19 JST`): Pomo insights, the backward-compatible date-and-local-hour Study aggregate, runtime-only ユニークタイマー, and the corrected Premium product card are now deployed in the CURRENT VERIFIED API and frontend Versions above. Deployment, binding, public-route, authentication-boundary, and static marker postflight passed. Authenticated Premium and interactive browser runtime behavior remain **NOT VERIFIED**.

Authorized Focus/Pomo compatibility release (`2026-11-20 JST`): user-facing Pomo/localization behavior remains deployed, while stable Production database, JSON API, and browser-storage identifiers are restored at the CURRENT VERIFIED API and frontend Versions above. Migration 0003 was restored in the repository to its applied immutable bytes but was not rerun. Live schema, bindings, unauthenticated boundaries, public routes, and served compatibility markers passed read-only postflight. Authenticated Study/Premium, existing-user browser-data hydration, and interactive game behavior remain **NOT VERIFIED**.

## 3. Production Architecture Overview

The currently verified Production request and data path is:

```text
pomotm.com / www.pomotm.com
    |
    | Workers Custom Domain (Account A)
    v
Account A / Worker: pomo-tm
Version ID 52c7e9d1-b344-4964-b647-be30b26f6b56 / 100% traffic / Static Assets
    |
    | The deployed JavaScript references the Production API hostname
    v
Account B / Worker: pomo-tm-stripe-api
Version ID 7832c2c9-50cf-4eb8-a30c-4c61e06b0491 / 100% traffic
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

The test D1 has the same original seven application-table names and schema structure recorded for Production on 2026-10-04 JST, but unlike current Production it does not have `game_progress`. Its 2026-10-04 JST aggregate counts were `users=2`, `accounts=0`, `sessions=0`, `rankings=0`, `user_items=0`, `subscriptions=1`, and `stripe_webhook_events=10`. These are dated test observations, not Production facts or permanent expected values.

## 6. Account B Resources

### CURRENT VERIFIED

| Resource type | Resource | Current state |
|---|---|---|
| Worker | `pomo-tm-stripe-api` | Production Stripe API Worker; current immutable Version ID in section 8; 100% traffic |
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
| Current version sequence | NOT VERIFIED; Version ID below is authoritative |
| Version ID | `52c7e9d1-b344-4964-b647-be30b26f6b56` |
| Current Deployment ID | `586cdac7-6235-46bf-9e7b-a01b8bee6cab` |
| Deployment timestamp | `2026-11-25T03:15:35.116289Z` |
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

The current 2026-11-25 frontend returned HTTP 200 on both Custom Domains and on `/study`, `/privacy`, `/terms`, and the manifest; the generated `/404.html` returned 200 while an unknown route returned 404. All 15 JavaScript/CSS assets discovered across public routes returned 200 with expected content types. Served assets contained the Production API host, Japanese/English, multi-tab transfer, and dark/light scrollbar markers. Fresh Guest Chrome verified Waiting UI, cancel, explicit transfer, one writer, running-timer continuity, and zero captured console/runtime/network errors. Authenticated account/revision transfer, Premium/Boost transfer, forced renderer-crash recovery, and existing-user browser-data hydration remain NOT VERIFIED.

The immediately preceding Version ID `0ee200de-3d6b-4146-a3ab-df935dca92f7` is HISTORICAL and remains the 2026-11-20 Focus/Pomo compatibility frontend artifact. Version ID `2facafd0-24d2-4f1e-a529-32a6ac4f2740` is the earlier 2026-11-19 Premium enhancement artifact. Version ID `538541d6-a351-4ee4-968b-b505010ee136` is the earlier verified ブーストモード artifact, Version ID `5a94d98f-784c-4d8f-b021-8fbaa912f64b` is the earlier Study Progress artifact, and Version ID `514e87c5-a434-42d6-8c9c-2c57e7e47738` was immediately superseded after its first post-release Privacy wording became stale.

After the 2026-10-08 deployment, the user opened `https://pomotm.com` in a real browser and observed `1 user` in Google Analytics Realtime. That remains HISTORICAL evidence for the superseded frontend artifact. The current artifact contains the configured Measurement ID, but GA4 Realtime receipt for this version is NOT VERIFIED.

## 8. Production Stripe API Worker

### CURRENT VERIFIED

| Field | Value |
|---|---|
| Account | Account B |
| Worker | `pomo-tm-stripe-api` |
| Current version sequence | NOT VERIFIED; Version ID below is authoritative |
| Version ID | `7832c2c9-50cf-4eb8-a30c-4c61e06b0491` |
| Current Deployment ID | `16d01cca-cb45-48a2-b5ff-efc3065ffc27` |
| Deployment timestamp | `2026-11-20T06:29:50.053266Z` |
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

The 2026-11-20 API artifact was deployed after release validation and verified at 100% traffic. Its live bindings retained `DB` -> Production D1 ID `6a87c217-8355-48d8-972e-32410952df34`, all configured plain-text binding names, and both Secret binding names without exposing values. Allowed-Origin unauthenticated `GET /study-progress` and `GET /premium` returned 401 before D1 or subscription processing. No authenticated data, cancellation, purchase, subscription mutation, D1 write, or log tail was attempted.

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
| Total application table count reported by D1 execution metadata | 9, observed `2026-11-17 JST` |
| File size observed during audit | 151552 bytes on `2026-11-17 JST` |
| Region | `APAC`, CURRENT VERIFIED on `2026-11-17 JST` |
| Explicit operational status field | NOT VERIFIED; current metadata did not return one |
| Schema verification timestamp | `2026-11-17 JST` for the complete table inventory and `users`; `2026-11-20 JST` zero-write re-verification for `focus_sessions` and its index; other existing-table structural details retain their earlier verification dates |

The database's existence, identity, binding, replication mode, complete application table-name inventory, affected table SQL, explicit and SQLite-generated indexes, and foreign keys are CURRENT VERIFIED to the dates stated above. The Cloudflare-internal `_cf_KV` table is not counted as one of the nine application tables and is not a Cloudflare KV namespace.

### Current table inventory

| Table or inventory scope | Status | Observed row count | Verification date |
|---|---|---:|---|
| `users` | CURRENT VERIFIED; Study column postflight verified | 3 | `2026-11-17 JST` |
| `accounts` | CURRENT VERIFIED | 0 | `2026-10-04 JST` |
| `sessions` | CURRENT VERIFIED | 0 | `2026-10-04 JST` |
| `rankings` | CURRENT VERIFIED | 0 | `2026-10-04 JST` |
| `user_items` | CURRENT VERIFIED | 0 | `2026-10-04 JST` |
| `subscriptions` | CURRENT VERIFIED | 1 | `2026-11-17 JST` |
| `stripe_webhook_events` | CURRENT VERIFIED | 7 | `2026-11-17 JST` |
| `game_progress` | CURRENT VERIFIED present; migration applied and read-only verified | 1 | `2026-11-17 JST` |
| `focus_sessions` | CURRENT VERIFIED present; migration applied historically and schema reverified read-only with zero writes | 0 historical observation only | `2026-11-20 JST` schema; row count not requeried |
| Complete Production application table inventory | CURRENT VERIFIED | 9 tables | `2026-11-17 JST` |

The row counts are point-in-time READ-ONLY observations, not schema guarantees or expected permanent values. They can change through normal Production activity and must always be recorded with an observation timestamp.

The 2026-09-28 aggregate-only SELECT additionally observed one `users` row currently marked Premium, one `subscriptions` row with `active` or `trialing` status and a future `current_period_end`, and zero rows with `cancel_at_period_end = 1`. These are dated aggregate observations, not proof of an end-to-end browser purchase or cancellation flow, and no individual record was retrieved.

The 2026-11-17 preflight and postflight aggregate-only SELECTs both observed 3 users, a Premium-flag total of 1, one non-null `premium_until`, 1 subscription, and 7 processed Webhook events. Postflight also observed zero non-null `study_time_zone` values and zero `focus_sessions` rows. The matching before/after aggregates, `PRAGMA quick_check = ok`, empty `PRAGMA foreign_key_check`, and schema-only migration SQL provide the scoped evidence that existing data was not unnecessarily changed; they are not row-level content verification.

### Applied game-data schema and application deployment

`schema.sql` and `migrations/0002_game_progress.sql` define `game_progress` with one row per authenticated Firebase UID, a versioned JSON snapshot, an optimistic-lock revision, timestamps, and an `ON DELETE CASCADE` foreign key to `users(id)`. The exact migration file, SHA-256 `C67375AE26144902EED7902951E4EE81A20210F6A7C7743D99054E592BA8A089`, was applied to Production on `2026-10-22 JST` and its live schema was reverified read-only. This is **REPOSITORY VERIFIED / PRODUCTION CURRENT VERIFIED PRESENT / MIGRATION EXECUTION VERIFIED**.

Production has no `d1_migrations` table, so a durable D1-maintained application history remains **NOT VERIFIED** even though this execution and its postflight schema effects were directly observed. Production API Version 6 and frontend Version 28 were subsequently deployed in backend-first order on 2026-10-22 JST and reverified read-only. The endpoints and client synchronization UI are now deployed, but authenticated save/restore/conflict E2E remains NOT VERIFIED. Database rollback would require a separately authorized destructive `DROP TABLE`; none was performed.

### Applied Study Progress schema and application — PRODUCTION CURRENT VERIFIED

`migrations/0003_study_progress.sql` applied two additive changes on `2026-11-17 JST`:

1. nullable `users.study_time_zone TEXT` for an account-pinned IANA zone;
2. `focus_sessions` with `user_id`, `session_id`, UTC `completed_at`, fixed 1,500-second duration, `completed` status, creation timestamp, composite primary key `(user_id, session_id)`, `users(id) ON DELETE CASCADE`, and index `(user_id, completed_at)`.

The migration preserves existing rows because the new `users` column is nullable and the new table is additive. The composite key makes Guest import and network retry append-only and idempotent. Read-only postflight confirmed the following live definition:

| cid | Column | Type | NOT NULL | Default | Primary key position |
|---:|---|---|---:|---|---:|
| 0 | `user_id` | `TEXT` | yes | `NULL` | 1 |
| 1 | `session_id` | `TEXT` | yes | `NULL` | 2 |
| 2 | `completed_at` | `TEXT` | yes | `NULL` | 0 |
| 3 | `focus_duration_seconds` | `INTEGER` | yes | `NULL` | 0 |
| 4 | `completion_status` | `TEXT` | yes | `NULL` | 0 |
| 5 | `created_at` | `TEXT` | yes | `CURRENT_TIMESTAMP` | 0 |

The 2026-11-17 live constraints were `CHECK (focus_duration_seconds = 1500)`, `CHECK (completion_status = 'completed')`, composite primary key `(user_id, session_id)`, and `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`. Index `idx_focus_sessions_user_completed_at` was non-unique on `(user_id, completed_at)`. `users.study_time_zone` was observed as nullable `TEXT` with no default.

Production still has no `d1_migrations` table, so durable D1-maintained application history remains **NOT VERIFIED** even though this exact file execution and its schema effects were observed. A current Time Travel bookmark was retrieved before application, and Cloudflare Time Travel provides point-in-time recovery; any restore is destructive and requires separate authorization. Normal application rollback should leave the additive schema unused rather than drop the table or column. The Study API Worker and frontend were deployed later on 2026-11-17 in backend-first order; authenticated E2E remains NOT VERIFIED.

### `game_progress` — CURRENT VERIFIED

Source: read-only Cloudflare D1 `sqlite_schema`, `PRAGMA table_info`, `PRAGMA foreign_key_list`, and `PRAGMA index_list` queries on `2026-10-22 JST` after the authorized migration.

| cid | Column | Type | NOT NULL | Default | Primary key |
|---:|---|---|---:|---|---:|
| 0 | `user_id` | `TEXT` | yes | `NULL` | yes |
| 1 | `schema_version` | `INTEGER` | yes | `1` | no |
| 2 | `data_json` | `TEXT` | yes | `NULL` | no |
| 3 | `revision` | `INTEGER` | yes | `1` | no |
| 4 | `created_at` | `TEXT` | yes | `CURRENT_TIMESTAMP` | no |
| 5 | `updated_at` | `TEXT` | yes | `CURRENT_TIMESTAMP` | no |

Current indexes:

| Index | SQL | Classification |
|---|---|---|
| `sqlite_autoindex_game_progress_1` | `NULL` | CURRENT VERIFIED; unique primary-key autoindex |

The full live `CREATE TABLE` SQL verifies `CHECK (schema_version = 1)` and `CHECK (revision >= 1)`. `PRAGMA foreign_key_list` verifies `user_id` -> `users(id)` with `ON DELETE CASCADE` and `ON UPDATE NO ACTION`.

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

The verified SQL for these five tables, `users`, and `subscriptions` matches the corresponding original seven-table portion of the current repository `schema.sql`; the separately verified `game_progress` SQL matches the eighth table definition. The 2026-10-22 Wrangler execution establishes the observed application event for `0002_game_progress.sql`, but Production has no `d1_migrations` table and D1-maintained migration history remains NOT VERIFIED. D1 `user_version` / `schema_version` were not obtained.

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
- D1 execution metadata and read-only schema queries reported nine application tables on `2026-11-17 JST`.
- Replication is disabled.
- The complete application inventory verified on 2026-11-17 is `users`, `accounts`, `sessions`, `rankings`, `user_items`, `subscriptions`, `stripe_webhook_events`, `game_progress`, and `focus_sessions`.
- Full `CREATE TABLE` SQL, explicit indexes, SQLite-generated indexes, foreign keys, and documented constraints for all nine tables were directly observed read-only across the dated audits.
- Timestamped aggregate counts are recorded in section 9 and are not permanent schema facts.
- `migrations/0002_game_progress.sql` was applied on `2026-10-22 JST`; the resulting `game_progress` table and constraints are CURRENT VERIFIED.
- `migrations/0003_study_progress.sql` was applied on `2026-11-17 JST`; the resulting `users.study_time_zone`, `focus_sessions`, constraints, and index were directly verified on that date.
- The detailed verified schemas and index definitions are recorded in section 9.

### NOT VERIFIED

- Current Production row data; intentionally neither queried nor documented
- D1 migration application history; no `d1_migrations` table exists
- D1 `user_version` and `schema_version`; the read-only API did not return them

The latest schema synchronization applied one explicitly authorized D1 schema migration on `2026-11-17 JST`, then used only read-only `SELECT` and allowed `PRAGMA` queries for postflight verification. Those queries reported `rows_written=0` and `changed_db=false`; `PRAGMA quick_check` returned `ok` and `PRAGMA foreign_key_check` returned no violations. The resulting live SQL matches the nine application-table definitions relevant to this migration. A historical attempted batch containing restricted PRAGMA operations was rejected with `SQLITE_AUTH` and made no documented schema change.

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

Altitude data protection deployment split (`2026-11-25 JST`): current Account A frontend Version `52c7e9d1-b344-4964-b647-be30b26f6b56` includes the client Safety Envelope, quarantine, and explicit owner/revision-protected altitude-only recovery. The repository Worker adds corresponding rejection of unsafe altitude on future `POST /game-data/claim`／`PUT /game-data` writes, but Account B remains on Version `7832c2c9-50cf-4eb8-a30c-4c61e06b0491`; that backend validation delta is **NOT DEPLOYED / NOT VERIFIED in Production**. No D1 schema, migration, binding, route, authentication, App Check, Origin, or existing-row change was made by the frontend release.

| Classification | Repository fact | Live-state interpretation |
|---|---|---|
| REPOSITORY VERIFIED / Production CURRENT VERIFIED 2026-11-25 | `wrangler.production.json` explicitly targets Account A frontend `pomo-tm`, `./out`, `workers_dev: false`, and both Production Custom Domains with no D1 or other bindings. `wrangler.test.json` uses the separate repository target `pomo-tm-frontend-test`, workers.dev, `./out`, and only `pomo_db_test` -> `pomo-db-test`, with no Production Custom Domain. | The Production config and Account A profile created Version ID `52c7e9d1-b344-4964-b647-be30b26f6b56` at 100% traffic. Both Production Custom Domains respond, all discovered JavaScript/CSS assets returned 200, live assets contain Production API, Japanese/English, multi-tab, and scrollbar markers, and the deployed version reports no bindings. The Test config and Test D1 were not deployed. |
| REPOSITORY VERIFIED / Production CURRENT VERIFIED 2026-11-20 | `workers/stripe-api/wrangler.jsonc` explicitly pins Production `pomo-tm-stripe-api` to Account B with `DB` -> `pomo-db`, and `env.test` explicitly pins `pomo-tm-stripe-api-test` to Account A with `DB` -> `pomo-db-test`. `stripe-worker:dry-run` explicitly selects the top-level Production environment with `--env=""`; `stripe-worker:dry-run:test` explicitly selects `--env test`. | The top-level Production config and `account-b` profile created Version ID `7832c2c9-50cf-4eb8-a30c-4c61e06b0491` at 100% traffic with `DB` -> `pomo-db`; the separately named Test Worker and Test D1 were not deployed. |
| REPOSITORY VERIFIED / live schema effects CURRENT VERIFIED / application history NOT VERIFIED | `migrations/0001_stripe_webhook_events.sql` defines `subscriptions.stripe_event_created`, `stripe_webhook_events`, and its processed-at index | Those schema effects are present in Production, but no `d1_migrations` record proves that this file was the application path |
| REPOSITORY VERIFIED / Production CURRENT VERIFIED present / migration execution verified 2026-10-22 / durable history NOT VERIFIED | `schema.sql` and `migrations/0002_game_progress.sql` define `game_progress` | The exact migration file was applied and the live table, columns, PK autoindex, CHECK constraints, and foreign key were reverified read-only. API Version 6 and frontend Version 28 deploy the corresponding game-data implementation. |
| REPOSITORY VERIFIED / Production verified 2026-11-17 | `schema.sql` and immutable `migrations/0003_study_progress.sql` define `users.study_time_zone`, `focus_sessions`, its composite PK/FK/CHECK constraints, and `(user_id, completed_at)` index | The exact SHA-256-verified file was applied and all affected schema elements were reverified read-only on that date. The inventory was nine application tables, and the Study API/UI were deployed backend-first. Authenticated E2E remains NOT VERIFIED. |

On 2026-10-06 JST, Wrangler 4.135.0 dry-runs against the existing `out` directory read 56 assets for each frontend config. `wrangler.production.json` reported `No bindings found`; `wrangler.test.json` reported only `pomo_db_test` -> `pomo-db-test`. Both exited at `--dry-run` without deployment. The application build was not rerun during this configuration-only validation, and the result does not establish current live Worker settings.

The authorized 2026-09-28 Premium release created the now-historical Version 5 Stripe API and Version 25 frontend deployments. The authorized 2026-10-08 frontend-only release superseded that frontend version. The 2026-10-22 release then superseded both current application Workers without deploying either Test target or changing a binding, DNS, Custom Domain, secret, or environment-variable value.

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
| Account A frontend current deployment and 100% traffic | CURRENT VERIFIED | Version ID `52c7e9d1-b344-4964-b647-be30b26f6b56`; Deployment `586cdac7-6235-46bf-9e7b-a01b8bee6cab` |
| Account A frontend 2026-11-24 release artifact | HISTORICAL | Version ID `5fd382a5-18da-4322-a794-4d0d61fdf924`; Deployment `b49bbfdb-5495-4e0f-a952-a5ccdbb19ebb`; rollback candidate requiring separate authorization |
| Account A frontend Focus/Pomo compatibility release artifact | HISTORICAL | Version ID `0ee200de-3d6b-4146-a3ab-df935dca92f7`; superseded by the approved 2026-11-24 frontend-only release |
| Account A frontend Premium enhancement release artifact | HISTORICAL | Version ID `2facafd0-24d2-4f1e-a529-32a6ac4f2740`; superseded by the 2026-11-20 compatibility release |
| Account A frontend ブーストモード release artifact | HISTORICAL | Version ID `538541d6-a351-4ee4-968b-b505010ee136`; superseded by the 2026-11-19 Premium enhancement release |
| Account A frontend Study Progress release artifact | HISTORICAL | Version ID `5a94d98f-784c-4d8f-b021-8fbaa912f64b`; superseded by the ブーストモード frontend release |
| Account A frontend first 2026-11-17 release artifact | HISTORICAL | Version ID `514e87c5-a434-42d6-8c9c-2c57e7e47738`; immediately superseded because its pre-deploy Privacy wording became stale after release |
| Account A frontend Version 27 | HISTORICAL | Version ID `2819352f-8142-4271-9055-baf83878bf93`; Deployment `62dc9933-7192-439f-94a2-b63f41b0eee0`; immediately superseded after postflight found stale Privacy/Terms deployment claims |
| Account A frontend Version 25 | HISTORICAL | Version ID `26a959d4-dd67-4dcd-ae09-6954ef08a9b6`; superseded by the authorized 2026-10-08 frontend deployment |
| Account B Stripe API current deployment and 100% traffic | CURRENT VERIFIED | Version ID `7832c2c9-50cf-4eb8-a30c-4c61e06b0491` |
| Account B Stripe API Premium enhancement release artifact | HISTORICAL | Version ID `29db8179-0ad9-4a8f-9ed9-1464f61caeef`; superseded by the 2026-11-20 compatibility release |
| Account B Stripe API Study Progress release artifact | HISTORICAL | Version ID `ded5ed8d-b72e-42e8-a4a0-8de47998ac1c`; superseded by the 2026-11-19 Premium enhancement release |
| Account A frontend Version 24 | HISTORICAL | Superseded by Version 25 during the authorized 2026-09-28 release |
| Account B Stripe API Version 5 | HISTORICAL | Version ID `c99d3fb0-5b46-4448-987a-7b07da8985b3`; superseded by Version 6 during the authorized 2026-10-22 release |
| Account B Stripe API Version 4 | HISTORICAL | Superseded by Version 5 during the authorized 2026-09-28 release; its cancellation route returned `404 not_found` |
| Stripe Worker -> Production D1 binding | CURRENT VERIFIED | `DB` -> `6a87c217-8355-48d8-972e-32410952df34` |
| Production D1 application table count and inventory | CURRENT VERIFIED | D1 metadata and schema queries identified all nine application tables on `2026-11-17 JST` |
| `users` existence, schema, constraints, foreign keys, and indexes | CURRENT VERIFIED | Affected table SQL and all 12 columns, including `study_time_zone`, were directly observed on `2026-11-17 JST`; unrelated structural details retain the earlier audit evidence |
| `users` row count | CURRENT VERIFIED point-in-time observation | 3 rows observed on `2026-11-17 JST`; not a permanent specification value |
| `subscriptions` existence, schema, constraints, foreign keys, and indexes | CURRENT VERIFIED | Directly observed through read-only D1 API queries on `2026-10-04 JST` |
| `subscriptions` row count | CURRENT VERIFIED point-in-time observation | 1 row observed on `2026-11-17 JST`; not a permanent specification value |
| Aggregate current Premium entitlement | CURRENT VERIFIED point-in-time observation | One Premium-marked user and one active/trialing future-period subscription observed on `2026-09-28 JST`; no identity or row data retrieved |
| Aggregate period-end cancellation state | CURRENT VERIFIED point-in-time observation | 0 subscriptions with `cancel_at_period_end = 1` on `2026-09-28 JST` |
| Production `GET /premium` route | CURRENT VERIFIED | Unauthenticated allowed-Origin probe returned `401 login_required` on `2026-09-28 JST` |
| Production `POST /premium/cancel` route | CURRENT VERIFIED | Unauthenticated allowed-Origin probe reached the authentication boundary and returned `401` on `2026-09-28 JST`; no subscription or D1 mutation occurred |
| Production GA4 browser delivery and Realtime | HISTORICAL for the 2026-10-08 artifact / current marker verified | The user confirmed Realtime receipt on 2026-10-08; the current artifact contains the configured Measurement ID, but current-version Realtime receipt was not tested |
| Production `/game-data` and `/game-data/claim` routes | CURRENT VERIFIED deployed / authenticated E2E NOT VERIFIED | Version 6 is at 100%; unauthenticated allowed-Origin `GET /game-data` reached the authentication boundary and returned `401 login_required`; no user row was read or written |
| Production `game_progress` table | CURRENT VERIFIED present | Authorized migration applied on `2026-10-22 JST`; full table SQL, columns, PK autoindex, CHECK constraints, and `users(id)` cascade foreign key reverified read-only |
| Production `focus_sessions` table and `users.study_time_zone` | `focus_sessions` CURRENT VERIFIED on 2026-11-20 JST; `users.study_time_zone` verified present on 2026-11-17 JST | Authorized Migration 0003 applied on `2026-11-17 JST`; `focus_sessions` columns, composite PK, CHECK constraints, cascade FK, and index order reverified read-only with zero writes on `2026-11-20 JST` |
| `accounts`, `sessions`, `rankings`, `user_items`, and `stripe_webhook_events` | CURRENT VERIFIED | Current table SQL, indexes, foreign keys, and counts were directly re-queried on `2026-10-04 JST` |
| Complete current table inventory | CURRENT VERIFIED | Nine application tables, listed in section 9 |
| Production D1 region `APAC` | CURRENT VERIFIED | Current D1 metadata returned `APAC` on `2026-11-17 JST` |
| Stripe Webhook URL `https://pomo-tm-stripe-api.pomo-tm.workers.dev/webhook` | HISTORICAL | Stripe-side current configuration was not queried |
| Stripe Webhook endpoint ID `we_1UIPyTReeXHjmkuQWcnqpuIp` | HISTORICAL | Stripe-side current configuration was not queried |

Historical observations must never be promoted to CURRENT VERIFIED without a new read-only verification against the authoritative system.

## 16. Known Gaps / NOT VERIFIED

| Item | Status | Reason |
|---|---|---|
| Production D1 actual row data | NOT VERIFIED and intentionally excluded | No row-level data was supplied or recorded |
| D1 migration application history | NOT VERIFIED | The 2026-10-22 execution of Migration 0002 and 2026-11-17 execution of Migration 0003, including their schema effects, were directly observed, but no `d1_migrations` table exists to provide durable D1-maintained history |
| D1 `user_version` and `schema_version` | NOT VERIFIED | The read-only D1 API did not return those values |
| R2 bucket inventory in both Accounts | PERMISSION BLOCKED | Read-only API returned 403 |
| Record-level DNS inventory | PERMISSION BLOCKED | Read-only API returned 403 |
| DNS record `proxied` flags | PERMISSION BLOCKED | Read-only API returned 403 |
| DNSSEC API state | PERMISSION BLOCKED | Read-only API returned 403 |
| Explicit Cloudflare Account status field | NOT VERIFIED | Account response did not expose a status field |
| General Account settings beyond the verified Workers account settings | NOT VERIFIED | The attempted general Account settings endpoint was unavailable; no settings are inferred |
| Current Stripe-side Webhook endpoint configuration | NOT VERIFIED | Stripe was not queried during this audit |
| Authenticated end-to-end purchase, Premium UI, and cancellation flow | NOT VERIFIED | No real charge, authenticated browser session, or real subscription cancellation was performed |
| Authenticated game-data save, restore, claim, and conflict flow | NOT VERIFIED | No dedicated Production test user and cleanup procedure were established, so no authenticated D1 read or write was attempted |
| Current frontend GA4 Realtime receipt | NOT VERIFIED | The configured Measurement ID is present in live assets, but no browser Realtime observation was performed for this version |
| Production Worker log content | HISTORICAL / PARTIAL | A 2026-11-17 short tail restricted to the auditor's IP and then-current API Version reported `Ok`; no log tail was opened for the 2026-11-19 Version and broad user logs remain intentionally excluded |
| Current application rollback candidate | IDENTIFIED / NOT EXECUTED | The immediately preceding compatible API `ded5ed8d-b72e-42e8-a4a0-8de47998ac1c` and frontend `538541d6-a351-4ee4-968b-b505010ee136` Versions are identified; rollback remains a separately authorized Production write |
| Study Progress authenticated E2E | NOT VERIFIED | Schema, routes, and UI are CURRENT VERIFIED deployed, but no authenticated Study operation or 25-minute Production completion was performed |
| Pomo insights and ユニークタイマー authenticated E2E | NOT VERIFIED | Deployment and static markers are CURRENT VERIFIED, but no Production Premium account, interactive browser, or authenticated Study response was used |

The Production D1, complete nine-table application inventory, affected table SQL, indexes, and foreign keys are verified to the scope documented in section 9. Aggregate counts are dated observations, not permanent specifications. This schema verification does not establish durable D1-maintained migration history, row-level content, or the unavailable items above.

### 2026-10-22 release rollback boundary

- Do not drop `game_progress` as an application rollback. The additive table can remain unused, and dropping it would be a separate destructive Production D1 change.
- The previous API Version 5 can be restored with `npx wrangler versions deploy c99d3fb0-5b46-4448-987a-7b07da8985b3@100 --name pomo-tm-stripe-api --config workers/stripe-api/wrangler.jsonc --env="" --profile account-b --yes`, but only after a compatible frontend without game-data calls is deployed.
- Do not restore frontend Version 27 because its public Privacy/Terms text incorrectly states that game-data is not deployed. Version 26 also predates the live D1 migration and game-data client and contains an outdated Production disclosure.
- A full rollback therefore requires preparing, building, and validating a new frontend artifact that disables game-data calls while accurately documenting the still-present D1 table, deploying that frontend first, verifying it, then restoring API Version 5 and rechecking traffic, bindings, and unauthenticated responses.
- Frontend-only rollback to an older existing Version is not currently approved as a safe rollback path. A separately authorized corrective deployment is required if the current frontend develops a material issue.

### 2026-11-17 Study schema rollback boundary

- Do not drop `focus_sessions` or `users.study_time_zone` as an application rollback. The additive schema can remain unused if the application Workers are separately rolled back.
- A pre-migration Time Travel bookmark was confirmed available, but Time Travel restore overwrites the database in place and was not executed or authorized in this task.
- Any schema removal, Time Travel restore, data repair, or other rollback write requires a new impact review and explicit authorization.

### 2026-11-19 Premium enhancement rollback boundary

- The immediately preceding compatible application pair is API Version `ded5ed8d-b72e-42e8-a4a0-8de47998ac1c` and frontend Version `538541d6-a351-4ee4-968b-b505010ee136`.
- The new API response is backward-compatible and the new frontend tolerates the old response without hourly data, but a rollback is still a Production write and was not required or authorized during this release.
- Any rollback must explicitly select Account B/API and Account A/frontend with their pinned configs and profiles, verify 100% traffic and bindings afterward, and update this record from the resulting live state.

### 2026-11-20 Focus/Pomo compatibility rollback boundary

- The immediately preceding application pair is API Version `29db8179-0ad9-4a8f-9ed9-1464f61caeef` and frontend Version `2facafd0-24d2-4f1e-a529-32a6ac4f2740`, but that pair contains the incompatible Pomo database/API/storage rename and is not an approved rollback target for existing Production data.
- Migration 0003 must not be rerun, renamed, or reversed. The live `focus_sessions` schema remains the compatibility boundary.
- Any rollback requires a separately reviewed pair that preserves the stable Focus database/API/storage contracts, explicit Account B/API and Account A/frontend selection, and post-rollback schema, binding, route, and traffic verification.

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
| `2026-09-27 JST` | Premium completion implementation | Code only; not deployed | Completed the repository implementation for period-end Premium cancellation, authoritative Premium-state synchronization, Premium ad/AdSense suppression, and the ad-free Pomo-to-Bonus-Break path. No Worker version was created, no Cloudflare or Stripe setting was changed, and live Production remains at the CURRENT VERIFIED versions above until a separately authorized deployment. No D1 schema, migration, database, or binding change was made. |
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
| `2026-10-22 JST` | Production D1 `game_progress` migration | PASS within authorized migration scope | Removed ambient Cloudflare credential variables from each Wrangler child process, used active profile `account-b` with the Account B-pinned config, verified `pomo-db` and Database ID `6a87c217-8355-48d8-972e-32410952df34`, read the live seven-table schema, confirmed `game_progress` absent, and rechecked migration SHA-256 `C67375AE26144902EED7902951E4EE81A20210F6A7C7743D99054E592BA8A089`. Applied only `migrations/0002_game_progress.sql`; Wrangler processed one query successfully. Postflight read-only queries verified the eighth table, all columns, PK autoindex, NOT NULL/defaults, both CHECK constraints, and `users(id)` `ON DELETE CASCADE`. No Worker/frontend deploy, DML, data repair, other migration, binding, DNS, Custom Domain, Stripe, Firebase, secret, or environment-variable change was performed. `d1_migrations` is absent, so durable D1-maintained migration history remains NOT VERIFIED. |
| `2026-10-22 JST` | Production API and frontend game-data release | PASS with documented verification gaps | Reverified the Production D1 schema, Account B/API and Account A/frontend targets, typecheck, build, and both Wrangler dry-runs. Deployed API Version 6 (`b62e748e-69e8-451a-8a90-d315df270b64`) first, verified Deployment `4b2710ab-c089-4d29-a817-58bda42367db` at 100%, retained `DB` -> Production `pomo-db` and both Secret binding names, and observed allowed-Origin unauthenticated `GET /game-data` and `GET /premium` return `401 login_required`. Deployed frontend Version 27, found stale public Privacy/Terms deployment claims during postflight, updated only those disclosures and the matching sign-in copy, rebuilt and dry-ran, then immediately superseded it with Version 28 (`c3d4cb6d-2514-408e-9e5a-9152f635cecf`), Deployment `74a61ef9-25f6-4e97-9824-434b5f72c87d`, at 100%. Both Custom Domains and public policy routes returned HTTP 200; live assets retained GA4, Production API, game-data, and App Check markers with no Test D1 or Secret binding names. No authenticated Production user-data operation, additional D1 write, Stripe/Firebase/DNS/Custom Domain/secret/environment-value change, or Test deployment occurred. Repository lint remained blocked by the existing ESLint 10 / eslint-plugin-react compatibility error. |
| `2026-11-06 JST` | Study Progress repository implementation | Code/schema proposal only; not deployed | Added Home totals/current streak, static `/study` Report and yearly heatmap, IANA/DST aggregation, Guest local history, UID-owned append-only API code, conditional account timezone initialization, and proposed Migration 0003. No Production query, D1 migration/write, Worker/frontend deploy, binding, Cloudflare/Stripe/Firebase/DNS/Custom Domain/secret/environment change was performed. Production remains at the previously verified eight tables, API Version 6, and frontend Version 28. |
| `2026-11-06 JST` | Phase 1–3 repository data-safety and release gate | Repository implementation and local validation only; not deployed | Added explicit owner-confirmed Guest Study import with verified backup/cursor/retry and UID-change stop, Guest game snapshot recovery, single-writer multi-tab coordination, safe Google-to-existing-email Firebase linking without UID merge, and regression tests. Typecheck, 53 tests, ESLint, frontend static build, frontend Production-config dry-run, and API Worker dry-run passed. Migration 0003 was not changed or applied; no Production query/write/deploy, Stripe/Firebase/Cloudflare/DNS/secret change, or authenticated Production E2E was performed. |
| `2026-11-09 JST` | F-01–F-05 critical data-integrity remediation | Repository implementation only; not deployed | Added Pomo pending journal recovery, linking-time hydration gating, fail-closed Web Locks enforcement, per-batch Study D1 receipt verification, and owner-bound atomic Game snapshots while retaining legacy storage mirrors and the existing D1 schema. No Production query/write/migration/deploy, Stripe/Firebase/Cloudflare/DNS/secret change, or authenticated Production E2E was performed. Local validation results are recorded in the task report; repository validation does not establish live state. |
| `2026-11-17 JST` | Production D1 Study Progress Migration 0003 | PASS within authorized migration scope | Verified clean HEAD `54e112898413003219ddf2cfdc6fb2aee6201773`, typecheck, ESLint with 16 warnings and no errors, 77 tests, Production build, and explicit Account A/B dry-runs. With `account-b` and the Account B-pinned top-level Production config, verified `pomo-db` ID `6a87c217-8355-48d8-972e-32410952df34`, eight-table preflight schema, integrity checks, complete absence of the target column/table/index, no partial application, and SHA-256 `93D6B130DCC3FE37F66E60EF738DD82714F7AB1118EF9FA34429002F78739C3F`. Retrieved a current Time Travel bookmark, then applied only Migration 0003 once. Postflight verified the ninth table, nullable users column, all Pomo-session columns, composite PK, both CHECK constraints, cascade FK, index order, `quick_check=ok`, no foreign-key violations, and unchanged existing-data aggregates. No Worker/frontend deploy, DML, repair, other migration, binding, DNS, Custom Domain, Stripe, Firebase, secret, token, or persistent environment-variable change occurred. |
| `2026-11-17 JST` | Study Progress API and frontend Production release | PASS with authenticated E2E gap | From clean release commit `dd5decb4159509c87524959c6b48ace0484b1b64`, deployed Account B API Version ID `ded5ed8d-b72e-42e8-a4a0-8de47998ac1c`, verified 100% traffic, `DB` -> Production D1 ID, both Secret binding names without values, 401 unauthenticated Study/Premium/Game boundaries, 204 Study preflight, and auditor-IP/version-scoped `Ok` tail outcomes. Built and deployed Account A frontend, found that its pre-deploy Privacy statement had become stale, updated and committed the five affected canonical/public-disclosure files as `9ad3ef6`, rebuilt, and immediately superseded the first artifact with final Version ID `5a94d98f-784c-4d8f-b021-8fbaa912f64b` at 100%. Both Custom Domains and Home/Study/Privacy/Terms returned 200; final public HTML matched the final build exactly, contained Production Study/Auth/Premium/language/privacy markers, and had no Test marker. No D1 write, migration rerun, schema change, Stripe/Firebase/DNS/Custom Domain/secret change, authenticated user-data operation, purchase, cancellation, or 25-minute Pomo completion occurred during deployment. |
| `2026-11-17 JST` | ブーストモード frontend Production release | PASS with authenticated Premium E2E gap | From clean committed HEAD `845d132ba614aa7e5a0c5051dbbb32ed7f874136`, passed typecheck, ESLint with the existing 16 warnings and no errors, 6 targeted Boost tests, all 80 tests, static Production build, and explicit Account A dry-run with no bindings. Deployed only Account A frontend Version ID `538541d6-a351-4ee4-968b-b505010ee136` and verified 100% traffic, both Custom Domains and public routes at HTTP 200, the new Boost supply marker, removal of the decorative-carrier marker, Production API reference, no Test marker, Premium OPTIONS 204, and Home/Study headless DOM load without captured error markers. Served Home differed from local bytes only by Cloudflare Browser Insights beacon injection and one line break. No API Worker deploy, D1 write/migration/schema change, binding, Stripe/Firebase/DNS/Custom Domain/secret change, authenticated operation, or Production user-data change occurred. Premium entitlement, game hydration, actual tomato supply, Boost OFF, and UFO runtime interaction remain NOT VERIFIED. |
| `2026-11-19 JST` | Pomo insights and ユニークタイマー | PASS with authenticated/interactive E2E gap | From clean committed HEAD `6129fcf3fbe564fc9e78b9beb04acf19dde1592e`, passed typecheck, ESLint with 16 existing warnings and no errors, all 88 tests, Production build, and both explicit-profile dry-runs. Deployed Account B API Version `29db8179-0ad9-4a8f-9ed9-1464f61caeef` / Deployment `9000688f-5ede-4aae-84a3-82e03cf6fbdd` first, verified 100% traffic, Production D1 and both Secret binding names, and unauthenticated Study 401. Then deployed Account A frontend Version `2facafd0-24d2-4f1e-a529-32a6ac4f2740` / Deployment `bef1446e-bd3a-4531-9d2e-a90dd02a9058`, verified 100% traffic, no bindings, both Custom Domains and public routes at 200, new English/Japanese feature markers, Production API reference, and absence of unsupported ad-free/Test D1 markers. No D1 query/write/migration/schema change, Storage or Study Session format change, Stripe/Firebase/DNS/Custom Domain/binding/secret change, authenticated user-data operation, or rollback occurred. |
| `2026-11-20 JST` | Focus/Pomo backward-compatibility Production release | PASS with authenticated/interactive E2E gap | From committed HEAD `7d965a72a5b0ffd8125c1d9ac5b7b4f3f3439e0e` plus the reviewed uncommitted compatibility patch, restored immutable Migration 0003 to applied SHA-256 `93D6B130DCC3FE37F66E60EF738DD82714F7AB1118EF9FA34429002F78739C3F`, stable `focus_*` D1/API identifiers, old Study records, deployed Game storage keys, and standard browser/CSS focus behavior while retaining Pomo/localization UI. Typecheck, ESLint with 16 existing warnings and no errors, all 106 tests, build, and explicit-profile dry-runs passed. Read-only D1 preflight/postflight confirmed the Focus schema with zero writes. Deployed API Version `7832c2c9-50cf-4eb8-a30c-4c61e06b0491` / Deployment `16d01cca-cb45-48a2-b5ff-efc3065ffc27` first, verified 100% traffic, Production D1 and both Secret binding names, and unauthenticated Study/Premium 401. Then deployed frontend Version `0ee200de-3d6b-4146-a3ab-df935dca92f7` / Deployment `4df6e958-785c-48e9-b15e-4609c3728d9c`, verified 100% traffic, no bindings, both Custom Domains and public routes at 200, stable Focus API/storage markers, Japanese/English localization markers, and no invalid `Pomo_sessions` marker. No D1 write/migration/schema change, authenticated user-data operation, Stripe/Firebase/DNS/Custom Domain/binding/secret change, or rollback occurred. |
| `2026-11-24 JST` | Repository／Documentation consistency audit | Documentation only; live state NOT REVERIFIED | Audited all six tracked Markdown files against committed HEAD `5c72922`, preserved uncommitted Timer mode confirmation／My Study Card layout work, static-export and Wrangler configs, schema and all three migrations, frontend／Worker API contracts, storage identifiers, security boundaries, and Matter.js implementation. Clarified legacy D1 table usage, repaired the persistence-table rendering, expanded critical helper ownership, and made the dated Production evidence boundary explicit. No application/config/schema/migration change, Production query/write, deployment, secret access, or external-service change was performed. |
| `2026-11-24 JST` | Approved frontend-only Production release | PASS with authenticated/interactive E2E gap | From clean committed HEAD `2bdb6a33169fc083607f6359ad0b2c21ddcb5452`, passed typecheck, ESLint with 16 existing warnings and no errors, all 120 tests, static Production build, and the final explicit Account A dry-run. Deployed only Account A frontend Version `5fd382a5-18da-4322-a794-4d0d61fdf924` / Deployment `b49bbfdb-5495-4e0f-a952-a5ccdbb19ebb`, verified 100% traffic, no bindings, both Custom Domains and public routes at 200, all 15 discovered JavaScript/CSS assets at 200, the Production API host, and Japanese/English markers. Reverified that Account B API Version `7832c2c9-50cf-4eb8-a30c-4c61e06b0491` / Deployment `16d01cca-cb45-48a2-b5ff-efc3065ffc27` remained unchanged at 100%. Read-only D1 queries reconfirmed the nine-table inventory and Focus schema with zero writes. No backend deployment, D1 write/migration/schema change, authenticated user-data operation, Stripe/Firebase/DNS/Custom Domain/binding/secret change, or rollback occurred. Browser-console inspection and authenticated/interactive E2E remain NOT VERIFIED. |
| `2026-11-25 JST` | Safe multi-tab and accumulated frontend Production release | PASS with authenticated/forced-crash gaps | From clean committed HEAD `658b19ef91200a4d31d9eca8b6b741e642561110`, passed typecheck, ESLint with 16 existing warnings and no errors, all 145 tests, a fresh static Production build, and explicit Account A dry-run. Deployed only Account A frontend Version `52c7e9d1-b344-4964-b647-be30b26f6b56` / Deployment `586cdac7-6235-46bf-9e7b-a01b8bee6cab`, verified 100% traffic and no bindings. Both Custom Domains and public static routes passed HTTP verification; all 15 discovered JavaScript/CSS assets returned 200 with expected content types and served Production API, Japanese/English, multi-tab transfer, and scrollbar markers. A fresh Guest Chrome 158 two-tab run passed Waiting UI, cancel, explicit transfer, single-writer, and timer continuity with no captured console/runtime/network error or renderer crash. Account B API Version/Deployment, `DB`, and binding names remained unchanged. No backend deployment, D1 write/migration/schema change, Production user-data operation, Stripe/Firebase/DNS/Custom Domain/binding/secret change, or rollback occurred. Authenticated owner/revision transfer, Premium/Boost transfer, forced renderer-crash recovery, and existing-user hydration remain NOT VERIFIED. |
