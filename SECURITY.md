# PomoTM セキュリティ運用方針

最終コード・設定確認日: 2026-11-24

本書は5つの正本ドキュメント群のうちセキュリティ境界を担当する。アプリケーション挙動は `SPECIFICATION.md`、Production実態は `docs/PRODUCTION_INFRASTRUCTURE.md`、導入は `README.md`、変更手順は `AGENTS.md` を正とする。

## 1. 現在の構成と通信境界

- 本番配備はNext.js static exportで生成した `out` をCloudflare Assetsから配信する。正規設定はD1 bindingを持たない `wrangler.production.json`、Worker名は `pomo-tm` である。Test専用の `wrangler.test.json` は別Worker名、workers.dev、test D1 bindingを使用し、Production Custom Domainを持たない。
- `src/app` に独自 `/api/*` Route HandlerやServer Actionsを追加せず、static exportを維持する。Stripe処理、認証済みgame-data、Study Progress APIを別Worker `pomo-tm-stripe-api`へ分離する。
- クライアント実行コードはD1 binding、`getCloudflareContext()`、D1クエリを使用しない。Account BのAPI WorkerだけがProduction D1 binding `DB`を使用する。API Wrangler設定はProductionをAccount B、`env.test`をAccount Aへ明示的に固定する。frontend Testの `pomo_db_test` bindingは `wrangler.test.json` にだけ定義し、Production deploy／dry-runは必ず `wrangler.production.json` を明示する。config指定を省略したfrontend deployを実行してはならない。
- 認証通信はFirebase Web SDKによるFirebase Authenticationへの直接通信である。Google popup、メール／パスワードログイン、登録、確認メール送信、ユーザー再読込を利用する。
- Premium購入・状態確認・期末解約予約時だけ、静的クライアントは公開設定 `NEXT_PUBLIC_PREMIUM_API_BASE_URL` の `/checkout` / `/premium` / `/premium/cancel` を `fetch` する。Firebase ID tokenとApp Check tokenはAuthorization用に送るが、localStorageへ独自保存しない。
- 認証済みgame-data同期も同じAPI originの `/game-data` / `/game-data/claim` を使用する。clientはUIDをrequest bodyやqueryへ入れず、Workerが検証済みFirebase ID tokenから所有者UIDを確定する。game-data routesは2026-10-22 JSTにProduction Version 6へ配備済みである。
- Study Progressは同じAPI originの `/study-progress` / `/study-sessions` を使用する。clientはUIDを送らず、Workerが検証済みFirebase ID tokenから所有者を確定する。`users.study_time_zone`と`focus_sessions`のProduction schema、Study routes、frontendは2026-11-17 JSTに配備され、2026-11-20 JSTに`focus_sessions`／`focus_duration_seconds`／制約／indexと後方互換APIをread-onlyで再検証・配備した。日付＋現地時刻帯集計とAdvanced Insights frontendも維持される。未認証Study GETはD1処理前に401で拒否することを再確認したが、認証済みE2EはNOT VERIFIEDである。
- `schema.sql`には`password_hash`、`accounts`、`sessions`等の既存汎用tableが残るが、現行のbrowser認証・API認可はFirebase Authentication、Firebase ID token、App Checkを正とし、WorkerはD1のpassword／Cookie sessionを認証根拠に使用しない。`rankings`と`user_items`も現行Workerの読書き対象ではなく、Game stateは`game_progress`へ保存する。
- `NEXT_PUBLIC_GA_MEASUREMENT_ID` に有効な公開Measurement IDが設定されたbuildは、Root LayoutからGoogle Analytics 4のGoogle tagを一度だけ読み込み、標準アクセス解析データをGoogleへ送信する。Measurement IDは公開識別子でありsecretではないが、PomoTM独自イベント、Firebase ID token、App Check token、Firebase UID、メールアドレス、ゲームデータをGA4へ送信しない。
- 現在、Cloudflare DashboardのRate Limiting設定済みとは判定しない。UIのボタン無効化、確認メール再送の60秒cooldown、localStorage値はセキュリティ上のRate Limitとして扱わない。
- `GET /premium` はHTTP methodだけを理由にREAD-ONLY監査へ使用しない。現在のWorker実装はユーザー行のupsertと、期限切れ時のPremium状態クリアを行い得る。Repositoryの `GET /study-progress` も、Production配備後はユーザー行のupsertと未設定タイムゾーンの初回設定を行い得る。`POST /checkout`、`POST /premium/cancel`、`POST /study-sessions`、`POST /webhook` もD1または外部サービスを変更し得る。

## 2. Firebase App Check

### 2.1 コード側の実装

- `src/lib/firebase.ts` は既存Firebase Appを `getApps()[0]` で再利用し、新規Appを二重初期化しない。
- ブラウザかつFirebase必須設定が存在するときだけ、公開環境変数 `NEXT_PUBLIC_FIREBASE_APP_CHECK_RECAPTCHA_ENTERPRISE_SITE_KEY` を使って `ReCaptchaEnterpriseProvider` を初期化する。
- App Checkは `getAuth()` より前に初期化し、token auto refreshを有効にする。
- static build、SSR相当のプリレンダー、設定未投入環境ではApp Checkを初期化しない。既存Firebase Authenticationのnull fallbackを維持する。
- reCAPTCHA Enterpriseのsite keyはWebクライアントへ配布される公開識別子でありsecretではない。実際の秘密鍵、サービスアカウント、Firebase Admin SDKはクライアントへ追加しない。
- Hot Reload時の二重初期化を避けるため、初期化済みApp Checkインスタンスをブラウザのruntime上で再利用する。

App Checkは正規Webアプリからの通信である可能性を高める追加層であり、認証、入力検証、Rate Limitingの代替ではない。正規ブラウザを操作する人間による悪用、attestation通過後の自動操作、DDoS、盗まれた有効セッション、将来APIへの過剰呼び出しを単独では防げない。

### 2.2 本番で必要なFirebase / Google Cloud Console設定

コードを配備しただけではenforcementは有効にならない。次の作業はConsole上で別途実施する。

1. Firebase AuthenticationをFirebase Authentication with Identity Platformへアップグレードする。Firebase公式仕様上、AuthenticationにApp Checkを適用するにはこのアップグレードが必要であり、料金体系と利用上限が変わるため事前確認する。
2. Google Cloud ConsoleでreCAPTCHA Enterprise APIを有効にし、checkboxではないWeb用score-based keyを作成する。
3. keyの許可ドメインを本番ホスト `pomotm.com` と `www.pomotm.com` に限定する。本番keyへ `localhost` を追加しない。
4. Firebase ConsoleのSecurity > App Checkで対象Web AppをreCAPTCHA Enterprise providerとして登録し、同じsite keyを設定する。
5. Cloudflareの本番build環境へ `NEXT_PUBLIC_FIREBASE_APP_CHECK_RECAPTCHA_ENTERPRISE_SITE_KEY` を設定して再deployする。公開site key以外のsecretは設定しない。
6. まずenforcementを有効にせず、App CheckのAuthentication metricsでVerified / Unverified trafficを監視する。Google popup、メールログイン、登録、確認メール、再送、ログアウトを本番で確認する。
7. 正規トラフィックがVerifiedになったことを確認後、Firebase ConsoleのSecurity > App Check > APIsからAuthentication enforcementを有効化する。反映には時間差がある。
8. Firebase AuthenticationのAuthorized domainsを本番ドメインへ限定する。開発用Firebase projectを分離できる場合は、本番projectから `localhost` を外す。
9. Email enumeration protectionを有効化し、Identity Toolkit APIのsign-in / sign-up関連quotaを実トラフィックに合わせて厳しく設定する。既存フローへの影響を検証してから適用する。

Identity PlatformのApp Check連携は公式資料上Pre-GA条件が示される場合がある。Firebase / Google Cloud Consoleに表示される最新の提供条件、地域、料金、quotaを本番有効化直前に確認する。

公式資料:

- <https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider>
- <https://firebase.google.com/docs/app-check/enable-enforcement>
- <https://firebase.google.com/docs/auth/faq-and-troubleshooting>
- <https://cloud.google.com/identity-platform/docs/admin/app-check-integration>
- <https://firebase.google.com/support/guides/security-checklist>

### 2.3 ローカル開発

- 本番とは別のFirebase projectとreCAPTCHA keyを推奨する。
- ローカルでenforced serviceを検証するときだけ `.env.local` の `NEXT_PUBLIC_FIREBASE_APP_CHECK_DEBUG=true` を使用する。コードはproduction buildでこのフラグを無視する。
- ブラウザconsoleに一度だけ表示される生成済みdebug tokenをFirebase ConsoleのManage debug tokensへ登録する。debug token自体を `.env*`、ソース、Cloudflare変数、ログ、ドキュメントへ保存しない。
- App Check debug tokenと `src/hooks/useDebugMode.ts` のゲーム用debug modeは完全に別物である。
- 本番keyの許可ドメインへ `localhost` を追加しない。漏えいしたdebug tokenはFirebase Consoleから直ちに削除する。

## 3. Cloudflare側の防御

静的Assets Worker `pomo-tm` は `./out` を配信する。Production API WorkerはPremium、game-data、Study、Webhook経路を公開する。Studyを含むWebhook以外の認証対象routeは完全一致Origin、Firebase ID token、App Check tokenを要求する。ProductionのVersion、endpoint、bindingは `docs/PRODUCTION_INFRASTRUCTURE.md` の状態分類に従う。

- `/checkout`、`/premium`、`/premium/cancel` は完全一致CORS origin、Firebase Authentication、Firebase App Checkをすべて検証する。
- `/checkout` はクライアントから金額・Price ID・UIDを受け取らず、Worker環境のPriceをStripe APIでJPY 240円・月額として再検証する。
- `/webhook` はraw body、`Stripe-Signature`、Worker secretを使うHMAC SHA-256検証に成功したeventだけを処理する。
- D1の `stripe_webhook_events` でevent IDを冪等化し、`stripe_event_created` で古いeventによる状態の先祖返りを防止する。
- Premiumは `active` / `trialing` かつ有効期限内だけtrueとし、success URL、React State、localStorageだけでは付与しない。
- `/premium/cancel` は認証済みUIDをD1検索キーにし、client指定のUID、Customer ID、Subscription IDを受け取らない。Stripe SubscriptionのCustomer、`metadata.firebase_uid`、Priceを再照合し、即時削除ではなく `cancel_at_period_end=true` の期末解約だけを行う。多重要求でも既に予約済みなら同じ状態を返す。

### 3.1 Premium entitlementの信頼境界

ProductionのPremium entitlementは次の検証経路だけを正規経路とする。

```text
Firebase Authentication User
↓
Firebase ID Token + Firebase App Check Token
↓
GET /premium
↓
PremiumStatus
↓
verifiedPremiumAccess
↓
isPremium
```

- クライアントは確認済みFirebase UserについてだけPremium APIを呼び、Firebase ID Tokenを `Authorization: Bearer`、App Check Tokenを `X-Firebase-AppCheck` で送る。Workerは両方を検証し、片方だけでは許可しない。
- Productionの `verifiedPremiumAccess` はPremium APIが返した `PremiumStatus.isPremium` から更新する。Checkoutのsuccess URLは再取得の合図であり、権限付与の根拠ではない。
- URLパラメータ、localStorage、sessionStorage、任意のclient-side State、手動の `isPremium = true`、未検証のStripe Checkout結果をProduction entitlementの根拠にしてはならない。
- `isPremium` は連続再生権限、Pomo完了時のボーナス自動取得、ブーストモード、Pomo insights、ユニークタイマーのクライアントUI権限である。Homeのブーストモードは既存の検証済み`isPremium`とgame hydrationを通過した場合だけ既存`useTimer`の高頻度供給を有効化し、照会失敗、logout、Free／Guest、アカウント切替時はStateをOFFへ戻す。URL、localStorage、debug modeを代替権限にせず、Boost状態とPreset状態も永続化しない。`/study`でも確認済みFirebase Userから既存`GET /premium`を取得し、成功した`isPremium = true`の場合だけ分析関数を実行する。localStorageやURLでPremiumを代替せず、照会失敗時は分析を生成しない。
- ブーストモードは静的client内でDebug Modeと同じ1秒間隔の既存トマト供給経路を選択する機能であり、新しいAPI、D1、Worker権限を持たない。通常供給と同じ認可済みgame mutation、Gold抽選、Carrier経路を使用し、UFO Debug、UFO永久解放、通常UFOイベントを有効化・代替しない。
- Pomo insightsは、認証済み本人へ既に返すStudy Progress応答へ、同じSession ID重複排除後の「日付＋IANA現地時刻帯」集計を追加して端末内でルールベース分析する。UTC `completed_at`や個別Session IDを新たに画面へ公開せず、旧API応答では時間帯分析を空表示にする。新しいprivileged endpoint、DB table、migration、外部AI API、第三者へのStudy履歴送信はない。Freeユーザーも本人の通常Study応答を受け取るが、Advanced Insights生成・表示は検証済みPremium状態でfail closedする。クライアントState自体はStripe、D1、解約APIなどのサーバー権限を付与せず、サーバー側操作は毎回TokenとD1上のSubscription状態を検証する。
- ユニークタイマーは静的client内の既存Timer時間だけを選択し、API、D1、Stripe、Firebase、Reward権限を追加しない。50／90分Presetは検証済み`isPremium`だけが選択でき、Premium喪失時はClassicへfail closedする。実行中の残り時間は認可State変更で短縮せず、次の安全な遷移からClassicを使用する。D1の25分固定Study契約を守るため50／90分完了を25分Sessionとして送信しない。
- Home／Study共有runtimeは確認済みFirebase Userと単一の`useStudyProgress` instanceを両画面へ提供するだけであり、UID検証、App Check、API authorization、Guest／account storage key、outbox、D1所有権境界を変更しない。parallel routeによるHome runtime保持はクライアント内のlifecycle制御であり、新しい権限や永続化経路を追加しない。
- Premium APIの `isPremium`、`premiumUntil`、`cancelAtPeriodEnd` を現在状態として扱う。`cancelAtPeriodEnd = true` は期末解約予定であり、`isPremium = true` かつ有効期限内である間はPremium特典を維持する。期限到来後またはAPIがfalseを返した後はPremiumとして扱わない。
- Repositoryは手動広告unitおよび空の広告placeholderをrenderしない。AdSense共通scriptはホームルートだけで `afterInteractive` loadし、Privacy、Terms、404等の別ルートではloadしない。Premium entitlementの照会・失敗を広告配信の根拠には使用しない。同じホームURL上のLogin、Settings、Shop、Premium、Reward等のモーダル状態だけではAuto Adsの停止を保証できないため、AdSense管理画面側の設定とProduction配信状態を別途確認する。

### 3.2 Developmentとボーナスの境界

- Developmentには `IS_DEVELOPMENT` 配下の `devPremiumState` でStandard / Premium UIを検証するDEV Premium Debugが存在する。これはProduction entitlementとは別の検証機構であり、Productionの契約状態、D1、Stripe Subscriptionを変更しない。
- DEV Premium Debugの挙動をProductionへ持ち込まず、Production buildでURLパラメータ、Storage、任意Stateによる代替判定を追加しない。
- `isBonusBreakMode` はPremium entitlementではなく、現在のBreakセッションに対するゲームモードStateである。Standardは5秒の疑似広告動画完了によりボーナスを取得でき、Premiumは同じボーナスを広告動画なしでPomo完了時に自動取得する。
- UI上の「Premium Mode」はPremiumによるボーナス自動取得特典の名称であり、別の認可状態ではない。`PhysicsCanvas`はPremium契約を判定せず、`isBonusBreakMode === true` かつBreak中であることだけをゲーム挙動へ使用する。
- Standardが広告動画からボーナスを取得できることは、Production Premium entitlementの偽装や漏えいではない。Premiumの差分は、動画なしの自動取得、連続再生、ブーストモード、Pomo insights、ユニークタイマーである。

Cloudflare Dashboard上のWAF、Bot、Rate Limiting設定はこのリポジトリから設定済みとは判定しない。利用可能な機能と料金は契約planおよび最新Consoleで確認する。

### 3.3 Game dataの所有権・競合境界

- `/game-data`と`/game-data/claim`は完全一致Origin、Firebase ID token、App Check tokenをすべて検証し、検証済みUID自身の`game_progress`行だけを読書きする。client指定UID、email、guest IDを受け取らないため、他ユーザーのrowを指定するIDOR経路を設けない。
- `POST /game-data/claim`は`INSERT ... ON CONFLICT DO NOTHING`で既存アカウントデータを上書きしない。既存データとGuestデータが併存する場合、Frontendは選択完了までD1 writeを行わない。
- `PUT /game-data`は1以上の`expectedRevision`一致を必須とし、一致しなければ409で拒否する。成功応答はatomicな`UPDATE ... RETURNING`で当該更新が生成したsnapshot/revisionだけを返し、後続clientの更新を自分の保存結果として返さない。409を受けたclientは自動上書き・自動mergeせず、最新D1と端末データの明示選択へ戻る。
- JSON bodyは8KiB以下、schema versionは1、countとitemは0〜`Number.MAX_SAFE_INTEGER`の安全な整数、buff stateと残時間は整合、unlockはbooleanであることをWorker側で再検証する。標高はFrontendとWorkerが共有するSafety Envelope（有限、0以上、現在1,000,000m以下）を満たす場合だけclaim／updateで受理する。これは通常進行のゲーム仕様上限ではなく、異常値を通常同期から隔離するData Protection境界であり、50,000を所持上限として導入しない。
- 認証owner/sessionの切替またはgame hydration中はgame-data mutationを停止する。タイマーは残時間を保持して一時停止し、ownerとsession generationが一致したhydration完了後だけ再開するため、hydrate前のStateを後着snapshotで失わせず、旧ownerの進行を新ownerへ持ち越さない。
- Firebase ID token、App Check token、生UIDは独自localStorageへ保存しない。端末cache所有者はUIDのSHA-256 hashで分離するが、hashは認証・認可の根拠ではなく、サーバー認証を代替しない。
- ログアウト／UID切替時は前ユーザーのactive game stateをGuestや別ユーザーへ引き継がない。UID別dirty cacheは送信失敗からの回復用に保持し、D1 revision照合なしに送信しない。
- D1読込み失敗時のUID別cache fallbackでもowner hashをactive dataとともに保持し、未確認cacheをGuest ownershipへ降格させない。D1 ownershipを再確認するまではaccount writeを有効化せず、ログアウト時にactive keysを消去する。
- owner session変更時はCanvasをsession generationで再生成して前ユーザーのMatter.js Worldとsnapshot外runtime stateを破棄する。競合解決の非同期処理は開始時UID・auth generation・snapshotを固定し、各await後とD1 mutation直前にsession一致を検査するため、切替後のsnapshotを旧UIDへ送信しない。
- `game_progress` migrationは明示許可、live schema review、対象ファイルのSHA-256再照合を経て2026-10-22 JSTにProductionへ適用され、READ-ONLYで全カラム、PRIMARY KEY、NOT NULL、CHECK、`users(id)`への`ON DELETE CASCADE`を再検証した。同日にWorker Version 6を先行配備・検証してからFrontend Version 28を配備・検証した。Productionに`d1_migrations` tableはなく、恒久的なmigration履歴はNOT VERIFIEDである。

### 3.4 Web application security

#### Study履歴の所有権・冪等性・タイムゾーン境界

- `/study-progress`と`/study-sessions`は完全一致Origin、Firebase ID token、App Check tokenをすべて検証し、検証済みUID自身の`focus_sessions`だけを読書きする。client指定UID、email、guest IDを受け取らない。ユーザー向けPomo表現と、配備済みDatabase/API識別子の`focus_*`は意図的に分離する。
- `(user_id, session_id)`複合primary keyと`ON CONFLICT DO NOTHING`により、network retry、再読込、Guest再importで同一Sessionを二重登録しない。別ユーザーは同じSession IDを持てるが、互いのrowへアクセスできない。
- POSTは64KiB・100件以下とし、UUID v4、canonical UTC ISO-8601、1,500秒、`completed`、2020年以降かつ現在から5分を超えて未来でない時刻をWorker側で検証する。clientのlocalStorage検証だけを信頼しない。
- `users.study_time_zone`は有効なIANA zoneだけをWorkerが初回設定する。`UPDATE ... WHERE study_time_zone IS NULL RETURNING`により競合端末の一方だけが初期化し、以後browser headerで自動上書きしない。固定offsetは保存・使用しない。
- 日付集計はUTC `completed_at`と保存済みIANA zoneから`Intl.DateTimeFormat`で算出し、DSTを反映する。Guest importでもtimestampを変更せず、account zoneで再集計する。
- Guest履歴は端末localStorage、認証済み未送信履歴はSHA-256 owner hash別outboxへ保存する。Pomo完了時は最初の非同期lock待機より前にGuestまたはowner hash別の個別pending journalを同期保存・読戻し検証し、対応履歴／outboxへの保存確認後だけjournalを除去する。生UID、Firebase ID token、App Check tokenはStudy storageへ保存しない。UID切替時は前所有者の表示集計を消去するが、そのownerのjournal／outboxは別ownerへ移さず回復用に保持する。import成功確認前にGuest／outbox記録を削除しない。
- Guest importは、表示Account、mask済みUID、件数、合計時間への明示確認を認可境界とする。確認時にowner hash固定の復旧transactionをlocalStorageへ書込み・読戻し検証し、100件単位の各POST前後と最終GET前後で現在のFirebase UID一致を確認する。WorkerはPOST後に同じ認証UIDのD1 rowをSession ID、UTC timestamp、duration、statusで再照合し、clientはchunk全件のexact receiptが揃うまでcursorを進めない。Aggregate GETはSession保存証明として使用しない。失敗、offline、logout、UID切替ではGuest元データとtransactionを保持し、別UIDへretargetしない。cleanupは全receiptと最終集計取得の成功後に対象Session IDだけへ限定する。
- Google provider collisionではpending credentialと衝突emailをメモリ内だけに保持し、同じemailの既存メール／パスワードAccountの本人確認後に `linkWithCredential()` を行う。再認証開始前からlink成功または確認済みsign-outまでapplication-wide gateでGame claim／同期、Study import／同期、Premium hydrationを停止する。再認証emailとlink前後のFirebase UID一致を必須とし、同一emailだけによるUID／D1／Premium／Game／Studyの自動mergeを禁止する。`credential-already-in-use`等では別credentialへ自動sign-inせず、link失敗時の途中sessionはsign outし、sign-outを確認できなければfail-closedを維持する。
- Game DataをAccount snapshotで置換する前に、Gold balance、累計Gold、tomato counts、buffs、items、unlocks、max altitudeを含むGuest snapshot全体をowner hash別backupへ保存・検証する。backup失敗時は置換を中止し、復旧は既存revision付き競合選択を再利用する。自動mergeは追加しない。
- Active Game Dataはowner hashとgenerationを含む単一のcanonical localStorage snapshotへatomic commit・読戻し検証してから既存keyへ互換mirrorする。待機tabは現在の認証ownerに一致したcanonical storage eventだけを採用し、途中write、破損、別UID、古いevent payloadをStateへ反映しない。canonical commit失敗時は直前の正常generationとGuest backupを保持する。
- Game snapshotの構造と標高は別々に検証する。標高だけが異常なsnapshotは全体を破棄せず、元のcanonical／legacy／owner cache／backup／D1 dataを保持したままQuarantineし、runtime mutation、自動localStorage mirror、Guest claim、Account cache更新、D1同期をfail-closedにする。D1 GETは既存の異常rowをRecoveryへ渡せるよう構造を検証して返すが、claim／PUTは異常標高を400で拒否する。
- Altitude Recoveryはユーザーの明示操作、同一owner hash、現在のauth generation、canonical generationまたはcache内容、最新D1 revisionの一致を再確認する。修復は検証済み最新snapshotの`maxAltitude`だけを置換し、Gold balance、累計Gold、tomato counts、items、buffs、unlocksその他のfieldが不変であることと保存結果を検証する。競合、owner変更、保存失敗時はQuarantineを解除せず元snapshotを維持し、自動mergeや別owner候補の利用を禁止する。
- 複数タブのclient read-modify-writeはWeb Locksで直列化する。localStorage leaseは原子的fencingを保証できないため実行経路から除外し、Web Locks非対応／取得失敗時はGame mutationとStudy journal移送／import／cleanupをfail-closedにする。Game writerの操作移譲はユーザー承認後のBroadcastChannel要求に限定し、旧writerがmutationを閉じてowner付きcanonical snapshotを再検証・保存し、認証済みdataのrevision付きserver保存まで成功した後にだけWeb Lockを自発的に解放する。新writerはexclusive lock取得、owner一致、canonical再Hydrationが完了するまでmutationを開始しない。Lockの強制解除、同時writer、異Owner混合、Quarantine／競合中の移譲、保存失敗時の解放を禁止し、無応答・複数要求・revision競合はfail-closedにする。Timer handoff payloadはBroadcastChannel内だけで使用し、Storage Key／Snapshot形式には追加しない。serverのrevision／409とStudyの複合primary keyは維持するが、client single-writer保証の代替とは扱わない。
- Migration `0003_study_progress.sql`、Study Worker、frontendは2026-11-17 JSTにbackend-firstでProduction適用・配備済みである。API Version、D1 binding、Secret binding名、未認証401境界を確認してからfrontendを配備した。認証済みStudy E2Eは未実施であり、実ユーザーデータを監査目的で変更しない。
- My Study Cardは既存の表示済みStudy集計と現在所持Goldをclient-side Canvasへ描画するread-only機能であり、画像生成用Backend、upload、Analytics event、Storage Keyを追加しない。アプリ利用時間や個人情報を推測・挿入せず、表示項目はユーザーが明示選択する。PNG download／clipboard／Web Share／外部share dialogはbutton操作時だけ開始し、外部サービスへ渡した後の公開範囲と保持は各サービスの利用者設定に従う。

- Reactの通常のtext renderingを使用し、現在の `src` に `dangerouslySetInnerHTML` はない。将来HTMLを挿入する場合は信頼境界とsanitizationを別途設計する。
- アプリ独自のCookie認証やsession Cookieは使用せず、Premium APIはBearer形式のFirebase ID tokenとApp Check tokenを必須とする。このため通常のCookie自動送信型CSRFを主要な認証モデルとはしないが、完全一致Origin検証を外したり、tokenをURLへ移したりしてはならない。
- Content Security Policy、Cloudflare WAF、Bot対策、Rate Limiting、Production security headerの実設定はリポジトリからCURRENT VERIFIEDにできず、`NOT VERIFIED` とする。
- Stripe WebhookだけはCORS認証ではなく、生bodyと署名timestampを含むHMAC SHA-256検証を信頼境界とする。Webhook endpointへ監査目的のPOSTを送らない。

Stripe APIを公開する前、および将来APIを追加する場合は次を必須とする。

1. `/api/*` をCloudflare Workerまたは別の認証済みbackendとして明示的に設計し、static exportとの配備境界を再評価する。
2. Cloudflare Rate Limiting ruleを `/api/*` のmethodとendpoint単位で設定する。閾値を推測で固定せず、正常トラフィックを計測して設定する。
3. WAF managed rules、必要に応じたBot対策、DDoS protectionの適用範囲を確認する。
4. Firebase ID tokenをサーバー側で検証し、認証済みユーザーと権限を確認する。クライアントから渡されたuser IDを信用しない。
5. `X-Firebase-AppCheck` tokenをサーバー側で検証する。Authentication tokenとApp Check tokenの片方だけで許可しない。
6. schema validation、文字数・数値範囲・許可値、payload size、Content-Type、methodをサーバー側で検証する。
7. endpoint別・user別・IP等の多層quotaを設け、高コスト処理へ追加上限を設ける。
8. secretやtoken本文を記録せず、request ID、拒否理由、quota到達、課金指標を監視・警告できるログを用意する。
9. D1はWorker側bindingからのみ利用し、ブラウザへbindingや管理資格情報を露出しない。

推奨ルールの概念例は「`/api/*` を対象に、短時間burstと長時間sustained rateの両方を制限し、超過時は429またはchallenge」とする。具体的閾値やCloudflare機能名は契約planと実測値を確認して決める。

## 4. コスト・quotaリスク

金額や無料枠は変更されるため、以下はすべて本番有効化時に公式Consoleで要確認とする。

| 対象 | 現在の利用 | 主なリスク | コードで軽減できる範囲 | Console / 契約で必要な確認 |
| --- | --- | --- | --- | --- |
| Firebase Authentication | Google、メール／パスワード、確認メール | account creation、sign-in、verification emailの大量実行、Identity PlatformのDAU/MAU、quota枯渇 | App Check token付与、既存入力検証と60秒UI cooldown | Identity Platform料金、Identity Toolkit quota、メール送信quota、budget alert、email enumeration protection |
| Firebase App Check | reCAPTCHA Enterprise provider | token refresh頻度、誤判定、未登録App遮断 | token auto refresh、browser-only初期化、既定TTLを不用意に短縮しない | metrics、risk threshold、TTL、Authentication enforcement |
| reCAPTCHA Enterprise | App Check attestation | assessment増加によるquota消費・従量課金 | 不要な再初期化を避ける | Google Cloud Billing、assessment quota、budget alert、許可ドメイン |
| Cloudflare Assets / Workers | `out` の静的配信、Stripe専用API | 静的トラフィック、API request、Stripe/Firebase外部照会 | API責務分離、認証・App Check・入力検証 | plan limits、WAF / Bot / Rate Limiting、Worker observability、通知設定 |
| Google AdSense | 外部広告script | 広告配信側のポリシー・通信 | アプリ固有API費用の防御対象外 | AdSense Consoleとポリシー |
| Google Analytics 4 | Google tagによる標準アクセス解析 | 外部通信、Cookie等、計測量と保持設定 | Root Layoutで一度だけ初期化し、独自イベントとPII送信を追加しない | GA4 Data Stream、Enhanced Measurement、データ保持、Realtime、Googleのポリシー |
| D1 | Account B API WorkerがSubscriptionと認証済みgame dataを扱う | Webhook再送、状態照会、game saveによるread/write増加 | 署名検証、event ID冪等化、30秒単位game save、revision競合検出、必要最小限のquery | 本番schema差分、read/write/storage quota、backup・budget運用 |
| Stripe | 月額Premium Checkout / Subscription | 不正Checkout、Webhook偽装、重複event、決済状態の不整合 | サーバー固定Price、署名検証、D1冪等化、正規状態の限定 | Product/Price、Webhook endpoint、test/live secret分離、税・返金・顧客対応 |

Firebase Authentication、App Check、reCAPTCHA Enterprise、Cloudflareの最新料金・無料枠・quotaは「要Console確認」であり、この文書の数値を課金判断に使用しない。

## 5. Secret、PII、Git管理

- Stripe Secret Key、Stripe Webhook Secret、Cloudflare API token、Firebase private credential、private key、password、password hashの値、Firebase ID token、App Check token、Cookie、実ユーザーのemail／ID、Production実レコードをMarkdown、source、ログ、fixtureへ記録しない。
- Firebase Web API key、reCAPTCHA site key、GA4 Measurement ID、Stripe Price ID、Cloudflare Account／Worker／D1 resource IDはクライアントまたは運用上の公開識別子であり、それ自体をsecretと誤認しない。ただし不要な複製を避け、秘密鍵と組み合わせない。
- `.env*`、`.dev.vars`、秘密鍵、credential類は `.gitignore` で追跡対象外にする。`.env.example` はplaceholderとvariable名だけを保持し、実値をコピーしない。
- Worker secretはCloudflare secret storeで管理し、文書には `secret exists=yes` のような存在確認だけを記録する。Gitへ追加する前にdiffとsecret／PII scanを行う。
- Production変更、D1 write、migration、Worker deploy、Cloudflare／Stripe／Firebase／DNS／secret変更は、対象writeへの明示的なユーザー許可なしに実行しない。READ-ONLY監査とwriteを明確に分離する。

## 6. リリース時チェックリスト

- `NEXT_PUBLIC_FIREBASE_APP_CHECK_RECAPTCHA_ENTERPRISE_SITE_KEY` はFirebase Consoleへ登録した本番用公開site keyと一致している。
- production buildでは `NEXT_PUBLIC_FIREBASE_APP_CHECK_DEBUG` が未設定または `false` であり、debug tokenがbundle、環境変数、ログに存在しない。
- GA4を有効にするproduction buildでは `NEXT_PUBLIC_GA_MEASUREMENT_ID` がGoogle Analytics Data Streamの正式な `G-` 形式の値と一致し、Enhanced Measurementのbrowser historyに基づくページ変更計測を確認する。
- App Check metricsで正規のGoogle／メール認証リクエストがVerifiedになっている。
- enforcement前後でGoogle login、メールlogin、登録、確認メール、60秒再送cooldown、logoutを実機確認している。
- Authorized domains、email enumeration protection、Identity Toolkit quota、billing budget alertをConsoleで確認している。
- 静的配備前に `wrangler.production.json` のWorker、Account、assets、Custom Domain、bindingsをdry-runでレビューし、D1／KV／R2／Queue／Service／Durable Object bindingおよび不要なvars／secretsがないことを確認する。`wrangler.test.json` をProduction deployへ使用しない。
- Account B API WorkerだけがProduction D1 bindingとStripe secretを持ち、frontendへsecretを設定していない。
- API Production操作ではAccount B専用の認証profileを使用し、Account A用の `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` を同じprocessへ残さない。Repositoryの `account_id` 固定は誤Account deployをfail-closedにする境界であり、認証情報の権限や正当性を証明しない。Test操作は `--env test` とAccount A用認証を明示する。
- Production D1 schemaをread-onlyで取得し、migrationとの差分をレビューする。migrationが未適用ならその状態を明記し、適用済みと推測しない。明示許可を得て適用した場合だけ、再度read-only検証して正本をCURRENT VERIFIEDへ更新する。
- Stripe test modeでCheckout、cancel、署名検証、event再送、active、past_due、canceled、期限切れを確認している。
- `/checkout`、`/premium`、`/premium/cancel` へCloudflare Rate Limiting、WAF、監視、request/error alertを設定している。
- `/game-data`と`/game-data/claim`についてもmethod別Rate Limiting、WAF、request/error/409監視を検討し、正常な30秒単位同期と再ログイン復旧を遮断しない閾値を実測している。
- ProductionのPremium特典（ブーストモード、Pomo insights、ユニークタイマーを含む）が認証済み `/premium` の `isPremium` に従い、URL・Storage・Checkout復帰だけでは有効にならないことを確認している。
- DevelopmentのDEV Premium DebugがProduction buildのentitlement根拠にならず、`cancelAtPeriodEnd = true` でも期間内かつ `isPremium = true` の間は特典が維持されることを確認している。
- `STRIPE_SECRET_KEY`と`STRIPE_WEBHOOK_SECRET`はStripe専用Worker secret storeだけにあり、静的build環境とclient bundleには存在しない。
- 5つの正本ドキュメントへの影響を確認し、該当文書を同じ変更セットで更新している。
