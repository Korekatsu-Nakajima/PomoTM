# PomoTM

PomoTM（Tomato Focus）は、25分のFocusと5分のBreakを、Matter.jsで積み上がるトマトのゲーム表現と組み合わせたポモドーロタイマーです。タイマー、物理Canvas、Goldとアイテム、標高イベント、Firebase Authentication、Stripe Premium、PWAを1つの静的Webアプリとして提供します。

本書はリポジトリの入口です。ゲーム数値や状態遷移は [SPECIFICATION.md](SPECIFICATION.md)、セキュリティ境界は [SECURITY.md](SECURITY.md)、検証済みProduction構成は [docs/PRODUCTION_INFRASTRUCTURE.md](docs/PRODUCTION_INFRASTRUCTURE.md)、変更ルールは [AGENTS.md](AGENTS.md) を参照してください。

## Current feature overview

- 25分Focus／5分Break、Pause、Reset、モード切替、Premium限定の連続再生
- Matter.js 0.20によるトマトの衝突、完熟、感染、破裂、Deep Core、Terrain
- Bird、Balloon、Plane、Rocket、Satellite、UFO、Space Alien、Space Octopus、猫などの高度・ランダムイベント
- Gold、消費アイテム、30分buff、UFO／Space Octopus永久解放
- Firebase Google／メール・パスワード認証と確認メール
- GuestはlocalStorageを継続利用し、ログイン時にFirebase UIDへD1 game dataをclaimするリポジトリ実装（双方にデータがある場合は明示的二択）
- Stripe-hosted Checkout、D1同期済みPremium状態、期末解約のリポジトリ実装
- Standardの疑似Reward Video経路と、Premiumの広告なしBonus Break自動取得
- 日本語／英語、ゲーム音声、PWA install prompt、Privacy／Termsページ

AdSense共通scriptはホームルートでだけ `afterInteractive` loadします。Privacy、Terms、404等の別ルートではloadせず、広告unit／slot、`adsbygoogle` 呼出し、空の広告placeholderは実装していません。同じホームURL上のLogin、Settings、Shop、Premium、Reward等のモーダル状態だけではAuto Adsを確実に停止できないため、AdSense管理画面側のAuto Ads設定とProductionでの実広告配信は別途確認が必要です。

## Technology

- Next.js 16 App Router、React 19、TypeScript 5.9 strict mode
- Tailwind CSS 4
- Matter.js 0.20
- Firebase Web SDK 12
- Cloudflare Workers／Static Assets／D1、Wrangler 4.135
- Stripe REST API（独立したCloudflare Workerから利用）
- Google Analytics 4（公開環境変数 `NEXT_PUBLIC_GA_MEASUREMENT_ID` が設定されたbuildで全ページ共通のGoogle tagを一度だけload）

## Local setup

Node.jsとnpmを用意してください。このリポジトリはNode versionを固定していないため、依存関係が要求するサポート中のNode.jsを使用します。

    npm ci

.env.example を変数名とplaceholderの基準にし、実値は追跡対象外の .env.local などへ設定します。GA4を有効にするbuildでは、AdSenseとは別の公開設定 `NEXT_PUBLIC_GA_MEASUREMENT_ID` にGoogle Analyticsで発行された `G-` 形式のMeasurement IDを設定します。`.env.example` のplaceholderを実credentialに置き換えてcommitしないでください。

    npm run dev

既定の開発URLは http://localhost:3000 です。Firebase設定がないstatic buildでは認証機能がnull fallbackになります。認証やPremiumを実動作させる場合だけ、必要な公開client設定をローカル環境へ追加します。

## Validation and build

    npx tsc --noEmit
    npm run lint
    npm run build

npm run build はNext.js static exportを行い、out/ を生成します。npm run preview は `preview:test` へ委譲し、build後にProductionとは分離された `wrangler.test.json` でローカルWrangler previewを起動します。

    npm run preview
    npm run deploy:production:dry-run
    npm run deploy:test:dry-run
    npm run stripe-worker:dry-run
    npm run stripe-worker:dry-run:test
    git diff --check

2026-10-22時点の package.json に自動テストscriptはありません。「tests」を実行したと報告する場合は、追加された実在のtest commandを明示してください。Production deploy command `npm run deploy` は `deploy:production` へ委譲し、D1 bindingなしの `wrangler.production.json` を明示します。Test deployは `npm run deploy:test` として別Worker／configへ分離されています。API WorkerはProductionをAccount B、`env.test`をAccount Aへ設定上固定し、`stripe-worker:dry-run` は `--env=""` でtop-level Production、`stripe-worker:dry-run:test` は `--env test` でTestを明示します。いずれも対象deployへの明示的なユーザー許可なしに実際のdeployを実行してはいけません。

## Repository structure

| Path | Responsibility |
|---|---|
| src/app/ | static-export対象の画面、layout、manifest、Privacy／Terms |
| src/components/ | Matter.js Canvas、モーダル、Shop、Premium、game-data競合選択、Reward |
| src/hooks/ | timer、Guest localStorage／認証済みD1 game-data同期、debug mode |
| src/lib/ | Firebase、Premium／game-data API client、設定 |
| src/types/ | game、database、item、ad型 |
| src/utils/ | Canvas描画、物理安全処理、terrain、翻訳 |
| workers/stripe-api/ | Firebase／App Check認証、Stripe、D1を担当する独立Worker |
| schema.sql | 新規D1に対するリポジトリ上の意図されたschema |
| migrations/ | D1 migration定義。存在だけではProduction適用済みを意味しない |
| docs/PRODUCTION_INFRASTRUCTURE.md | live Productionの状態分類と監査履歴 |
| wrangler.production.json | D1 bindingなしのProduction frontend Assets deploy入力 |
| wrangler.test.json | Production domainを持たず、test D1 bindingだけを持つfrontend Test入力 |

## Production overview

2026-09-28 JSTのProduction release後にCURRENT VERIFIEDとなった主要経路は次のとおりです。

    pomotm.com / www.pomotm.com
        ↓ Account A / pomo-tm / Version ID 8f1029bf-674d-4822-921a-3e7edf7059d2 / Static Assets
    browser JavaScript
        ↓
    Account B / pomo-tm-stripe-api / Version 5
        ↓ D1 binding: DB
    Account B / pomo-db

FrontendはD1を直接利用せず、Stripe API WorkerがProduction D1へ接続します。2026-10-04 JSTのread-only auditで、Production D1の7 application tables（`users`、`accounts`、`sessions`、`rankings`、`user_items`、`subscriptions`、`stripe_webhook_events`）とそれらのschema／index／foreign keyをCURRENT VERIFIEDとしました。同日の集計row countは監査時点の観測値であり、永続的な仕様値ではありません。Production regionとmigration適用履歴は引き続き未確認です。

2026-09-28にリポジトリへ追加した`game_progress` migration、`/game-data` API、Guest claim／競合選択UIはまだProductionへ適用・配備していません。2026-10-04 JSTのauditでProduction D1に`game_progress`が存在しないこととProduction API Version 5にgame-data implementationが含まれないことをread-onlyで確認し、2026-10-08 JSTのfrontend deploy後にもVersion ID `8f1029bf-674d-4822-921a-3e7edf7059d2`の公開artifactにgame-data markerがないことを再確認しました。`migrations/0002_game_progress.sql`はUNAPPLIEDです。実装を検証・releaseする際は、Production schemaのREAD-ONLY確認、明示的なmigration許可、backend先行deploy、frontend deploy、再検証、正本更新の順序を守ってください。

リポジトリ設定とlive状態を混同しないでください。2026-10-06のrepository変更でfrontend configを `wrangler.production.json` と `wrangler.test.json` へ分離し、Production deploy入口からtest D1 bindingを除外しました。2026-10-08 JSTに明示的なProduction許可のもとで `wrangler.production.json` を使ったfrontend deployを実施し、Version ID `8f1029bf-674d-4822-921a-3e7edf7059d2`が100% traffic、両Custom Domain、D1その他のbindingなしであることを確認しました。Production Stripe APIは変更せず、Version 5で `/premium/cancel` を公開している直近確認状態を維持します。実契約を使う購入・解約E2Eは未実施です。次回deploy前にも [Production infrastructure record](docs/PRODUCTION_INFRASTRUCTURE.md) の差分と許可条件を確認してください。

## Canonical documentation

PomoTMでは次の5ファイルを正本ドキュメント群として扱います。

| Document | Scope |
|---|---|
| [SPECIFICATION.md](SPECIFICATION.md) | アプリ、ゲーム、UI、永続化、Premium、広告 |
| [SECURITY.md](SECURITY.md) | Secret／PII、認証・認可、API、Production安全性 |
| [docs/PRODUCTION_INFRASTRUCTURE.md](docs/PRODUCTION_INFRASTRUCTURE.md) | Cloudflare、Workers、D1、binding、domain、schema、監査 |
| [README.md](README.md) | プロジェクト入口、開発・検証方法 |
| [AGENTS.md](AGENTS.md) | AI／開発者の必須変更手順 |

コード、設定、DB、インフラ、security policy、仕様を変更するときは、影響する正本を同じ変更セットで更新し、残り4ファイルとの矛盾も確認します。全5ファイルへ同じ詳細を複製するのではなく、上表の責務分離を維持します。

## Security and Production safety

- Secret、token、private key、password、実ユーザーのemail／ID、Production実レコードをGitへ追加しません。
- Firebase ID tokenとApp Check tokenはPremium API認証に使用し、アプリ独自のlocalStorageへ保存しません。
- D1 write、Production migration、Worker deploy、Cloudflare／Stripe／Firebase／DNS／secret変更は、対象操作への明示的なユーザー許可がある場合だけ実行します。
- CURRENT VERIFIED、HISTORICAL、NOT VERIFIED、PERMISSION BLOCKED を区別し、sourceやmigrationの存在だけでlive状態を推測しません。
