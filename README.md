# PomoTM

PomoTM（Tomato Pomo）は、25分のPomoと5分のBreakを、Matter.jsで積み上がるトマトのゲーム表現と組み合わせたポモドーロタイマーです。タイマー、物理Canvas、Goldとアイテム、標高イベント、Firebase Authentication、Stripe Premium、PWAを1つの静的Webアプリとして提供します。

本書はリポジトリの入口です。ゲーム数値や状態遷移は [SPECIFICATION.md](SPECIFICATION.md)、セキュリティ境界は [SECURITY.md](SECURITY.md)、検証済みProduction構成は [docs/PRODUCTION_INFRASTRUCTURE.md](docs/PRODUCTION_INFRASTRUCTURE.md)、変更ルールは [AGENTS.md](AGENTS.md) を参照してください。

以下の機能概要は現在のRepository working treeを説明し、Productionへの配備済みを意味しません。live状態は日付付きのProduction記録と明示された検証範囲だけを根拠にしてください。

## Current feature overview

- Classic 25分／5分、PremiumのDeep Pomo 50分／10分・Long Pomo 90分／15分Preset、Pause、Reset、実行中タイマーを確認なしに失わないモード切替、Premium限定の連続再生とDebug同等の高頻度トマト供給を行うブーストモード
- Matter.js 0.20によるトマトの衝突、完熟、感染、破裂、Deep Core、Terrain
- Bird、Balloon、Plane、Rocket、Satellite、UFO、Space Alien、Space Octopus、猫などの高度・ランダムイベント
- Gold、消費アイテム、30分buff、UFO／Space Octopus永久解放
- Firebase Google／メール・パスワード認証と確認メール
- GuestはlocalStorageを継続利用し、ログイン時にFirebase UIDへD1 game dataをclaimするリポジトリ実装（双方にデータがある場合は明示的二択）。Account Data選択前のGuest snapshotは検証付きbackupへ保護し、復旧または明示削除できる
- Guest Study履歴はPomo完了直後のowner別pending journal、明示import確認、固定backup、100件chunk cursor、D1のSession ID／内容receipt、Retry、UID切替停止、Session ID冪等性で保護する
- Google provider collisionは既存メールAccountへの本人確認後に同じFirebase UIDへlinkし、link完了まではGame／Study／Premium hydrationをapplication-wideに停止する。同一emailだけでUID／D1／Premium dataを自動統合しない
- Game／Studyの複数タブ更新はWeb Locksで直列化し、非対応browserでは保護対象mutationをfail-closedにする。Gameはowner付き単一canonical snapshotをatomic commitし、従来localStorage keyを互換mirrorとして維持する。Gameの待機tabはユーザー承認後、現writerの保存成功と自発的なLock解放を経て安全に操作対象へ切り替えられる
- Stripe-hosted Checkout、D1同期済みPremium状態、期末解約のリポジトリ実装
- Standardの疑似広告動画経路と、Premiumの広告動画なしボーナス自動取得
- 日本語／英語、ゲーム音声、PWA install prompt、Privacy／Termsページ
- 25分Pomo完了だけを記録するStudy Progress、Home累計／Current Streak／現在所持Gold、`/study`の4指標Report／月間heatmap／期間集計、Premium向けPomo insights（日・週・月trend、期間比較、曜日・時間帯傾向、継続状況、Personal Records）。時間帯分析は既存UTC完了時刻をIANA timezone／DST対応で集計し、新しいDB tableやmigrationを必要としません。Advanced Insightsとユニークタイマーは2026-11-19 JSTにbackend-firstでProduction配備済みですが、認証済みPremium E2Eは未確認です。
- `/study`のMy Study Cardは、直近7日の既存Pomo集計、Current Streak、現在所持GoldからSquare／Portrait／Storyの高解像度PNGをbrowser内で生成します。表示項目と日英投稿文を調整し、Download、Clipboard、X／LINE導線、対応端末のNative Shareを利用できます。アプリ利用時間は独立計測していないため推測せず、新しいAPI、DB、Storage Keyも追加しません。
- Homeから`/study`へのsoft navigationではparallel routeがTimer／Reward／Study Progress／Matter Worldを保持し、Timerと既存完了処理だけを継続します。Study表示中はTomato供給、Home keyboard、Canvas音声、Physics／Collision／Renderを停止し、Homeへ戻ると同じWorldから再開します。直接`/study`を開く場合やReload時に未保存Timerを復元する永続化は追加していません。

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
    npm test
    npm run build

npm run build はNext.js static exportを行い、out/ を生成します。npm run preview は `preview:test` へ委譲し、build後にProductionとは分離された `wrangler.test.json` でローカルWrangler previewを起動します。

`package.json`には汎用の`next start` scriptも残っていますが、このRepositoryの正式なpreview／deploy経路はstatic exportされた`out/`を使用する下記scriptです。`npm start`をCloudflare ProductionまたはTestの代替として扱わないでください。

    npm run preview
    npm run deploy:production:dry-run
    npm run deploy:test:dry-run
    npm run stripe-worker:dry-run
    npm run stripe-worker:dry-run:test
    git diff --check

`npm test` はNode test runnerでPomo pending journal／owner分離、Guest Study確認／chunk失敗／exact receipt／Retry／UID切替、Game／Gold backupとatomic canonical snapshot、Web Locks fail-closed／直列化／明示的なwriter移譲境界、Firebase UIDを維持するprovider link／hydration gate、Premium／Webhook契約、Studyの日付・DST・重複排除・Streak・時間帯集計、Calendar、Advanced Insights、My Study Cardの7日境界／選択項目／画像寸法、Premium Timer Presetの認可／安全な変更境界、Boostの認可とDebug供給間隔の共有、Migration schema／制約／重複・部分適用を検証します。Web Locksとstorageのテストは共有memory storage／lock managerであり、実browser 2-tab E2Eを置き換えません。Production deploy command `npm run deploy` は `deploy:production` へ委譲し、D1 bindingなしの `wrangler.production.json` を明示します。Test deployは別Worker／configへ分離されています。いずれも対象deployへの明示的なユーザー許可なしに実際のdeployを実行してはいけません。

## Repository structure

| Path | Responsibility |
|---|---|
| src/app/ | static-export対象のHome、Study、pure parallel route layout、manifest、Privacy／Terms |
| src/components/ | Matter.js Canvas、モーダル、Shop、Premium、Study Report／Card／Calendar、Reward |
| src/hooks/ | timer、Guest／認証済みgame-data同期、Study履歴同期、debug mode |
| src/lib/ | Firebase、Premium／game-data／Study API client、IANA日付集計、設定 |
| src/types/ | game、database、item、ad型 |
| src/utils/ | Canvas描画、物理安全処理、terrain、翻訳 |
| workers/stripe-api/ | Firebase／App Check認証、Stripe、D1を担当する独立Worker |
| schema.sql | 新規D1に対するリポジトリ上の意図されたschema |
| migrations/ | D1 migration定義。存在だけではProduction適用済みを意味しない |
| tests/ | Auth linking、Storage／複数tab、API互換、Premium、Timer／Boost、Study集計・IANA／DST・Migration、Card／responsive／翻訳のNode回帰test |
| docs/PRODUCTION_INFRASTRUCTURE.md | live Productionの状態分類と監査履歴 |
| wrangler.production.json | D1 bindingなしのProduction frontend Assets deploy入力 |
| wrangler.test.json | Production domainを持たず、test D1 bindingだけを持つfrontend Test入力 |

## Production overview

2026-11-25 JSTの承認済みfrontend-only release後にread-onlyで再確認したCURRENT VERIFIEDの主要経路は次のとおりです。Account A frontendは新Versionへ100%配備され、Account B API Version／Deployment／bindingは変更されていません。今回のreleaseでProduction D1 write、migration、schema変更は実施していません。

    pomotm.com / www.pomotm.com
        ↓ Account A / pomo-tm / Version ID 52c7e9d1-b344-4964-b647-be30b26f6b56 / Static Assets
    browser JavaScript
        ↓
    Account B / pomo-tm-stripe-api / Version ID 7832c2c9-50cf-4eb8-a30c-4c61e06b0491
        ↓ D1 binding: DB
    Account B / pomo-db

FrontendはD1を直接利用せず、Stripe API WorkerがProduction D1へ接続します。2026-10-04 JSTのread-only auditで既存7 application tables（`users`、`accounts`、`sessions`、`rankings`、`user_items`、`subscriptions`、`stripe_webhook_events`）を確認し、2026-10-22 JSTに`migrations/0002_game_progress.sql`を適用して`game_progress`を追加しました。2026-11-17 JSTには`migrations/0003_study_progress.sql`を適用し、`users.study_time_zone`、9番目の`focus_sessions`、PK／FK／CHECK／indexをread-onlyで再確認しました。Production D1の9 application tablesはCURRENT VERIFIEDです。row countは各監査時点の観測値であり、永続的な仕様値ではありません。D1内の恒久的なmigration履歴は引き続き未確認です。

2026-09-28にリポジトリへ追加した`game_progress` migrationは、2026-10-22 JSTにAccount BのProduction `pomo-db`へ適用し、table SQL、全カラム、PRIMARY KEY、NOT NULL、CHECK、`users(id)`への`ON DELETE CASCADE`をread-onlyで再確認しました。同日にAPI Worker Version 6を先行配備し、`DB` binding、Secret bindingの存在、100% traffic、未認証`/game-data`の401を確認した後、Frontend Version 28を配備しました。公開assetsにProduction API、game-data、App Check、GA4のmarkerがあり、Test D1 markerがないことを確認しています。認証済みの保存・復元E2EはProductionユーザーデータを変更し得るため未実施です。

リポジトリ設定とlive状態を混同しないでください。2026-10-06のrepository変更でfrontend configを `wrangler.production.json` と `wrangler.test.json` へ分離し、Production deploy入口からtest D1 bindingを除外しました。2026-10-22 JSTのFrontend Version 28は`wrangler.production.json`だけを使用し、100% traffic、両Custom DomainのHTTP 200、D1その他のbindingなしを確認しました。Production API Version 6は`/premium/cancel`に加えて`/game-data`と`/game-data/claim`を公開します。実契約を使う購入・解約E2E、認証済みgame-data E2E、現VersionでのGA4 Realtime受信は未実施です。次回deploy前にも [Production infrastructure record](docs/PRODUCTION_INFRASTRUCTURE.md) の差分と許可条件を確認してください。

2026-11-06に追加したStudy Progressは、2026-11-17 JSTにAccount BのProduction `pomo-db`へMigration 0003を適用・read-only postflight検証し、同日にAccount B API、続いてAccount A frontendを配備しました。ユーザー向け表示はPomoですが、永続識別子は既存契約の`focus_sessions`と`focus_duration_seconds`を維持します。`users.study_time_zone`と`focus_sessions`を含む9-table inventory、D1 binding、未認証Study routeの401境界、公開`/study` artifactはCURRENT VERIFIEDです。認証済み同期と25分Pomo完了のProduction E2Eは未確認です。

2026-11-09のdata integrity remediationを含むAPI／frontend sourceは2026-11-17 JSTにProduction配備済みです。Pomo pending journal、Account Linking hydration gate、Web Locks非対応時のfail-closed、Study POSTのexact D1 receipt、owner付きatomic Game snapshotは公開artifactに含まれますが、認証済みruntime E2EはNOT VERIFIEDです。

ブーストモード修正は2026-11-17 JSTにAccount A frontendだけへ配備され、そのrelease artifactはVersion ID `538541d6-a351-4ee4-968b-b505010ee136`です。Debugと共有する1秒供給の公開marker、旧装飾Carrier markerの消失、Production API参照、Test marker不在、公開routeとheadless DOMをread-only確認しました。Account B API Worker、D1、binding、DNS、Secretは変更していません。認証済みPremiumアカウントでのBoost実操作はNOT VERIFIEDです。

Pomo insights、ユニークタイマー、Premium紹介表示の日英更新は2026-11-19 JSTに配備し、2026-11-20 JSTの後方互換releaseで既存の`focus_*` Database/API契約、Study browser履歴、`tomato-focus:*` Game key、標準`focus` event/CSSを復元しました。2026-11-25 JSTには承認済みHEAD `658b19ef91200a4d31d9eca8b6b741e642561110`をAccount A frontendだけへ配備しました。現行API Version `7832c2c9-50cf-4eb8-a30c-4c61e06b0491`とfrontend Version `52c7e9d1-b344-4964-b647-be30b26f6b56`は各100% trafficです。Frontend bindingなし、公開route／assets、Production API・日英・multi-tab・scrollbar markerをread-only確認し、fresh Guest ChromeでWaiting、Cancel、明示移譲、single writer、Timer継続を確認しました。Migration 0003の再実行、D1 write／schema変更、backend再配備はなく、認証済みowner/revision移譲、Premium／Boost移譲、forced renderer-crash recovery、既存browser dataの実操作はNOT VERIFIEDです。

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
