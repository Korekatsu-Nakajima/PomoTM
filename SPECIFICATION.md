# プロジェクト仕様書

最終コード・設定確認日: 2026-11-24

本書は、PomoTM / Tomato Pomo の現在のリポジトリ実装を将来の開発者およびAIへ共有し、デグレードや過去仕様への先祖返りを防止するための基準文書である。会話履歴や過去の要件ではなく、現在のソースコードを正として記載している。

本書は5つの正本ドキュメント群のうち、アプリケーション仕様を担当する。セキュリティ境界は `SECURITY.md`、Production実環境は `docs/PRODUCTION_INFRASTRUCTURE.md`、導入手順は `README.md`、変更運用は `AGENTS.md` を正とする。

## 0. 仕様保護の原則

- Matter.js の物理ステップ、イベント配列、Body管理Set、描画順、カメラ更新順は相互依存している。`PhysicsCanvas.tsx` を変更する場合は、単独の処理だけを見て順序を変えてはならない。
- `Matter.Engine.update(engine, safeDelta)` はタイマーの再生・停止とは独立して毎フレーム実行する。ページが非表示の場合も、`Engine.update` 実行後に描画処理をスキップする順序を維持する。ただし、Homeからsoft navigationした `/study` の表示中は専用suspensionが `Engine.update` より前でreturnし、Matter Worldを保持したままPhysics／Collision／Renderを停止する。このStudy suspensionとbrowser visibility制御を混同しない。
- 現在の物理デルタ上限は `16.666ms` である。過去資料にある `33.33ms` へ戻してはならない。
- タイマー・React Stateの最新値は、長寿命なMatter.js描画クロージャへ `Ref` 経由で渡している。この同期構造を通常のクロージャ参照へ安易に置換しない。
- 個別トマトの座標は永続化しない。保存・復元対象はカウント、所持金、アイテム所持数、バフ、アンロック、最高標高、カメラ状態である。
- `src/app/(runtime)/page.tsx` のレイヤー順、モバイル時のCanvas開始位置、共通フッターの左下配置を維持する。

## 1. アプリ概要・主要機能

### 1.1 技術構成

- Next.js App Router 16系、React 19、TypeScript strict mode。
- Tailwind CSS 4系を `src/app/globals.css` から読み込む。
- Matter.js 0.20系をCanvas物理演算に使用する。
- UIアイコンは `lucide-react` を使用する。
- Vercel AnalyticsとVercel Speed Insightsのpackageおよびcomponentは使用しない。Google Analytics 4は公開環境変数 `NEXT_PUBLIC_GA_MEASUREMENT_ID` に有効な `G-` 形式の値があるbuildで、Root LayoutからGoogle tagを全ページ共通で一度だけ `afterInteractive` loadする。標準のページビュー計測を使用し、PomoTM独自のカスタムイベントは送信しない。Firebase Analyticsは初期化しない。
- パスエイリアスは `@/* -> ./src/*`。
- 開発アクセス許可は `localhost:3000` と `192.168.56.1`。

#### SEOメタデータ

- Primary Marketである米国向けに、Root LayoutのMetadataでPomoTMをgamified Pomodoro study timerとして自然な英語で案内する。日本語検索向けの「ポモドーロタイマー」「勉強タイマー」もkeywordsに維持する。
- Open Graphは `website`、primary locale `en_US`、alternate locale `ja_JP`、サイト名 `PomoTM`。Twitter Cardは `summary_large_image` とし、両方に英語タイトルと説明文を設定する。localStorageの言語設定はstatic Metadataを切り替えない。

### 1.2 タイマー

| 項目 | 現在値・挙動 |
| --- | --- |
| 集中 | 既定25分。Preset選択時は50分または90分 |
| 休憩 | 既定5分。Preset選択時は10分または15分 |
| 更新周期 | 250msで期限時刻との差分から残り秒を再計算 |
| 集中時の通常供給 | 5〜10秒のランダムな再帰 `setTimeout` |
| Debug／Premium Boost高頻度供給 | 集中かつ再生中に、通常供給へ加えて1秒間隔 |
| Pause | 残り時間を期限から再計算し、タイマー・通常供給・デバッグ供給を停止 |
| Reset | Pause後、現在モードの初期時間へ戻す |
| モード切替 | Pause中は即座に選択モードの初期時間へ戻す。実行中に別モードを選ぶ場合は日英の確認ダイアログを表示し、承認後だけPause・リセットして切り替える。同じモードの再選択は何もしない |

- 集中完了時は、完了コールバックを呼び、トマトを1回供給し、休憩へ切り替えて内部的には再生状態を維持する。
- Standardでは `page.tsx` 側が集中完了を検知してリワードモーダルを開き、直後に休憩タイマーを一時停止する。Premiumではリワードモーダルを表示せず、ボーナスを自動取得して休憩の再生状態を維持する。
- 連続再生はボーナスとは別機能である。Premiumかつ連続再生を有効にした場合だけ、Break完了後も停止せずPomoへ戻り、通常供給とデバッグ供給のスケジュールを再開する。
- `canUseAutoSwitch = isPremium` とし、Standardではfalse、Premiumではtrueである。`canUseAutoSwitch` がfalseになった場合は自動切替StateとRefを即座にOFFへ戻し、UI操作を無効化する。
- Spaceキーは再生／一時停止を切り替える。キーリピート中、リワードモーダル表示中、動画再生中、入力要素・選択要素・ボタン・contenteditableにフォーカス中は無効。アイテムトーストは操作を遮らない。
- ブラウザタイトルは `MM:SS · 集中` または `MM:SS · 休憩` に更新する。
- 初期状態はPauseであり、ユーザーの再生操作で開始する。セッションはPomo／Breakを遷移するタイマーであり、現在の実装にゲームオーバー、総合score、high score、実績（achievement）システムはない。進行指標はトマト数、Gold、最高標高、アイテム、バフ、永久解放である。
- Timer PresetはClassic Pomodoro（25分／5分）を全ユーザー、Deep Pomo（50分／10分）とLong Pomo（90分／15分）を検証済みPremiumユーザーへ提供する。Preset変更はPause中のPomoモードでだけ許可し、実行中の残り時間、Break、終了イベント、供給、連続再生、Boostを変更途中で書き換えない。
- Presetはruntime Stateであり新しいlocalStorage keyを持たない。Reload後はClassicへ戻る。Premium entitlement喪失時は選択をClassicへfail closedし、実行中の残り時間は保持したまま次の遷移から25分／5分を使用する。
- Study ProgressとProduction D1は25分完了だけを保存する既存契約を維持する。Deep Pomo／Long Pomo完了を25分Sessionへ置換したり、架空の複数Sessionへ分割したりしないため、50分／90分Presetは現在のStudy Progress記録対象外である。Reward抽選とPomo完了イベントの既存経路は変更しない。

### 1.3 リワード動画、ボーナス、Premium Mode

- ゲーム内部で実際に使用する休憩中のゲームモードStateは `isBonusBreakMode` である。独立した `isPremiumMode` / `isPremiumBreakMode` は持たず、`PhysicsCanvas`もPremium entitlementそのものではなく `isBonusBreakMode` とBreak状態だけを参照する。
- StandardではPomo完了時にリワードモーダルを表示し、休憩タイマーを一時停止する。「動画を見てボーナス獲得」は5秒の疑似広告動画を開始する。完了時は `openPendingItemReward(true)` により `isBonusBreakMode = true` としてボーナスを開始し、スキップ時は `openPendingItemReward(false)` により通常Breakを開始する。どちらもリワードモーダルを閉じ、アイテム獲得トーストを表示し、休憩タイマーを再開する。
- PremiumではPomo完了時に広告動画を表示せず、`openPendingItemReward(true, false)` によりボーナスを自動取得する。第2引数の `resumeTimer = false` は、広告動画用の再開処理を重複実行しないための指定であり、`useTimer` がPomoからBreakへ移行した際の再生状態を維持する。
- 商品・UI上の「Premium Mode」は独立したゲーム内Mode Stateではなく、「Standardが広告動画視聴で取得できるボーナスを、Premiumでは動画なしでPomo完了時に自動取得できる」特典の名称である。ボーナスは実際のゲームモード、Premium Modeはその自動取得特典を示す商品表現として区別する。
- Pomo完了時にDouble Drop 40%、Balloon / Rocket Boost 40%、Gold Boost 20%の1回抽選を行い、その結果を保留中の報酬として固定する。動画完了・スキップ・Premium自動取得のいずれでも同じ保留アイテムを付与する。
- トースト表示時に保留中のアイテムをインベントリへ1回だけ加算する。`pendingItemRewardRef` と `itemRewardGrantedRef` で抽選結果を固定し、二重付与を防ぐ。
- アイテムトーストはアイテム名・Lucideピクトグラム・効果説明を即時表示し、1.5秒後にフェードを開始して2秒後に自動で閉じる。手動の開封・受取操作は持たない。
- ボーナス中かつ休憩タイマー再生中は、1.5秒間隔でトマトを供給する。Gold基本確率は通常1%に対して10%、Giant確率は通常2%に対して30%となる。Gold Boost有効時は各モードのGold確率を2倍にする。
- ボーナス中はアイテム有効時間の減算を継続する。通常Breakでは減算を停止する。
- ボーナス状態は、休憩完了、残り0、モード切替、リセット、Pomoへの遷移時に消去する。
- 広告動画・アイテムトースト表示中もMatter.jsの `Engine.update` は停止しない。

### 1.4 トマト抽選仕様

色抽選とサイズ抽選は独立しているため、金色かつ巨大などの組み合わせが成立する。

| 抽選 | 通常 | ボーナス休憩 | Gold Boost有効時 |
| --- | ---: | ---: | ---: |
| 金トマト | 1% | 10% | 各モードの2倍（2% / 20%） |
| 極小 | 1% | 1% | 変更なし |
| 巨大 | 2% | 30% | 変更なし |
| 通常サイズ | 97% | 69% | 変更なし |
| 初期完熟 | 非Goldの4% | 非Goldの4% | 変更なし |
| Dud直接スポーン | なし | なし | なし |

- 通常半径は基準 `20〜25px` に `0.92〜1.08` の個体差を掛ける。
- 極小はさらに `0.3〜0.4` 倍、巨大は `2.5〜3.0` 倍。
- 飛行機・ロケット用のMediumは基準半径に `1.4` と個体差を掛ける。
- 親から明示的なGold値が渡された場合は色の再抽選を行わず、その値を維持する。
- `CONFIG.goldenChance = 0.01` は存在するが、現在の供給抽選は `SUPPLY_GOLDEN_CHANCE` / `BONUS_BREAK_GOLDEN_CHANCE` を使用する。

### 1.5 トマトの物性

- Body形状は常に `Bodies.circle`。扁平な物理Bodyは使用しない。
- 基準密度は `0.001 * radiusRatio`。Goldはさらに3.5倍。
- 共通設定は `frictionStatic: 1.0`、`frictionAir: 0.02`、`slop: 0.05`、`sleepThreshold: 30`。

| 種類 | restitution | friction |
| --- | ---: | ---: |
| Standard | 0.25 | 0.60 |
| Medium | 0.20 | 0.55 |
| Giant | 0.10 | 0.50 |
| Gold（サイズを問わず優先） | 0.05 | 0.30 |

- 生成時に小さなランダム角速度を与える。
- 下層中央は反発0・摩擦0.9、側面シェルは反発0.075・摩擦0.3へ動的に調整する。

### 1.6 完熟・感染・破裂

- 初期完熟トマトは非Goldの4%。初期完熟には長時間の感染無敵タイマーを設定しない。
- 完熟トマトは衝突開始時のみ、相対速度、相手質量、自重圧力から破裂判定する。`collisionActive` は使用しない。
- `pressureLoad` は最大250、毎フレーム相当で0.94倍に減衰する。
- 基礎耐久値はStandard 4、Medium 12、Giant 40、Gold 60。
- 実効耐久値は `max(1, baseDurability - pressureLoad * 0.6)`。
- 衝撃力は `other.mass * relativeSpeed`。圧力が基礎耐久値の2.5倍以上の場合も破裂する。
- 破裂時は5〜10個の赤い果汁パーティクルを生成し、BodyをWorldと全管理Set／描画キャッシュから除去する。
- 破裂時の感染判定はその瞬間の1回のみ。感染半径は破裂元半径の2倍、候補ごとの感染率は10%。半径による確率補正はしない。
- 感染対象は非Gold・未完熟・未破裂のトマト。Static / Dynamicを問わない。
- 後発感染時のDud確率は1%。Dudの耐久値は100倍。
- 後発感染の破裂待機時間は以下の分布。
  - 50%: 10〜30秒未満。
  - 25%: 30〜60秒未満。
  - 25%: 60〜290秒を10秒刻みで均等選択。
- 感染トマトの時限破裂では周囲Static Bodyを動的化しない。感染由来ではない衝撃破裂では、半径3倍の近傍を起こし、125px以内のStatic CoreをDynamicへ戻す処理がある。
- 無敵時間中のリング／パルス描画は存在しない。

### 1.7 Matter.jsエンジンと安全装置

- エンジン設定:
  - `enableSleeping: true`
  - `positionIterations: 10`
  - `velocityIterations: 8`
  - gravity: `{ x: 0, y: 1.05 }`
- 描画ループは `requestAnimationFrame`。
- 毎フレームの順序は概ね次の通り。
  1. `rawDelta` を算出し `safeDelta = min(rawDelta, 16.666)`。
  2. ページ非表示時の演出用 `frameDelta` を0にする。
  3. `Engine.update(engine, safeDelta)` を必ず実行。
  4. ページ非表示なら次フレームを予約して描画・イベント更新を終了。
  5. 完熟遷移、感染タイマー、圧力減衰、イベント、カメラ、描画を更新。
- `beforeUpdate` と `afterUpdate` の両方で全World Bodyの有限数チェックを行う。
- positionまたはvelocityがNaN / InfinityのBodyだけを即時削除する。
- 速度が30を超えた場合、方向を維持して速度25へクランプする。
- トマト同士が合計半径の85%未満まで重なった場合、重なり量の30%をDynamic Bodyへ配分して位置補正する。
- ページ非表示時は供給キューを破棄し、フレーム時計を `performance.now()` でリセットする。
- アンマウント時はRAF、Interval、DOMイベント、Matterイベント、ResizeObserverを解除し、Engineをclearする。

### 1.8 Body管理、Deep Core、Terrain

- Body管理Set: `activeBodies`、`sleepingBodies`、`pendingSleeping`、`staticCoreBodies`、`lowerStaticBodies`。
- sleepStart / sleepEndイベントでSetと睡眠描画キャッシュを同期する。
- 画面内トマトが1,000個を超えた場合、中央25〜75%内かつ十分に埋没した静止BodyをStatic Core化する。
- 側面シェルは可視範囲にある限りDynamicを維持し、流動性を確保する。
- Deep Core評価とTerrain評価は各60フレームごと。
- World絶対座標で `y > canvasHeight + 2000px` のBodyのみをオフスクリーンTerrainへ吸収する。横方向やカメラ上方向を理由に削除しない。
- 吸収時はトマトをアーカイブCanvasへ描き、96分割の高さ情報からCompound Terrainを再構築して、元BodyをWorldから削除する。
- Body数の単純上限や最古Body削除は存在しない。
- 個別トマト座標の保存・復元およびCanvas Bakingによる深層Body削除は存在しない。
- 通常床と左右壁は可視領域より左右500px相当、下方向300px相当の予備領域を持つ。床上面はCanvas下端に維持し、床本体は下方向へ厚く拡張する。Terrainの下端と初期横幅にも同じ予備領域を含める。

### 1.9 カメラ、再開、背景

- 通常起動時のカメラRef初期値は1.0。`CONFIG.world.initialCameraScale = 0.88` は現在参照されていない。
- 動的ズーム下限は `MIN_DYNAMIC_CAMERA_SCALE = 0.20`。
- 山が左右10%の安全域または画面高さ48%の安全ラインを越えると、必要スケールと上方向オフセットを計算し、係数0.03で追従する。
- 標高は、静止済み・Sleeping・生成後2秒以上かつ低速のトマトとアーカイブTerrainの最高点から算出する。換算は概ねCanvas上の2px = 1m。
- 標高集計へ入れるトマトはpositionとboundsが有限、boundsの順序とposition包含が正常、換算後の標高が共通Safety Envelope内であることを検証する。不正BodyはMatter.js Worldから削除・移動せず、標高集計だけから除外する。1回の更新で10,000m以上変化する候補は警告に加えて拒否し、最後に受理した正常標高を維持する。Physics Step、衝突、速度、重力、Force、Spawnは変更しない。
- 最高標高が保存済みの再開時は、ズームを0.48へ固定し、保存カメラYまたは `initialMaxAltitude * 2` を復元する。
- 再開時は個別トマトを復元せず、画面下部に重なり合う円形Static BodyのCloud Floorを1つのCompound Bodyとして生成し、トマト0個の物理Worldから再開する。
- Cloud Floorは見た目と当たり判定を同じ円群から描画し、長方形の白線は描かない。左右から落ちて床下300px相当を越えたBodyを削除する。
- Cloud Floorの表面は左右500px相当まで円群を延長し、描画しない下部支持Bodyを300px相当確保する。表示する雲グラフィックは従来どおり表面の円群のみとする。
- ResizeObserverによるサイズ変更時は、変更前後の通常床またはCloud Floor上面のY差分を算出し、World内の全トマトBodyを `Body.setPosition(body, nextPosition)` で同じ差分だけ移動する。速度・Force・Sleep状態は変更せず、Sleeping描画キャッシュと積載上端だけを更新する。
- カメラ状態は10秒ごと、一時停止時、beforeunload、アンマウント時に保存する。
- CanvasはResizeObserverでCSS表示寸法を追従し、backing storeを `devicePixelRatio` 倍に設定してcontext transformを適用する。Sleeping描画Canvasも同じ倍率で同期する。
- 背景は標高0、1,000、2,000、2,500、3,000mのPomo／Break別カラーパレット間を補間し、top、0.54、bottomの3 stopからなる縦グラデーションで描く。
- 高度演出:
  - 850〜2,150m付近: 流れる雲。
  - 1,900〜2,570m付近: 雨。
  - 2,400〜3,080m付近: 風ラインと明るい空。
  - 約2,900m以降: 星空。
- 星は112個、7個の密集中心、3レイヤー。右から左へ流れ、標高視差係数は0.02 / 0.08 / 0.18、サイン波で瞬く。
- 背景ランドマークはピサの斜塔と自由の女神。背景色でfillして後景を遮蔽し、テーマ色を不透明度0.18でstrokeする。

### 1.10 供給キャリアと高度イベント

通常供給は、タイマーから `PhysicsCanvasHandle.drop(golden)` を呼び、現在高度に応じたキャリアへ渡す。休憩中は通常供給を止め、ボーナス休憩のみ供給可能。UFOデバッグ中は通常供給を止める。

- ブーストモードは検証済みPremiumユーザーがHomeツールバーで明示的にON/OFFする、永続化しない高頻度トマト供給モードである。Pomoかつタイマー再生中に、通常の5〜10秒供給へ加えてDebug Modeと同じ1秒間隔の供給を行う。Pause、Break、OFF、game hydration停止、Premium entitlement喪失時は高頻度供給を停止する。
- Debug Modeとブーストモードは`useTimer`内の単一の高頻度供給intervalと同じ`awardTomato()`経路を共有する。両方が同時に有効でもintervalを重複作成せず、通常のGold抽選、論理count更新、高度別Carrier、Matter Body生成をそのまま使用する。
- ブーストモードはUFO Debugへ接続せず、装飾UFOを生成しない。UFO Debugの最大5機・Giant投下、通常UFOイベント、UFO永久解放、Rocket、Octopusとその排他制御は既存仕様のまま独立している。

| 条件 | キャリア／イベント | 現在仕様 |
| --- | --- | --- |
| 0〜2,999m | Bird | 約2.2〜2.8秒で横断、2段階羽ばたき、途中で保持トマトを落とす |
| 0〜2,999m | Balloon | 通常供給ごとに1%、Balloon Boost時2%でBirdの代わりに発生。13〜15秒横断、可視中央60%で250msごとに連続投下 |
| 3,000〜9,999m | Plane | Birdの代わりに飛行機SVG。Mediumトマトを投下。70〜105msごとに飛行機雲を生成し、1.7〜2.4秒で拡散・消滅 |
| 3,000m以上 | Rocket | Pomo再生中のみ。3,000〜9,999mは45秒、10,000m以上は15秒ごとに10%抽選。Balloon Boost時20%。1機のみ、13〜15秒横断、後部からMediumを250msごとに投下 |
| 10,000m以上 | Satellite | Planeから100%切替。136px相当、9.5〜10.5秒横断、開始・終了Yを各20〜30%から独立抽選、10秒で1回転、初期角度ランダム、不透明度0.35 |
| 10,000m以上 | Satellite Radio | 2〜5秒のランダム間隔、および投下前後にサイバーブルーの3重波紋。トマトは衛星下部直下から投下 |

猫ドロップ演出:

- 通常供給開始時に、通常は1/1,000、統合デバッグモード時は1/100で猫ドロップを一度だけ抽選し、結果をその供給の単一フラグとして使用する。猫が当選した場合はBalloon分岐より猫を優先し、高度に応じたBird、Plane、Satelliteが猫だけを運ぶ。
- 猫キャリアの運搬中および猫の落下中は、通常キャリア、Balloon、Rocket、UFO、Space Octopusを含む全投下経路でトマトMatter Body生成、Gold獲得コールバック、Double Dropによる追加生成を行わない。停止中の連続投下時刻は現在時刻基準へ送り、猫終了後の蓄積一括投下を防止する。
- 猫は通常トマト直径の3.0〜4.5倍（従来設定の2倍）。提示された2つのSVGフレームを90ms間隔で切り替え、運搬・落下・着地走行の全フェーズで同一サイズを描画と表面判定に使用する。キャリア保持中は短い保持線とともに描画する。
- 投下後の猫はMatter Bodyではない軽量な演出イベントである。既存トマト円、通常床、再開時Cloud Floor、Terrainの表面位置を読み取り専用で調べて着地する。
- 着地後は15〜20秒の散歩フェーズへ入り、左右それぞれ画面内側12.5%の境界へ近づくと自動でUターンする。2〜4秒ごとの進路判定ではY座標が大きい画面下側・低標高方向を70%優先しつつ、気まぐれな方向転換も行う。散歩速度は画面上で約70px/秒相当とする。
- 急な段差や深いくぼみでもX方向の一定歩行を停止せず、足元Yだけを広い探索範囲で見つけたトマト・床・Cloud Floor・Terrainの最高表面へ滑らかに補間する。表面を一時的に検出できない区間でもX移動を継続しながらYを下降させる。
- 散歩時間終了後は現在位置から近い左右の画面端へ進行方向を固定し、画面上で約160px/秒相当の速度で表面追従を続けたまま画面外へ退場する。画面内では透明度を常に100%に維持し、猫全体が可視境界からさらに100px外側へ到達した時点だけ演出配列から削除する。歩行・進路選択・表面追従は猫の表示座標だけを更新し、トマトへForce・速度変更・Sleep解除を一切適用しない。
- 標高とカメラの算出対象は `activeBodies`、`sleepingBodies`、アーカイブTerrainのトマト境界だけであり、`catEvents` の座標は参照しない。高度計算用Setへ非トマトBodyが混入した場合は `[CatDiagnostic]` を出力する。
- 猫表面探索では、読み取り前後のトマトBody位置・速度・Force・Sleep状態を比較し、通常時／統合デバッグ時を問わず変更が検出された場合のみ `[CatDiagnostic]` エラーを出力する。比較処理自体はBodyを変更しない。
- 猫の位置・落下速度・サイズ・カメラ境界のNaN／Infinity、可視領域から極端に離れた座標、異常速度を毎フレーム検査し、異常時だけ2秒間隔で抑制された警告またはエラーを出力する。
- 可視範囲の左右外、または下方クリーンアップ線を越えた猫は演出配列から削除する。Matter Worldへ猫Bodyは追加しない。
- 猫色はPomoテーマで白、Breakテーマで黒へ反転する。

追加イベント:

- Shooting Star: 3,000m以上、60秒ごとに18%、同時1つ、寿命0.8〜1.5秒。
- Aurora: 5,000m以上、60秒ごとに18%、同時1つ。4秒fade-in、15〜20秒滞留、4秒fade-out。
- Space Alien: 10,000m以上、30秒ごとに5%、同時1体、10〜16秒横断。タイマー再生状態は条件に含まれない。
- UFO: アンロック済みかつPomo再生中。10,000m未満は45秒ごと、10,000m以上は15秒ごとに10%抽選。通常時は同時1機。2.2秒進入、20〜60秒滞在、3秒退出。上空20〜30%で複合サイン波とランダム目標YへのLERPを合成し、1.4秒ごとに必ずGiantを投下する。
- Space Octopus: 1,000 Goldで永久アンロック。Pomo再生中かつUFOデバッグOFFで60秒ごとに15%抽選、同時1体。15秒滞在し、1.5〜2.0秒ごとにGoldを確定投下する。出現時は未完了キャリアを退避キューへ戻す。
- `isOctopusUnlocked` は `unlockedItems.octopus` から `PhysicsCanvas` へ渡される永久解放フラグであり、Space Octopusの通常抽選をgateする。localStorageの複数unlock記録はORマージされ、一度解放したtrueを古いfalseで戻さない。
- UFOまたはOctopusが通常供給と競合した場合、供給要求は `deferredDeliveries` に保持し、特殊イベント終了後に再開する。
- Double Drop有効時はCarrier、Balloon、Rocket、UFOの1回の物理生成数を2個へ増やす。Octopusは常に1個ずつ。

### 1.11 描画仕様

- 描画順の主要部分:
  1. 標高グラデーション、雲／雨／風／星／流れ星／オーロラ／ランドマーク。
  2. 背景Canvas、アーカイブTerrain、Cloud Floor。
  3. SleepingトマトのキャッシュCanvas。
  4. Active / pending sleepingトマト。
  5. 果汁、飛行機雲、落下・走行中の猫、キャリア、UFO、Octopus、Alien。
  6. 物理異常診断オーバーレイ。
- SleepingトマトはオフスクリーンCanvasへまとめ、最低500ms間隔または強制dirty時に再構築する。
- トマト画像URLが空の場合はCanvas図形で描画する。赤／金のマットな円、輪郭、5枚の緑色ヘタを描く。表面ハイライトは描かない。
- 完熟度は約700msで通常赤から濃い赤へ補間する。
- Birdが運搬中のトマト、各キャリア投下前のトマト、物理Bodyのトマトは同じ `drawTomato` を使用する。
- 猫の2コマPath2Dはキャリアより背面、トマトより前面に描画する。猫の表面追従判定はBodyを読み取るだけで、MatterイベントやBody管理Setを変更しない。

### 1.12 ショップ、通貨、バフ

- 通貨は所持Goldトマト。金トマトが物理Worldへ生成された時に加算する。
- 3種の消費型バフはGold交換ではなく、集中完了報酬で獲得した所持アイテムを1個消費して有効化する。
- UFOおよびSpace Octopusの永久解放では従来どおりGoldを消費する。消費時は通貨と論理カウントを減らし、物理World上のGold Bodyを山の上側（`bounds.min.y` が小さい順）から消費数まで削除する。World上のGoldが不足してもエラーにしない。
- バフ時間は各30分。Pomoではタイマーの再生／一時停止やページ表示状態にかかわらず実時間で減算する。通常Breakでは減算を停止し、Standardの広告動画完了またはPremiumの自動取得によるボーナス中は、タイマーの再生／一時停止やページ表示状態にかかわらず減算を継続する。バックグラウンドでintervalが抑制された時間は次回tick時に経過秒を反映する。

| アイテム | 集中完了時の獲得率 | 使用条件・効果 |
| --- | ---: | --- |
| Double Drop | 40% | 所持数を1消費し、対応する1回の供給数を30分間2個へ増加 |
| Balloon / Rocket Boost | 40% | 所持数を1消費。高度3,000m未満では気球、高度3,000m以上ではロケットの確率を30分間2倍。UI文言だけ高度で切替、内部Stateは共通 `balloonBoost` |
| Gold Boost | 20% | 所持数を1消費し、通常／ボーナスのGold率を30分間2倍 |

| 永久解放 | Goldコスト | 効果 |
| --- | ---: | --- |
| UFO永久解放 | 100 Gold | UFOイベントを有効化 |
| Space Octopus永久解放 | 1,000 Gold | 宇宙タコイベントを有効化 |

- Shopは3種の所持数をLucideアイコンと `× 数量` で表示する。未発動かつ所持数1以上の場合だけ使用でき、使用時に1個減算する。
- 有効なバフは使用ボタン内部を残り時間 `MM:SS` 表示へ切り替え、押下不可にする。`ACTIVE` 表記およびボタン下の別行時間表示は使用しない。
- Shop上部では所持Gold数を表示せず、UFO永久解放とSpace Octopus永久解放だけを同じ高さ・同じ幅のコンパクトボタンとして折り返さず横一列に表示する。Space Octopusは未解放時に1,000 Goldで解除でき、解放後は「宇宙タコ解除済み」と表示する。解除可否の内部判定には既存の所持Gold Stateを引き続き使用する。
- Space Octopusの説明付き大型カードは表示せず、永久解放操作を上部ステータス列へ集約する。
- ショップ末尾には、一時停止・バックグラウンド中も減算すること、通常Breakのみ停止すること、ボーナス中は休憩中も減算することを示す注意書きを1回だけ表示する。
- 既存アイテムと注意書きの後ろに、全ユーザーへ常時表示するプレミアム案内カードを配置する。価格表示は月額240円で、実装済みの連続再生、ブーストモード、Pomo insights、ユニークタイマー、広告動画なしのボーナス自動取得だけを特典として案内する。手動広告unitが未実装の現状で「広告非表示」をPremium特典として表示しない。
- プレミアム案内は白とごく淡いemeraldを基調に、Pomoでは輪郭を明瞭に、Breakではより柔らかい背景と影を使う。金色、王冠、ネオン、点滅・移動アニメーションは使用しない。
- 「プレミアムにアップグレード」は `PremiumPlanCard` からStripe専用Cloudflare Workerの `/checkout` を呼び、Stripe-hosted Checkoutへ遷移する。Stripe API処理はShopやゲーム本体へ直接記述しない。
- ゲストまたは未確認メールユーザーがCTAを押した場合は既存 `AuthModal` を開き、Checkoutを開始しない。ゲストとしてのタイマー・ゲーム利用は制限しない。
- Checkout復帰の `checkout=success` は権限付与に使用せず、専用Workerの `/premium` を最大5回再取得する合図だけに使う。`checkout=cancel` はキャンセル表示だけを行う。いずれも処理後にqueryを除去する。
- Premium状態はlocalStorageへ保存しない。ProductionではFirebase AuthenticationのUserを起点にFirebase ID TokenとFirebase App Check Tokenを付けて `/premium` を取得し、返却された `PremiumStatus.isPremium` を `verifiedPremiumAccess` へ反映して `isPremium` を決定する。Developmentでは `IS_DEVELOPMENT` 配下の `devPremiumState === "premium"` が実効UI状態を決め、Production entitlementとは区別する。
- 現在の `isPremium` は、`canUseAutoSwitch` による連続再生、Pomo完了時のボーナス自動取得、ブーストモード、Pomo insights、50／90分Timer Presetの権限へ接続する。Repositoryに手動広告unitまたは広告placeholderはなく、広告非表示を商品特典にはしない。Auto Adsの状態はAdSense管理画面とProductionで別途確認が必要である。`PhysicsCanvas`には `isPremium` を渡さず、Premiumまたは広告動画から設定された `isBonusBreakMode` だけを渡す。
- Premium APIの `cancelAtPeriodEnd = true` は期末解約予定を示す。`isPremium = true` かつ有効期限内である間はPremium特典を利用でき、期限到来後にAPIが `isPremium = false` を返した時点でStandardへ戻す。
- `/study` のPomo insightsは、確認済みFirebase UserがFirebase ID TokenとApp Check Token付きの既存 `/premium` から取得した `isPremium = true` の場合だけ端末内生成・表示する。localStorage、URL、未検証StateをPremium判定に使わず、判定失敗時はfail closedとする。本人の既存Study Sessionから日別と日付＋現地時刻帯の集計だけを生成し、外部AI API、新しいDB table、個人学習データの第三者送信は追加しない。
- SettingsのPremiumユーザー向け「プレミアム解約」は確認Modalを経由し、二重送信防止中に `POST /premium/cancel` を1回だけ呼ぶ。clientはuser ID、Stripe Customer ID、Subscription IDを送らない。成功レスポンスが `isPremium = true`、`cancelAtPeriodEnd = true` であることを検証して表示を同期し、失敗時はPremium状態を勝手に解除しない。
- WorkerはFirebase ID tokenとApp Check tokenから本人を確定し、D1上の本人のSubscription、Stripe Customer、Subscription metadataのFirebase UID、設定済みPriceを照合する。Stripeへ `cancel_at_period_end=true` を設定する期末解約であり、即時キャンセルではない。2026-09-28にProduction Version 5へ初回配備され、2026-10-22のVersion 6でも認証・Premium経路を維持した。実契約の解約E2Eは実施しておらず、実デプロイ状態と検証範囲は `docs/PRODUCTION_INFRASTRUCTURE.md` に従う。

### 1.13 永続化

| キー | 保存形式・型 | 初期値・読込検証 | 保存・削除・State同期 |
| --- | --- | --- | --- |
| `tomato-focus:v1` | JSON `{ normal: number, gold: number }` | 各値と合計は0〜`Number.MAX_SAFE_INTEGER`（9,007,199,254,740,991）の安全な整数。欠損・破損時は両方0 | Game State変更時に保存。不正値はキーを削除し、Stateも初期値へ戻す |
| `tomato-focus:progress:v1` | JSON。所持Gold、3種のitem count、active buff、残時間、unlock | countは0〜`Number.MAX_SAFE_INTEGER`の安全な整数。active buffの残時間が不正なら1,800秒、inactiveなら0。欠落・不正fieldは個別に初期化 | hydration後のState変更時に正規化済み値を保存。JSON parse／Storage例外時は削除を試みてprogress全体を初期化 |

上記2つが既存ユーザーデータの正規キーであり変更しない。Repository HEAD `7d965a7`で一時的に使用された`tomato-Pomo:v1`／`tomato-Pomo:progress:v1`は正規キーが存在しない場合だけread-only fallbackとして読み、以後の互換mirrorは正規キーへ保存する。

| 追加キー | 保存形式・型 | 初期値・読込検証 | 保存・削除・State同期 |
| --- | --- | --- | --- |
| `pomo_unlocked_items` | JSON `{ ufo: boolean, octopus: boolean }` | 既定false。progress側のunlockとORマージ | unlock変更時に保存。不正JSONは削除 |
| `pomo_max_altitude` | JSON数値 | 構造読込では有限かつ0以上を認識し、通常Runtime／保存への採用は共通Altitude Safety Envelope（現在1,000,000m以下）も満たすこと。Envelope外は0へ自動変換せずQuarantine | 正常な最高標高State変更時だけ保存。Quarantine中は互換mirrorを含む自動保存を停止 |
| `pomo_total_gold_tomatoes` | JSON数値 | 非負の安全な整数、その他は0 | 累計Gold State変更時に保存 |
| `pomo_unlocked_events` | JSONの `UnlockedItems` | 各booleanをprogress側とORマージ | unlock変更時に保存。不正JSONは削除 |
| `pomotm:game-data-owner:v1` | SHA-256で不可逆化したFirebase UIDのhex文字列 | 認証済みアカウントの端末キャッシュかを識別する。生のUIDは保存しない | アカウントデータ採用またはclaim成功時に保存し、ログアウト時にactive game keysとともに削除 |
| `pomotm:game-data-active-snapshot:v1` | JSON `{ version: 1, generation, ownerHash, data }` | ownerはGuestの`null`またはSHA-256 UID hash。`data`は全Game／Gold fieldをversion 1 snapshotとして検証 | 一つの`setItem`でcanonical snapshotをcommitして読戻し検証してから既存game keysへ互換mirrorする。失敗時は直前のcanonical generationを維持し、別ownerのsnapshotを採用しない |
| `pomotm:game-data-cache:v1:<owner hash>` | JSON `{ version, revision, dirty, data }` | `data`はサーバーと同じversion 1 snapshotとして全fieldを検証 | 認証済み利用中の端末キャッシュ。未送信変更は`dirty=true`で保持し、別UIDのactive stateには流用しない |
| `pomotm:game-data-guest-backup:v1:<owner hash>` | JSON `{ version: 1, createdAt, data }` | `data`はversion 1 game snapshotとして全fieldを読込後に再検証 | GuestとD1の競合でAccount Dataを採用する直前に書込み・読戻し検証する復旧用コピー。明示的な復旧または削除まで保持し、Device DataをD1へ正常保存した場合は削除 |
| `pomotm:study-sessions:v1` | JSON `{ version: 1, sessions }` | UUID v4、UTC日時、1,500秒、`completed`を検証しSession IDで重複排除 | Guest Pomo完了をappend-only保存。認証成功だけでは削除・移行しない |
| `pomotm:study-session-pending:v1:<guest or owner hash>:<session ID>` | JSON `{ version: 1, owner, session }` | Pomo完了時に同期的に保存・読戻し検証し、生UIDを含めない | Session生成直後かつlock待機前のdurable journal。owner別Guest履歴／outboxへの保存確認後だけ削除し、lock失敗・UID切替・再読込後も同じSession IDで回収する |
| `pomotm:study-session-outbox:v1:<owner hash>` | JSON `{ version: 1, sessions }` | Guest履歴と同じSession検証。keyに生UIDを含めない | 認証済み利用中の未送信SessionをUID別に保持し、成功したSession IDだけを除去 |
| `pomotm:study-import:v1` | JSON `{ version, targetOwnerHash, timeZone, createdAt, updatedAt, nextSessionIndex, sessions }` | owner hash、IANA zone、固定Session snapshot、再開cursorを検証し、書込み直後に読戻し確認 | 明示確認後かつ最初のPOST前に作る単一の復旧transaction。別UIDへretargetせず、全chunkの対象Session ID／内容を同UIDのD1から再照合したreceiptと最終集計取得の成功後だけGuest元データとtransactionを除去 |
| `pomo_saved_camera` | JSON `{ scale, offsetY }` | 有限数。scaleは0.2〜1、offsetYは0以上へclamp。無効値は復元しない | 10秒ごと、Pause、`beforeunload`、unmountで保存。無効値を自動削除はしない |
| `pomotm_lang` | plain text `ja` または `en` | 有効値を優先。欠損・不正時はbrowser language、未知言語は英語、言語取得不能時は日本語 | 言語変更時に保存。不正値を自動削除はしない |
| `pomotm_sound_enabled` | plain text `true` または `false` | 既定true | 変更時に保存。不正な非null値は削除してtrueへ戻す |
| `pomotm:pwa-install-dismissed-until` | plain textのepoch milliseconds | 将来日時ならPromptを抑制。欠損・不正・期限切れなら表示可能 | 「後で」または閉じる時に現在時刻+7日を保存 |

- localStorage利用不能時は例外をUIやゲームループへ伝播させず、安全な初期値で継続する。Premium entitlement、Firebase ID token、App Check token、パスワードはアプリ独自のlocalStorageへ保存しない。
- Timer Presetの選択状態と選択中のPomo／Break時間は永続化しない。既存Storage KeyとData Formatを変更せず、直接アクセスまたはReloadではClassic 25分／5分へ戻る。
- `counts` は親Stateと保存には使用され、`PhysicsCanvas` にPropsとして渡されるが、現在はBody復元には使用されていない。`CONFIG.maxRestoredBodies = 80` も現在参照されていない。
- Guestは従来どおり上表のgame keysをlocalStorageへ保存する。認証済みユーザーはD1の`game_progress`を正本とし、同じkeysを画面State復元用の端末キャッシュとして使う。カメラ、言語、音、PWA promptは端末固有でありD1 snapshotへ含めない。StandardとPremiumで保存基盤を分けない。
- Game Stateはowner付きcanonical snapshotを単一localStorage valueとして先にcommit・読戻し検証し、従来の複数keyはBackward Compatibility用mirrorとして削除せず維持する。読込と待機tabのstorage eventは有効なcanonical snapshotを優先し、owner不一致または未完了／破損snapshotを採用しない。legacy形式しかない既存利用者は従来形式を読み、writer取得後にcanonical形式へ非破壊で保存する。
- Snapshotの構造検証と標高安全性検証は分離する。構造が正常で標高だけがSafety Envelope外の場合は元canonical／legacy／owner cache／Guest backup／D1 snapshotを変更・削除せずQuarantineし、Game mutation、互換mirror、Account cache更新、Guest claim、D1同期を停止する。構造破損、unsupported version、owner不一致は別状態として扱い、legacy値で自動上書きしない。
- Quarantine Recoveryはユーザーの明示承認が必要で、同一ownerの正常なserver、account cache、canonical、backup、legacy候補をrevisionとsource優先度で選ぶ。候補がなければ標高だけ0mにする選択肢を示すが自動適用しない。実行直前にowner、canonical generationまたはcache内容、D1 revisionと最新snapshotを再確認し、最新snapshotの`maxAltitude`だけを置換する。Gold、Tomato、累計Gold、items、buffs、unlocksその他のfield一致、保存結果、server応答を検証できた場合だけ通常同期へ戻る。
- 認証状態が確定するまでgame hydrationを開始しない。全fieldが初期値のsnapshotは、旧実装が空のkeysを自動保存していた場合もGuest進行ありとはみなさない。ログイン時に初期値ではないGuestデータだけがあれば`POST /game-data/claim`でinsert-only claimし、D1データだけがあれば`GET /game-data`のsnapshotをloadする。双方ともなければ初期snapshotをclaimする。
- 認証ownerとsession generationが一致してgame hydrationが完了するまで、game-dataを変更するタイマー進行、供給、Reward進行、Shop消費、unlock、buff tick、Physics World更新を開始しない。実行中に再hydrateが必要になった場合、タイマーは残時間を保持して一時停止し、同じowner/sessionのhydration完了後にのみ再開する。
- GuestデータとD1データが双方にある場合は同期を停止し、自動merge、自動上書き、自動破棄を行わない。「アカウントのデータを使用」は最新D1 snapshotを採用し、「この端末のGuestデータを使用」は最新revisionを再取得した後、明示的な`user_confirmed_replace`としてD1を更新する。Modalを閉じても双方を保持し、再度開いて選択できる。
- アカウント所有確定後のState変更はまずlocal cacheへ`dirty=true`で保存し、連続するbuff tick等で毎秒requestを発生させないよう30秒単位でまとめてD1へ送る。更新は`expectedRevision`を必須とし、競合時は書込みを止めて同じ選択UIへ戻す。network失敗を成功扱いせず、未送信cacheを保持して再試行可能にする。
- ログアウトまたは別UIDへの切替時は、前アカウントのactive game keysをGuest／別ユーザーのStateとして流用しない。UID別cacheは復旧用に保持するが、生UIDをkeyへ含めない。同じUIDで再ログインした場合はD1を再取得し、未送信cacheがあればrevisionを照合する。
- D1取得失敗時にUID別cacheを画面へ復元する場合も、active game keysへ同じowner hashを付けてアカウント所有cacheとして維持する。D1上の所有確認が完了するまでは書込み可能なaccount stateへ昇格させず、ログアウト後のGuest dataや別UIDのclaim候補として扱わない。
- Guest／UIDのowner sessionが変わるたびにCanvasを新しいsession generationで再生成し、前sessionのMatter.js Worldとsnapshot外の現在標高を破棄する。物理パラメータやゲーム計算は変更せず、runtime stateの所有境界だけを切り替える。
- 競合画面で端末Guestデータを選択した処理は、選択時のUID、auth generation、snapshotを固定し、D1再取得後とmutation直前に同じsessionであることを確認する。ログアウトまたはUID切替後は旧sessionの処理を中止し、切替後のStateを旧UIDへ送らない。
- GuestとD1が併存して「アカウントのデータを使用」を選ぶ場合、active keysを上書きする前に全game snapshotをowner hash別backupへ保存して読戻し検証する。backup保存が失敗した場合はD1 snapshotを適用しない。復旧操作はbackupをDevice Data候補として既存の二択へ戻すだけで、自動mergeやD1自動上書きを行わない。
- 複数タブの保護対象read-modify-writeはWeb Locks APIのexclusive lockで直列化する。localStorage leaseは原子的なsingle-writer／fencingを保証できないため実行経路には使用せず、Web Locks非対応またはlock取得失敗時はGame mutation、Study journal移送／import／cleanupをfail-closedにして永続journal／backupを保持する。game mutationはwriter lockを保持する1タブだけに許可し、待機タブはowner一致したcanonical snapshotのstorage eventだけを採用する。待機タブのユーザーが明示的に操作移譲を承認した場合だけ、BroadcastChannelで現writerへ要求し、writerはmutationを停止してcanonical snapshotを再検証・保存（認証済みdataはrevision付きserver保存）した後にWeb Lockを自発的に解放する。対象タブはexclusive lock取得後にowner一致の最新snapshotを再Hydrationしてからmutationを有効化し、Timerのmode／残り時間／実行状態／duration／auto loop／Study記録適格性と認可済みBoost状態は移譲時だけの非永続payloadとして復元する。Quarantine、競合、報酬・Bonus Break等の途中状態、保存失敗、timeout、複数要求の競合では移譲をfail-closedにし、元writerを維持する。server側revision／409とSession ID冪等性も維持するが、client排他の代替とは扱わない。

### 1.14 PWA・インストール誘導

- `/manifest.webmanifest` はMetadata Routeの `src/app/manifest.ts` から生成する。アプリ名・説明はPrimary Market向け英語、表示モードは `standalone`、背景色とテーマ色は `#0f172a`。
- 公式アイコンの原本は `assets/icon/180TMicon.png`、`assets/icon/192TMicon.png`、`assets/icon/512TMicon.png`。配信用コピーは同名で `public/icons/` に置く。
- ManifestはPNGの192px／512pxアイコンを `/icons/192TMicon.png` と `/icons/512TMicon.png` から参照する。Root Layoutの通常アイコンも同じ192px／512pxを使用し、Apple Touch Iconには `/icons/180TMicon.png` を使用する。
- 旧アイコンファイルとその参照は保持しない。アイコン差替え時は原本・配信用コピー・Metadata・Manifestを同時に更新する。
- Root LayoutはViewport Metadataで `themeColor: #0f172a` と `viewportFit: cover` を設定し、Apple Web Appのcapable、black-translucent status bar、タイトルを設定する。
- `PWAInstallPrompt` は `beforeinstallprompt` が発火し、スタンドアロン起動ではなく、7日間の非表示期間中でもない場合だけ表示する。インストール操作では保存したイベントの `prompt()` を呼び、`appinstalled` 後は閉じる。
- 誘導UIは既存の `pomotm_lang` とbrowser language判定を再利用し、日本語／英語のタイトル、説明、ARIA label、操作文言を表示する。言語変更通知と別tabのstorage eventにも追従する。
- 「後で」または閉じる操作はlocalStorageの `pomotm:pwa-install-dismissed-until` に7日後の期限を保存する。localStorageが使用不能でもクラッシュさせない。
- 誘導UIは画面下部の `z-[80]` に表示し、ゲーム・広告・モーダルのStateやMatter.js処理には依存しない。

### 1.15 ゲーム音声

- 音声原本は `assets/audio/`、Web配信用コピーは `public/audio/` に置き、`/audio/...` の絶対パスで参照する。
- 通常・中・Gold・Tinyを含む非Giantトマトの初回接地音は `/audio/tomato_sound.mp3`、半径比2以上のGiantは `/audio/giant_tomato_sound.mp3` を使用する。
- 各トマトBodyの `plugin.tomato.hasPlayedLandSound` により、床、雲床、Terrain、下側のトマトへ初めて接地した `collisionStart` でだけ再生対象にする。`collisionActive` では再生しない。
- 着地音は各種3個のAudioプール、通常0.2／Giant 0.3の音量、通常70ms／Giant 110msのクールダウンを使用し、同一フレームの大量衝突でAudio要素を無制限生成しない。
- `/audio/ailian.mp3` はUFOまたはSpace Alienが画面内に1体以上存在する間だけ音量0.18・loopで再生する。両イベントの退場、ページ非表示、PhysicsCanvasのアンマウント時にpauseし、再生位置を0へ戻す。Space Octopus単独では再生しない。
- ブラウザの自動再生制限に従い、windowの初回pointerdownまたはkeydown後だけ再生する。すべての `play()` Promise拒否は捕捉し、ゲームループへ例外を伝播させない。
- Settingsの「音量 / Sound」はゲーム音声だけをON/OFFする。既定値はONとし、`pomotm_sound_enabled` に文字列 `true` / `false` だけを保存する。欠損・破損値・localStorage利用不能時はONへ安全に戻す。
- OFFへの切替時は着地音のAudioプールとUFO／Space Alienループ音を即時停止して再生位置を0へ戻す。OFF中も接地済みフラグ、物理、イベント、描画、タイマーは進行し、ON復帰時に過去の着地音を遡って再生しない。UFO／Space Alienが継続中なら既存RAF判定でループ音を再開する。

### 1.16 Cloudflare D1データモデル

- リポジトリで新規DBに意図するスキーマ定義はルートの `schema.sql` である。Cloudflare D1 / SQLiteを対象とし、外部キーを有効化する。このファイルをProduction実態の証拠とは扱わない。
- 日時はUTCのISO-8601文字列、真偽値はSQLite整数 `0 | 1` で保存する。`src/types/db.ts` の `DatabaseDateTime` / `DatabaseBoolean` と一致させる。
- `users` は既存schemaとして `password_hash`、課金状態 `is_premium`、期限 `premium_until`、Study日付境界用のnullableな `study_time_zone`、`guest_id` を保持する。メールまたはguest IDのどちらかを必須とし、guest IDとメールは重複させない。現行認証はFirebase Authenticationを正とし、Workerは`password_hash`を読書き・検証しない。game-data claimとStudy APIはclient指定UIDを使わず、認証済みFirebase UIDへ直接所有権を確定する。
- `accounts` と `sessions` はOAuth account／Cookie sessionを表現できる既存schema tableだが、現行Firebase Web SDK認証とAPI Workerは使用しない。実装済み認証経路として扱わない。
- `rankings` は非負scoreを保持でき、ユーザー削除時も表示名とscoreを残してuser参照だけをNULLにする既存schema tableだが、現行ゲームにscore／ranking書込経路はない。
- `user_items` はユーザー・itemごとのquantity／buff期限／永久解放を表現できる既存schema tableだが、現行runtimeのアイテム・Gold・unlockはversion 1 `game_progress` snapshotと互換localStorage keysで管理し、このtableを読書きしない。
- `subscriptions` はStripe provider、決済status、customer／price ID、期間、期末解約、キャンセル日時、最後に反映したStripe event時刻を保持する。古いWebhookが遅れて到着した場合は新しい状態を上書きしない。ユーザー削除時は関連行も削除する。
- `stripe_webhook_events` は処理済みStripe event IDを保持し、Webhook再送を冪等に処理する。処理失敗時はevent IDを削除し、Stripeの再送で再実行できるようにする。
- `game_progress` はFirebase UIDをprimary key兼`users.id`への外部キーとし、version 1の検証済みgame snapshot JSON、1以上のrevision、作成・更新日時を1ユーザー1行で保持する。revisionは楽観的排他制御に使用する。`migrations/0002_game_progress.sql` は2026-10-22 JSTにProductionへ適用され、table SQL、全カラム、PRIMARY KEY、NOT NULL、CHECK、`users(id)`への`ON DELETE CASCADE`をread-onlyで再確認した。同日のProduction API Version 6とFrontend Version 28への配備により利用可能となったが、認証済み保存・復元E2EはNOT VERIFIEDである。
- `focus_sessions` は認証済みFirebase UID、client生成Session ID、UTC ISO-8601完了日時、1,500秒のPomo時間、`completed`状態、作成日時を保持する。ユーザー向け名称はPomoだが、Database/API/Browser Storageの配備済み`focus_*`識別子は後方互換契約として維持する。複合primary key `(user_id, session_id)` と `users(id)` への `ON DELETE CASCADE` によりユーザー分離とappend-only冪等性を保証する。`migrations/0003_study_progress.sql` は2026-11-17 JSTにProductionへ適用され、2026-11-20 JSTにも同table、CHECK／PK／FK、indexをzero-writeでread-only再確認した。後方互換API／frontendは同日にbackend-firstで再配備したが、認証済みE2EはNOT VERIFIEDである。
- `src/types/db.ts` は各テーブルの行型、Insert/Update型、Subscription status unionを提供する。`isUserPremium()` はフラグに加えて期限切れも検査し、期限NULLの有効フラグは無期限として扱う。
- `schema.sql` は新規DB構築用の正規定義であり、既存の本番D1へ推測で適用しない。既存テーブルへ反映する場合は、本番schemaを取得して差分マイグレーションを別途作成・レビューしてから実行する。
- `migrations/0001_stripe_webhook_events.sql` が意図する`subscriptions.stripe_event_created`、`stripe_webhook_events`、関連indexは2026-10-04 JSTのlive schemaでCURRENT VERIFIEDである。ただしProductionに`d1_migrations`履歴がないため、その実ファイルが適用経路だったかはNOT VERIFIEDである。
- `migrations/0002_game_progress.sql` は`game_progress`追加の差分であり、SHA-256 `C67375AE26144902EED7902951E4EE81A20210F6A7C7743D99054E592BA8A089` のファイルだけを2026-10-22 JSTにProductionへ適用し、READ-ONLY再検証済みである。Productionに`d1_migrations` tableがないため、D1内の恒久的なmigration履歴はNOT VERIFIEDである。
- Productionでは `users`、`accounts`、`sessions`、`rankings`、`user_items`、`subscriptions`、`stripe_webhook_events`、`game_progress`、`focus_sessions` の9 application tablesと、`users.study_time_zone`が2026-11-17 JST時点でCURRENT VERIFIEDである。`focus_sessions`のschemaは2026-11-20 JSTにもread-only再確認し、後方互換Study API／frontendを配備して未認証Study routeが認証前に401となることを確認した。認証済み同期E2EはNOT VERIFIEDであり、正確なVersion IDと状態分類は `docs/PRODUCTION_INFRASTRUCTURE.md` を正とする。

### 1.17 Cloudflare静的Assetsデプロイ

- Cloudflareへの本番配備方式はNext.js static exportとし、`next.config.ts`の `output: "export"` により `npm run build` がルートの `out` ディレクトリを生成する。
- Cloudflare AssetsではNext.js Image Optimization serverを使用しないため、`next.config.ts`の `images.unoptimized` をtrueに固定する。
- Production frontendの正規Cloudflare設定は `wrangler.production.json`。Worker名は `pomo-tm`、Account Aを明示し、`workers_dev: false`、compatibility dateは `2026-09-21`、assets directoryは `./out` とする。静的assets-only配備のためWorker scriptの `main` は指定せず、D1／KV／R2／Queue／Service／Durable Object bindingおよびvars／secretsを定義しない。
- `wrangler.production.json` のCustom Domainは `pomotm.com` と `www.pomotm.com`。両routeを `custom_domain: true` として静的Assets Worker `pomo-tm`へ接続する。
- frontend Test専用設定は `wrangler.test.json`。Productionとは異なるWorker名 `pomo-tm-frontend-test`、`workers_dev: true`、`./out` assets、test database `pomo-db-test`への `pomo_db_test` bindingを持ち、Production Custom Domainを定義しない。このWorker名はrepository上のdeploy targetであり、実際のCloudflare resourceの存在や配備状態を示さない。
- Metadata Routeの `/manifest.webmanifest` は `src/app/manifest.ts` の `dynamic = "force-static"` により静的export対象とする。
- `npm run deploy` は `npm run deploy:production` へ委譲し、build後に `wrangler deploy --config wrangler.production.json` を実行する。Production frontendのdeploy／dry-runでconfig指定を省略してはならない。
- `npm run preview` は `npm run preview:test` へ委譲し、build後に `wrangler dev --config wrangler.test.json` を実行する。Test deployは `npm run deploy:test`、各configのbuild込みdry-runは `npm run deploy:production:dry-run` と `npm run deploy:test:dry-run` を使用する。
- 旧OpenNext経路は `output: "export"` で生成される現在の`.next`に存在しないstandalone server manifestを要求し、実行不能かつ本番deployから未参照だったため削除済みとする。`wrangler.toml`、`open-next.config.ts`、OpenNext専用npm scriptsおよび依存パッケージを戻さない。
- 2026-10-06のrepository変更で、Production Worker名・Custom Domainとtest D1 bindingを同居させていたルート `wrangler.json` は廃止し、上記2configへ分離した。2026-10-08 JSTに `wrangler.production.json` を使ったfrontend deployを実施し、Version ID `8f1029bf-674d-4822-921a-3e7edf7059d2`が100% traffic、両Production Custom Domain、D1その他のbindingなしであることをread-onlyで確認した。Test config、Test D1、Stripe API Worker、Production D1は変更していない。Stripe Secretはfrontend設定へ置かない。
- Stripe連携は `workers/stripe-api/wrangler.jsonc` の別Worker `pomo-tm-stripe-api`へ分離する。同設定はProductionをAccount B、`env.test`をAccount Aへ明示的に固定し、Productionの `DB` → `pomo-db` bindingとtest environmentの `DB` → `pomo-db-test` bindingを記載する。secret値は設定ファイルへ含めない。`npm run stripe-worker:dry-run` は `--env=""` でtop-level Production dry-runへ委譲し、Testは `npm run stripe-worker:dry-run:test` で `--env test` を明示する。
- 現在のクライアントアプリは静的export可能な構成を維持する。Server Actions、リクエスト依存の動的Route Handler、SSR必須APIを追加する場合は、静的配備との互換性を事前に再評価する。
- リポジトリのAPI Workerは `/checkout`、`/premium`、`/premium/cancel`、`/game-data`、`/game-data/claim`、`/study-progress`、`/study-sessions`、`/webhook` を実装する。Webhook以外は完全一致CORS origin、Firebase ID token、Firebase App Check tokenを必須とする。Study routesは2026-11-17 JSTにProduction配備済みで、未認証GET／POSTは401で拒否することを確認した。
- `GET /game-data`は認証済みUID自身のsnapshotまたは`data=null`を返す。`POST /game-data/claim`は既存行を上書きしないinsert-only処理、`PUT /game-data`は`expectedRevision`一致時だけrevisionを増加し、同じatomicな`UPDATE ... RETURNING`が返した今回のsnapshot/revisionを応答する。いずれもclientからUIDを受け取らず、payloadは8KiB以下、version、非負の安全な整数count、buff、unlock、標高等をWorker側でも検証する。
- `/checkout` はサーバー設定済みPriceだけを使用し、実際にactive・JPY・240円・月額であることをStripe APIで再検証する。クライアントからPrice IDや金額を受け取らない。
- Firebase UIDはStripe CustomerおよびSubscription metadataの `firebase_uid` に保存する。D1の `users.id` と `subscriptions.user_id` も同じUIDとし、クライアント指定user IDは使用しない。
- Premiumの正規情報源はStripe Subscriptionを署名検証済みWebhookで同期したD1である。`active` / `trialing` かつ期間内だけPremiumとし、`past_due` / `canceled` / `unpaid` / `incomplete` / 期限切れはPremiumにしない。`cancelAtPeriodEnd = true` でも期間内かつAPIの `isPremium = true` であればPremium特典を維持する。

### 1.18 Study Progress System

- 25分Pomoの正常完了だけを実績として記録する。既存 `useTimer` のPomo完了コールバックへ接続し、独立したタイマーや別の完了判定は持たない。途中停止、Reset、Cancel、手動モード切替、Break／ボーナス完了、10秒デバッグ短縮は記録対象外である。
- 1回の完了はclientで生成したUUID Session ID、UTC ISO-8601 `completedAt`、1,500秒、`completed`状態として表す。同じSession IDはGuest localStorage、認証済み送信outbox、API再試行で維持する。
- Guest履歴は新規key `pomotm:study-sessions:v1` にappend-onlyで保存し、既存game keyを変更しない。認証済み送信失敗はSHA-256 owner hash別の `pomotm:study-session-outbox:v1:<owner hash>` に保持し、生UIDを保存しない。
- ログイン後にGuest履歴がある場合は、認証済みAccount表示、mask済みFirebase UID、Session件数、合計Pomo時間を確認画面に表示し、ユーザーの明示確認後だけ100件以下のbatchで `/study-sessions` へappend-only importする。認証成功とimport成功を同一視せず、確認前の削除・UID確定・送信を行わない。キャンセルまたは別Account選択ではGuest履歴を保持する。
- Pomo Session生成直後にGuestまたは同期SHA-256 owner hashへ固定した個別pending journalを最初の非同期lock待機より前に保存する。journalは対応するGuest履歴／UID outboxへの読戻し確認後だけ削除し、lock失敗、UID切替、browser再読込、送信Retryでも同じSession IDを維持する。localStorage自体の一時write失敗時はruntime内のvolatile copyから再試行するが、永続化不能のままbrowser processが終了した場合の回復は保証しない。
- Import確認時はGuest履歴の固定snapshotを `pomotm:study-import:v1` へ保存・読戻し検証してから送信する。Workerは各POST後に検証済みFirebase UIDと対象Session IDでD1を再照合し、UTC timestamp、duration、statusまで一致したIDだけをreceiptとして返す。clientはchunk全件のexact receiptを確認した場合だけcursorを進め、Aggregate GETだけを保存証明に使用しない。network／途中chunk／receipt不一致／最終GET失敗では元Guest履歴とtransactionを残す。Retryは未完了chunkから再開し、D1の複合primary keyにより同一Session IDを二重計上しない。全receiptと最終GET成功後だけimport対象IDをGuest keyから除去するため、import中に別tabで追加されたSessionは残る。元のUTC timestamp、Session ID、IANA timezone再集計を変更しない。
- Transactionは確認したowner hashに固定し、ログアウトまたはUID切替を各chunk前後と最終確認前後で検出して停止する。別UIDのtransactionが残る場合は新Accountへのimportをblockし、同一emailを理由にretargetまたは自動mergeしない。
- 認証済みユーザーのIANA time zoneは `users.study_time_zone` に保持する。Workerは有効なbrowser IANA zoneを受け取り、`study_time_zone IS NULL` の場合だけatomicなconditional updateで初期化する。競合端末は保存済み値を再取得し、browser zoneで上書きしない。変更UI／変更APIは今回持たない。
- Calendarの日付、Daily／Weekly／Monthly、Current／Longest Streakは同じIANA zoneを `Intl.DateTimeFormat` へ渡してUTC timestampから算出する。固定UTC offsetは使用せずDSTを反映する。週は日曜日開始とする。
- Current Streakはaccount zoneの当日または前日を末尾とする連続達成日数であり、それ以前で途切れていれば0。Longest Streakは全履歴の最長連続日数。1日に複数Sessionがあってもstreakは1日分である。
- Homeには公式PomoTM icon、累計Pomo完了回数、Current Streak、既存game snapshotの現在所持Goldを1つのコンパクトなStudy Progress表示にまとめ、`/study`へリンクする。Goldの獲得・消費・保存・同期方法は変更せず、`goldenTomatoes` Stateを表示だけに再利用する。`/study`の通常ReportはCurrent Streak、Total Pomo Sessions、Total Pomo Time、現在所持Goldの4指標を表示する。Guestは既存game localStorage、認証済みユーザーは既存UID別dirty cacheを優先しつつ`game_progress`を読み取り、Goldの新しい保存経路を持たない。
- `/study`は当月を初期表示する月間red heatmap、前月／翌月移動、日付選択、Daily／Weekly／Monthlyの回数と合計Pomo時間を表示する。未来日は実績として選択・集計せず、翌月移動は当月までとする。IANA zone名の技術的なバッジは表示しないが、Calendar、日付ラベル、期間境界、Streakは引き続きaccount／browserのIANA zoneとDST対応の日付keyを使用する。
- `/study`のMy Study Cardは、既存の日別集計からaccount／browser timezone基準の当日を終端とする直近7日を切り出し、合計Pomo時間、完了Session数、既存集計のCurrent Streak、既存game-dataから読み取った現在所持Goldをユーザーが個別に表示／非表示にできる。アプリ利用時間は独立した信頼可能な計測値が存在しないため推測表示しない。Goldを読み取れない場合も値を補完せず、その項目を選択不可にする。
- My Study CardはPomoTM公式iconを先頭に置き、Square 1:1（1200×1200）、Portrait 4:5（1200×1500）、Story 9:16（1080×1920）を各比率専用のCanvasレイアウトでclient-side PNG生成する。同一生成画像をpreview、download、PNG clipboard、Web Share fileへ使用し、Study履歴、Gold、個人情報を生成のために外部送信しない。新しいStorage Key、Backend API、D1 schema、Study Session形式は追加しない。
- My Study CardのカスタマイズModalは`document.body`へのPortalで共有Home runtimeの通知より前面に分離し、Header、全体を常時確認できるPreview、独立スクロールするCustomization／Share領域を持つ。モバイルは固定Overlayの実viewport高とsafe areaに追従する縦配置、DesktopはPreviewと設定の左右配置とし、設定スクロール時もPreviewを維持する。画像比率・出力寸法・生成・共有処理はLayout変更から独立して維持する。
- 共有操作はユーザーの明示操作だけで開始する。Xは選択項目だけを含む編集可能な投稿文と公開URLをWeb Intentへ渡し、画像の自動添付を保証しない。LINEのWeb共有は本文とURLだけを渡す。Instagram、Discord、Facebook等は対応端末のWeb Share file pickerを利用し、特定アプリの存在や直接投稿を保証しない。file share／Clipboard非対応時はPNG download、text copy、手動投稿案内へfallbackする。
- Homeと`/study`はURLへ影響しない`(runtime)` route groupとpure parallel `@study` slotを共有する。Homeからのsoft navigationではHome pageを1 instanceだけmountedのまま保持し、`useTimer`のdeadline、Pomo／Break／ボーナス、Reward state、game hydration、Matter Worldを再生成しない。`/study`への直接アクセスまたはReloadは保存されていないHome runtimeを復元せず、既存どおりStudyだけを初期表示する。
- Study表示中も既存`useTimer`とPomo完了callbackは継続し、正常な25分Pomoは同じ経路でStudy記録とStandard／Premium Reward処理を行う。一方、通常／debug／Bonus供給、HomeのSpaceキー操作、Canvas音声、Physics、Collision、Renderは停止する。復帰時は同じWorldを再開し、suspension中も`previousFrameTime`を更新して大きなdeltaを発生させない。browser background時の既存Physics動作は変更しない。
- HomeとStudyは共有runtime内の確認済みFirebase Userと単一の`useStudyProgress` instanceを参照する。Study表示中の完了記録は同じStateへ反映され、別のStudy Progress storeや保存形式を追加しない。
- Premium Pomo insightsはWeekly／Monthlyの対象期間とDaily／Weekly／Monthly trendを切り替え、総時間、完了Session、Active Days、期間内Longest Streak、経過日数あたりの平均、同じ経過日数の前期間比較、曜日傾向、正確な現地完了時刻に基づく時間帯分布、最も学習した時間帯、1日の最高Pomo時間、最も学習した週、既存Streak集計による自己最高連続記録、根拠付きInsightとRecommendationを表示する。履歴がない場合や旧API応答で時刻帯集計がない場合は分析不能を明示し、存在しない傾向を生成しない。Free／Guestには説明と既存Checkout／Auth導線を表示する。
- Pomo insightsのグラフ領域は320px以上の画面幅で親カードを押し広げない。曜日グラフは利用可能幅へ収め、Daily／Weekly／Monthly trend、Streak、24時間帯分布は軸とラベルの可読性に必要な最小描画幅を維持したカード内横スクロールとし、ページ全体の不要な横スクロールを発生させない。
- Pomo insights、ユニークタイマー、Premium紹介表示の日英更新は2026-11-19 JSTにAPI先行でProduction配備し、API／frontendの100% traffic、D1／Secret binding名の維持、frontend bindingなし、公開routeと配信markerをread-only確認した。認証済みPremium E2E、実ブラウザでのPreset操作と分析表示はNOT VERIFIEDである。正確なVersion IDと検証範囲は `docs/PRODUCTION_INFRASTRUCTURE.md` を正とする。
- 時間帯集計は既存のUTC `completed_at`を、同じaccount／browser IANA timezoneで0〜23時へ変換する。DST開始日の欠落時刻と終了日の重複時刻を固定offsetで補正せず、同一Session IDは日別集計と同じ重複排除後に1回だけ数える。認証済みAPIは後方互換のため時刻帯集計fieldがない旧応答を空配列として扱う。
- 認証済みAPIは `/study-progress` GETと `/study-sessions` POSTを使用する。完全一致Origin、Firebase ID token、App Check tokenを必須とし、UIDはrequestから受け取らない。Session batchは64KiB・100件以下、UUID、canonical UTC timestamp、duration、statusをWorkerで検証する。POST成功応答は同じ認証UIDのD1 rowを再照合した`verifiedSessionIds`を含み、全件一致しなければ409を返す。
- `migrations/0003_study_progress.sql`は2026-11-17 JSTにProduction適用・read-only postflight検証済みである。同日にStudy APIと`/study` UIをProduction配備し、公開artifactと未認証境界を確認した。実ユーザーによる認証済み同期・Pomo完了E2EはNOT VERIFIEDである。

## 2. UI / レイアウト仕様（崩してはいけない要素）

### 2.1 全体構造とレイヤー

- `html, body` は幅・高さ100%、`overflow: hidden`。ゲーム画面自体にページスクロールを発生させない。
- Homeは `100dvh` / `w-screen` / `max-w-full` の全画面。外側背景はPomoで `neutral-950`、Breakで `neutral-100`。
- 内側は最大幅1,380pxの横Flex。ゲームカードとデスクトップ広告を中央配置する。
- ゲームカードは `min-w-0`、`max-w-full`、最大 `5xl`、全高、角丸、境界線、`overflow-hidden`。
- 主要z-index:
  - Canvasコンテナ: `z-10`、`pointer-events-none`。
  - タイマー／標高／モバイル広告: `z-20`。
  - 上部ツールバー: `z-30`。
  - Shop Modal: `z-50`。
  - Reward Modal: `z-[60]`。
  - Settings Modal: `z-[70]`。
- Canvasの親とCanvas自身に `min-w-0` / `max-w-full` / `overflow-hidden` を適用し、リサイズ時にカード外へ出さない。

### 2.2 タイマー表示

- `MM:SS` をカード中央へ絶対配置する。
- サイズは `clamp(5rem, 20vw, 14rem)`、極太、tabular nums、`pointer-events-none`。
- Matter.js Canvasより前面に置き、背景座布団は使用しない。
- Pomoは `text-white/90`、Breakは濃色。Breakテーマへ700msで遷移する。

### 2.3 上部ツールバー

- カード上端からモバイル12px、sm以上20px。左右はモバイル12px、sm以上24px。
- 1行の横Flexを維持する。モバイルでは左寄せ、md以上で左右グループを `justify-between`。
- 狭い画面では `overflow-x-auto` と `touch-pan-x` により横スワイプ可能。親幅を押し広げない。
- `.no-scrollbar` によりFirefox、旧Edge/IE系、WebKitのスクロールバーを非表示にする。
- ボタンは `shrink-0`。モバイルは小さなpadding・gap・text-xs、sm以上で通常サイズへ戻す。
- 左グループ: 選択中Presetに応じたPencil Pomo時間、Coffee Break時間、Preset選択ボタン。初期表示は25m／5m。
- 右グループ: Play、Pause、Reset、Repeat、ブーストモード、Shop、Settings。ブーストモードはPremiumのみ操作でき、Free／GuestにはPremium説明を表示する。Gold所持数は重複表示せずStudy Progress表示へ統合する。統合デバッグモード時のみZap、UFOデバッグ、猫デバッグ、10sを追加表示する。
- インタラクティブUIはCanvasより前面で、Canvasはポインターイベントを受け取らない。

### 2.4 広告枠

- AdSense共通scriptはホームルートの `page.tsx` から `afterInteractive` で一度だけloadする。Root Layoutではloadしないため、`/privacy`、`/terms`、404等の別ルートはRepository上のloader対象外である。
- 手動広告unit、`data-ad-slot`、`ins.adsbygoogle`、`adsbygoogle.push`、Desktop/Mobile広告placeholderは実装しない。旧placeholderの30秒refresh stateも使用しない。
- Login / Signup、Settings、Shop / Premium、Premium解約、Alert / 確認、Reward、game-data競合・同期エラーはホームと同一URL上の操作状態であり、アプリ管理の広告unitやplaceholderは表示しない。
- ホームでloaderを読み込んだ後にモーダルが開いても、React stateだけでAuto Adsを確実に停止できるとはみなさない。Auto Adsの有効状態、配置、ページ除外、Premium除外および実配信はAdSense管理画面とProductionで別途確認する。
- 広告動画は現在5秒のアプリ内疑似UIであり、Google AdSense広告unitではない。
- Canvasの表示開始位置はモバイルで上から7.75rem、`md` 以上では上端0を維持する。

### 2.5 標高表示

- Home上部の既存Study Progressステータス右側に、次の500m単位のCheckpoint標高と細いProgress Barを表示する。Checkpointは表示専用の指標であり、標高計算、Reward、Game Event、保存形式を変更しない。
- Progressは検証済み現在標高を次のCheckpoint標高で割って算出し、0〜100%へ制限する。Checkpoint到達時は次の500m地点へ切り替える。非有限、負数、Safety Envelope外または未取得の標高は表示計算へ採用せず、0mとして次の500mを表示する。
- 右下の現在標高バッジは重複表示を避けるため表示しない。現在標高State、最高標高の保存、Canvasとゲーム内部の参照は従来どおり維持する。

### 2.6 法務リンクの配置

- Homeのゲームカードには利用規約・プライバシーポリシーへのリンクを表示しない。旧左下プライバシーポリシーリンクは削除済みとする。
- UI上の法務導線はSettings Modal最下部の控えめなTerms / Privacyリンクへ一本化する。
- AdSense・OAuth審査および外部からの直接参照用に、公開URL `/privacy` と `/terms` をそれぞれ独立した静的ページとして維持する。Home画面には重複リンクを戻さない。
- OAuth同意画面にはホームページ `/`、プライバシーポリシー `/privacy`、利用規約 `/terms` を別々のURLとして登録する。

### 2.7 公開法務ページ

- `/privacy` と `/terms` はstatic Server pageから言語追従用Client Componentを描画し、独自に `h-[100dvh] overflow-y-auto` を持つ。グローバルbodyのoverflow hidden下でも縦スクロール可能で、認証状態に依存せず直接アクセスできる。
- 両ページとも最大幅3xlのレスポンシブカードとトップへ戻るリンクを持ち、Next.jsの静的export対象とする。
- `/privacy` はSettings内のPrivacy Modalと同じ日英ポリシー本文を選択言語で参照し、Firebase Authentication、アプリ所有localStorage、Production D1のPremium関連データと認証済みgame-data同期、Stripe、Cloudflare、AdSense共通libraryとCookie等の条件付き取扱い、GA4によるアクセス解析、保存・削除機能の実装範囲を区別して記載する。Google広告ポリシー、Googleサービスの情報利用、Google Analyticsオプトアウトの外部リンクと免責事項も日英で維持する。
- `/terms` はSettings内のTerms Modalと同じ日英規約データを選択言語で参照し、サービス目的、アカウント管理、禁止事項、知的財産、サービス変更・停止、免責・責任制限、規約変更を含む。
- 外部Googleリンクは別タブで開き、`noopener noreferrer` を付与する。

### 2.8 Shop / Reward Modal

- Shopはカード全体を覆う絶対配置。背景クリックで閉じ、ダイアログ内のmousedownは伝播停止。
- Shopカードは最大lg。上部ステータス列にはUFO解放・Octopus解放だけを同一ラインで表示し、その下に3種アイテムの所持数・使用操作・バフ残り時間を表示する。Shop内では所持Goldバッジを表示しない。消費アイテム発動中は使用ボタン自体が `MM:SS` 表示となり、追加の時間行やOctopus大型カードは持たない。既存商品群の末尾にはプレミアム案内カードを配置し、狭い画面ではモーダル内部だけを縦スクロールしてviewport外へのはみ出しを防ぐ。CTAは未ログイン時にAuthModal、認証済み時に専用APIのCheckoutを開始し、処理中またはPremium有効時は二重押下を防ぐ。
- Reward選択はShopより前の `z-[60]`、最大md。疑似動画中は5秒カウントを表示する。アイテム獲得時は同じレイヤーの操作非遮断トーストへ切り替わり、自動でフェードアウトする。
- Standardの疑似動画選択と獲得アイテムトーストは `language` Propsだけで日本語／英語表示を切り替え、抽選、付与、タイマー再開、ボーナス状態を変更しない。
- Break時はアプリ、カード、ボタン、モーダル、Canvas背景を明るいテーマへ遷移する。既存実装には休憩アクセントとしてemerald色が存在する。

### 2.9 言語設定 / Settings Modal

- ヘッダーツールバーのLucide `Settings` 歯車ボタンから設定モーダルを開く。
- 設定モーダルでは `日本語`（`ja`）と `English`（`en`）をラジオボタンで選択し、選択直後にヘッダー、ページタイトル、Shop、Reward、PWA誘導、Settings内のTerms / Privacyリンクと法務本文を切り替える。公開 `/privacy`・`/terms` は保存済み言語を復元する。
- 言語Stateは `page.tsx` が所有し、`src/utils/translations.ts` の辞書を参照する。Shopは `language` Propsを受け取り、購入・使用・アンロック処理を変更せず表示文言だけを切り替える。
- 初期言語はClient Effect内で決定し、SSR / static prerenderの初期Stateは `ja` に固定してhydration mismatchを防ぐ。ブラウザ実行前に `window`、`navigator`、`localStorage` を参照しない。
- 選択言語はlocalStorageキー `pomotm_lang` に `ja` または `en` として保存し、保存済みの有効値をブラウザ言語より必ず優先する。
- 保存値がない、破損している、またはlocalStorageが利用不能な場合は、`navigator.languages` と `navigator.language` から最初の `ja` / `en` 系言語を採用する。`ja` 系は日本語、`en` 系は英語、対応言語が見つからない第三言語は英語、ブラウザ言語自体を取得できない場合は日本語へフォールバックする。
- 言語変更時はルート要素の `lang` 属性も同じ値へ同期する。
- ブラウザタイトルは既存のタイマータイトルEffectにより、現在言語のPomo / Break表記へ同期する。言語自動判定のためにタイマー計算やdeadlineを変更しない。
- SettingsにはLucide `Volume2` / `VolumeX` を使う「音量 / Sound」スイッチを配置し、ON/OFFを即時に `page.tsx` のState、PhysicsCanvasのRefへ同期する。Matter effectの依存配列は変更しない。
- Settings Modalはカード全体を覆う `z-[70]`。背景クリックまたは閉じるボタンで閉じ、Pomo/Breakテーマを継承する。
- Settings Modal最下部には、抑えたグレーの小文字で「利用規約 | プライバシーポリシー」または英語表記を横並びに表示する。各リンクはページ遷移せず、Settingsより前面のスクロール可能な法務モーダルを開く。

### 2.10 ゲスト利用とアカウント認証

- アプリは常にゲスト利用を既定とし、起動時や通常操作時に認証モーダルを自動表示しない。未ログインでもタイマー、物理ゲーム、アイテム、設定などの基本機能を制限しない。
- Settings Modal内のアカウント設定からだけ認証モーダルを開く。未ログイン時は「ログイン / アカウント作成」、ログイン時はメールアドレス・表示名とログアウト操作を表示する。
- `AuthModal` は設定画面の上に `z-[80]` で重なり、Firebase AuthenticationによるGoogleポップアップ認証、メール／パスワードのログイン・新規登録タブ、後で閉じる操作を提供する。閉じた場合は元の設定画面へ戻る。
- Googleログインは `signInWithPopup(auth, googleProvider)` を使用する。ページ遷移や独自 `/api/auth` Routeを使用せず、成功時はFirebaseの認証Stateへ即時反映してモーダルを閉じる。
- メールログインは `signInWithEmailAndPassword()`、新規登録は `createUserWithEmailAndPassword()` を使用する。登録直後に `updateProfile()` で1〜80文字の表示名を保存する。
- メール新規登録のパスワードは8〜30文字とし、英大文字・英小文字・数字を各1文字以上必須とする。Firebaseへ送信する前にクライアントで検証し、不適合時は日英の案内を表示する。ログイン時の既存パスワード条件は変更しない。
- パスワード入力欄にはLucideの `Eye` / `EyeOff` による表示切替を設ける。初期値は非表示で、表示状態やパスワード値をlocalStorage、sessionStorage、Cookieへ保存しない。
- メール新規登録後は `sendEmailVerification()` で確認メールを送り、確認後の戻り先を現在のアプリoriginに指定する。登録直後のFirebaseセッションは維持するが、確認リンクを開くまではpassword providerの未確認ユーザーをログイン済みUIへ表示しない。
- 認証待機中はアプリのフォーカス復帰、表示復帰および低頻度の確認処理で `reload(user)` を実行する。`emailVerified` がtrueになった時点で既存の `onAuthStateChanged()` と同期し、追加のログイン操作なしで認証モーダルを閉じる。
- メールログイン成功後も `user.emailVerified` を検査し、未確認なら案内と再送ボタンを表示して即座にサインアウトする。再送時は入力済み資格情報で一時的に再認証し、メール送信後に再びサインアウトする。
- 確認メール再送は成功後60秒間無効化し、残り秒数をボタン内に表示する。Googleポップアップ認証はメール確認判定の対象外とする。
- Settings Modalは `onAuthStateChanged()` を購読し、Firebase `User` の表示名・メール・プロフィール画像を描画する。password providerの未確認ユーザーは表示対象から除外し、ログアウトは `signOut(auth)` を実行する。
- Firebaseの永続セッションはWeb SDKへ委譲する。認証情報、パスワード、ID tokenをアプリ独自のlocalStorageへ保存しない。
- Firebase設定はすべて `NEXT_PUBLIC_FIREBASE_*` 環境変数から読み、コードへ実値を埋め込まない。未設定時に疑似ユーザーを生成しない。
- Firebase Web Appはブラウザ上かつ必須の公開設定値が揃った場合だけ初期化し、`getApps()[0]` があれば再利用する。静的プリレンダーまたは設定未投入のbuildではApp/Auth/Providerを生成せず、疑似ユーザーやハードコード値を使用しない。Google Providerのブラウザ固有設定はProvider生成後だけ適用する。
- Firebase App Checkは公開reCAPTCHA Enterprise site keyが設定されたブラウザ環境だけでFirebase Appと同じライフサイクル上に初期化し、`getAuth()` より先に有効化する。token auto refreshを有効化し、Hot Reload時も同じApp Checkインスタンスを再利用する。
- App Checkのローカルdebug providerは非productionかつ専用環境フラグが明示された場合だけ利用する。debug tokenをコード、公開環境変数、リポジトリへ保存せず、ゲーム用debug modeと混同しない。
- AuthenticationへのApp Check enforcementはFirebase Authentication with Identity Platformへのアップグレード、Firebase / Google Cloud ConsoleでのWeb App・reCAPTCHA Enterprise key登録、metrics監視を終えてからConsoleで有効化する。コード配備だけをenforcement完了と扱わない。
- Firebase Admin SDKはクライアントbundleへ含めない。認証状態監視とログイン操作はClient ComponentのEffectまたはユーザー操作からのみ開始し、静的build中には実行しない。

### 2.11 利用規約・プライバシーポリシーモーダル

- `TermsModal` と `PrivacyModal` はSettings Modalからだけ開き、`z-[90]` でSettingsより前面に表示する。背景クリック、右上の閉じるアイコン、下部の閉じるボタンでSettingsへ戻る。
- モーダルカードは `max-w-2xl`、viewport内の最大高を持ち、長文部分だけを縦スクロールさせる。Pomo/Breakテーマ、スマートフォン幅、日本語／英語切替を継承する。
- 利用規約はサービス目的、アカウント管理、禁止事項、知的財産、サービス変更・停止、免責・責任制限、規約変更を含む。
- プライバシーポリシーはFirebase/Googleプロフィール情報、メール確認状態、アプリ所有localStorageとFirebase SDKの認証永続化の区別、Production D1のPremium関連データと認証済みgame-data同期、Stripe、Cloudflare、AdSense共通library、GA4の標準アクセス解析とCookie等、技術情報、利用目的、委託先、第三者提供制限、安全管理、保存期間、削除、未成年者、変更方針を含む。未実装の問い合わせ／一括削除機能を現在利用可能とは記載しない。
- Googleのパスワード、決済カード番号、Firebase ID tokenをアプリ独自に保存しないことを明記する。実在しない運営者名・連絡先・保証を記載しない。

## 3. 現在のデバッグ機能・制御仕様

### 3.1 Zapタイマーデバッグ

- 上部ツールバーのZapボタン。統合デバッグモード時のみ表示する。
- `useTimer.debugEnabled` と `debugRef` で管理する。
- ONかつPomoかつ再生中のみ、1,000msごとに通常供給コールバックを実行する。
- Pause、Reset、モード切替で供給Intervalを停止する。再Start時にONなら再開する。
- Breakでは実行しない。
- 統合デバッグモードがOFFになった場合はState、Ref、Intervalを強制的にOFFへ戻し、非デバッグ環境から有効化できない。

### 3.2 UFOデバッグ

- 上部ツールバー最右側付近のDisc3アイコン。統合デバッグモード時のみ表示する。
- React State `debugUfoMode` を `PhysicsCanvas` の `debugUfoModeRef` へ同期する。
- ONかつPomo再生中はBird、Plane、Satellite、Balloon、Rocket、通常供給待ちを消去し、UFOを最大5機まで即時補充する。
- 5機は左右交互、別位相・周波数・振幅・Y目標を持ち、独立して有機的にホバーする。
- UFOデバッグ中は親の通常トマト供給、Rocket、Octopusを停止する。
- OFFへ戻す際は通常UFO抽選時刻を再設定し、複数UFOが残っていれば1機へ縮小する。
- `PhysicsCanvas` 内でも `isDebugModeRef && debugUfoModeRef` を有効条件とし、通常ユーザー環境ではUFOデバッグ処理へ入らない。

### 3.3 猫デバッグ

- 上部ツールバーでUFOデバッグボタンの隣に表示するCatアイコン。統合デバッグモード時のみ表示する。
- React State `debugCatMode` を `PhysicsCanvas` の `debugCatModeRef` へ同期する。
- ON時は通常供給の猫フラグを100%成立させ、Balloon分岐を使用せずBird、Plane、Satelliteから猫を単独ドロップする。モード中は全経路のトマトMatter Body生成を入口でも遮断する。
- OFF時は既存の抽選を維持し、通常環境は1/1,000、統合デバッグ環境は1/100で猫の単独ドロップへ切り替える。
- 猫デバッグとUFOデバッグは排他的に動作する。一方をONにすると他方をOFFにし、通常キャリアが停止するUFOデバッグ中に猫の検証経路が失われることを防ぐ。
- 統合デバッグモードがOFFになった場合、`debugCatMode` と `debugUfoMode` をともにOFFへ戻す。デバッグON/OFF状態は永続化しない。

### 3.4 10秒タイマースキップ

- 統合デバッグモード時のみツールバーへ表示する。
- FastForwardアイコンと `10s` 表記。
- 押下時、現在の残り時間を10秒へ設定し、再生中ならdeadlineも更新する。
- 本番ビルドでは描画しない。

### 3.5 物理診断ログと画面オーバーレイ

- NaN・Infinity検出、速度クランプ、異常Body除去は統合デバッグモードに関係なく常時有効。
- `beforeUpdate` / `afterUpdate` でNaN・Infinityを検出した時に、安全処理は常に発火する。
- 同一reason/body IDのログは2秒以内の重複出力を抑制する。
- 猫関連の診断は `[CatDiagnostic]` として、標高の1回10,000m以上の変化、カメラYの10,000以上の変化、非有限値、猫運動値の異常、表面読み取り中のBody変更を記録する。標高の異常Body／候補だけは標高State・高高度イベントへ反映せず最後の正常値を維持し、Matter.js Bodyや物理挙動は補正しない。その他の診断ログは観測のみ行う。
- 統合デバッグモード時のみ、`console.error("[PhysicsDiagnostic]", ...)` へ原因、phase、Body詳細、Body数、カメラ、全トマトスナップショットを出力する。
- 統合デバッグモード時のみ、Canvas左上付近 `(12, 76)` に赤い `PHYSICS ANOMALY DETECTED` オーバーレイを描く。
- アラートは再代入またはコンポーネント再初期化まで保持され、自動消去タイマーはない。
- 異常Bodyのみを除去し、World全体やエンジンは停止しない。

### 3.6 その他の可視ステータス

- Home上部に次のCheckpoint標高と現在標高に基づくProgress Barを表示する。現在標高そのものはゲーム内部で維持し、右下へ重複表示しない。
- Shopに各アイテムの所持数、各バフのボタン内残り時間、永久解放状態を表示する。所持GoldはHomeのStudy Progress表示と`/study`の通常Reportに表示する。
- Reward疑似動画中は残り秒を大きく表示する。
- アプリ管理の広告unitまたは空の広告placeholderは画面に表示しない。

### 3.7 統合デバッグモード

- 判定ロジックは `src/hooks/useDebugMode.ts` に一元化する。
- 次のいずれかを満たす場合だけ `isDebugMode = true`。
  - URLクエリの値が厳密に `debug=true`。
  - `process.env.NEXT_PUBLIC_DEV_MODE === "true"`。
  - `process.env.NODE_ENV === "development"`。
- `debug=false`、`debug=1`、`debug=True`、`debug=truefoo` はURL条件として成立しない。
- URLはClient ComponentのEffect内で安全に読み、SSR中に `window` へアクセスしない。ブラウザのpopstate時にも再評価する。
- デバッグ判定および各デバッグON/OFF状態はlocalStorageへ保存しない。
- 通常ゲームのイベント、物理安全処理、タイマー、Canvas描画は統合デバッグモードの影響を受けない。

## 4. ファイル構造と主要コンポーネント

### 4.1 核心ファイル

| ファイル | 責務 | 変更時の保護事項 |
| --- | --- | --- |
| `src/components/PhysicsCanvas.tsx` | Matter Engine/World所有、RAF、Body lifecycle、衝突、感染、Terrain、カメラ、全高度イベント、描画統括 | `Engine.update`の位置、Ref同期、Set間移動、イベント順、描画順を維持。最重要核心ファイル |
| `src/app/(runtime)/page.tsx` | 全画面UI、React State、タイマー接続、Reward、アイテム付与・使用、永久解放購入、Gold通貨、認証モーダル開閉、Spaceキー、ホーム限定AdSense loader | z-index、モバイルCanvas top 7.75rem、ツールバーの横スクロールとno-scrollbar、上部Checkpoint表示、モーダル制御を維持 |
| `src/hooks/useTimer.ts` | 選択中PresetのPomo／Break時間、deadline、通常・デバッグ供給、モード遷移 | Pauseと供給停止の連動、完了時コールバック順、実行中残り時間を維持 |
| `src/hooks/useDebugMode.ts` | URL、公開環境変数、NODE_ENVから統合デバッグモードを判定 | 厳密な`debug === "true"`、SSR安全性、localStorage非使用を維持 |
| `src/constants/assets.ts` | 確率、間隔、物理設定、保存キー、SVG Path、初期State | 数値変更はゲームバランスと永続化互換性へ直結 |
| `src/types/game.ts` | Canvas Props/Handle、Body plugin、各イベント、Shop型 | Runtimeのイベントオブジェクト構造と一致させる |

### 4.2 補助ファイル

| ファイル | 責務 |
| --- | --- |
| `src/app/layout.tsx` | SEO Metadata、Open Graph、Twitter Card、環境設定時のGA4共通script、全ページ共通HTML構造 |
| `src/app/(runtime)/layout.tsx` | Home／Studyのpure parallel routeを構成し、soft navigation中のHome runtimeを保持する共有Layout |
| `src/components/StudyRuntime.tsx` | `@study` active判定、Homeの非操作化、単一の認証／Study Progress context、Study overlayを管理 |
| `src/app/manifest.ts` | PWA Manifest Metadata Route、standalone表示、テーマ色、アプリアイコン定義 |
| `src/app/globals.css` | Tailwind読込、全画面overflow制御、button cursor、no-scrollbar |
| `src/app/privacy/page.tsx` | AdSense審査向けプライバシーポリシーのstatic routeと英語Metadata |
| `src/app/terms/page.tsx` | OAuth審査・直接参照向け利用規約のstatic routeと英語Metadata |
| `src/app/(runtime)/@study/study/page.tsx` | Study Report、My Study Card、月間heatmap、Daily／Weekly／Monthly集計、Premium Pomo insightsを表示する静的export対象のClient page |
| `src/components/ShopModal.tsx` | Shopの表示、標高3,000mによるBalloon/Rocket文言切替、消費型アイテムの所持数・使用UI、永久解放購入UI、PremiumPlanCardの配置 |
| `src/components/PremiumPlanCard.tsx` | プレミアム案内、Firebase認証状態、AuthModal導線、Checkout開始、検証済みPremium状態表示 |
| `src/components/PremiumCancellationModal.tsx` | 期末解約の説明、確認、送信中、成功、失敗表示と二重送信防止 |
| `src/components/GameDataConflictModal.tsx` | GuestとD1が併存した場合の明示的二択、閉じても再選択できる通知、同期失敗表示 |
| `src/components/GameDataBackupNotice.tsx` | Account Data採用前に保護したGuest snapshotの復旧／明示削除導線 |
| `src/components/GuestStudyImportModal.tsx` | Guest Study履歴の対象Account・件数・合計時間を確認してからimportする所有権境界 |
| `src/components/SettingsModal.tsx` | 言語、音声、Firebaseアカウント表示、ログアウト、Premium状態、解約Modal導線、Pomo/Breakテーマ対応 |
| `src/components/AuthModal.tsx` | Firebase Googleポップアップ認証、メール／パスワードのログイン・新規登録、表示名更新、認証中・エラー表示 |
| `src/components/TermsModal.tsx` | 日英利用規約のスクロール表示、Settingsへ戻る閉じる操作、Pomo/Breakテーマ対応 |
| `src/components/PrivacyModal.tsx` | 日英プライバシーポリシーのスクロール表示、Settingsへ戻る閉じる操作、Pomo/Breakテーマ対応 |
| `src/components/LegalDocumentPage.tsx` | 保存済み言語に追従する公開Terms／Privacy本文、外部ポリシー、免責事項、トップ導線 |
| `src/components/RewardModal.tsx` | 日英の疑似リワード動画UI、自動フェードする獲得アイテムトースト |
| `src/components/PWAInstallPrompt.tsx` | beforeinstallprompt保持、スタンドアロン判定、7日間の再表示抑制、日英インストール誘導UI |
| `src/components/StudyReport.tsx` | Current Streak、累計Pomo、累計時間、既存game-dataの現在所持Goldの表示 |
| `src/components/StudyCalendar.tsx` | 前月／翌月へ移動できる月間日別heatmap、未来日の無効化、日付選択 |
| `src/components/PremiumStudyReport.tsx` | 検証済みPremium向けPomo insightsのtrend、時間帯／曜日傾向、比較、自己最高記録とFree向け導線 |
| `src/components/StudyCard.tsx` | My Study Cardのclient-side preview、表示項目／比率選択、投稿文編集、download／clipboard／share fallback UI |
| `src/components/TimerModeSwitchDialog.tsx` | 実行中のPomo／Break手動切替をCancel優先で確認する日英Modal、Escape、フォーカス循環・復元 |
| `src/components/MultiTabControlDialog.tsx` | 待機tabのread-only状態、日英の操作移譲確認、失敗理由を表示するModal／notice |
| `src/components/TimerPresetModal.tsx` | Classic／Deep Pomo／Long Pomoの選択、Premium表示、変更可能状態の案内 |
| `src/hooks/useGameStorage.ts` | Guest localStorage、認証済みD1 cache、claim、revision同期、競合選択、ユーザー切替、カメラ状態API |
| `src/hooks/useGameWriterLease.ts` | Web LocksによるGame writer選出、BroadcastChannel経由の承認済みwriter移譲、非対応browserでのmutation停止 |
| `src/lib/tabControlTransfer.ts` | 非永続Timer handoff payload、BroadcastChannel message validation、対象tabのLock予約判定 |
| `src/hooks/useGoldTomatoes.ts` | `/study`で既存Guest／account game-dataから現在所持Goldを読み取る表示専用hook |
| `src/hooks/usePremiumEntitlement.ts` | `/study`で既存認証済みPremium APIの結果をfail-closedに扱うhook |
| `src/hooks/useStoredLanguage.ts` | 保存済み`pomotm_lang`、browser language、storage eventから法務／PWA等の言語を復元・同期 |
| `src/hooks/useStudyProgress.ts` | Guest履歴、owner別outbox、Guest import、認証済みStudy API同期、日付変更時のstreak更新 |
| `src/utils/canvasRenderer.ts` | Tomatoおよび全CarrierのCanvas描画、SVG Path2D、Satellite電波 |
| `src/utils/physicsSafety.ts` | めり込み30%補正、有限数検査、速度30超から25へのクランプ |
| `src/utils/terrainUtils.ts` | 中央Core範囲、可視Body抽出、Compound Terrainパーツ生成 |
| `src/utils/gameUtils.ts` | clamp、smoothStep、色補間、空色、診断種別、バフ時間整形 |
| `src/utils/translations.ts` | `ja` / `en` の対訳辞書、利用規約・プライバシーポリシー本文、言語型、`pomotm_lang` 保存キー、保存値検証 |
| `src/lib/config.ts` | タイマー時間、供給間隔、基本World寸法などのアプリ設定 |
| `src/lib/firebase.ts` | Firebase Web SDKの単一初期化、reCAPTCHA Enterprise App Checkのbrowser-only初期化、Firebase AuthおよびGoogleAuthProviderのexport、環境変数参照 |
| `src/lib/premium.ts` | Firebase ID tokenとApp Check tokenを付けたPremium API client、型付き状態取得、Stripe Checkout URL検証 |
| `src/lib/boostMode.ts` | Premium／game hydrationによるBoost認可の純粋判定 |
| `src/lib/tomatoSupply.ts` | Debug／Boostが共有する高頻度トマト供給の純粋判定と1秒間隔 |
| `src/lib/gameData.ts` | Firebase ID tokenとApp Check tokenを付けたgame-data API client、snapshot検証、claim／revision update |
| `src/lib/gameDataBackup.ts` | Guest game snapshotのowner別backup、読戻し検証、復旧・明示削除 |
| `src/lib/gameSnapshotStorage.ts` | owner／generation付きcanonical game snapshotのatomic commitとstorage event検証 |
| `src/lib/storageCompatibility.ts` | 既存`tomato-focus:*`を優先し、一時的な`tomato-Pomo:*`をread-only fallbackとして扱う互換読込 |
| `src/lib/browserLock.ts` | Game／Studyの保護対象mutationをWeb Locksで直列化し、非対応時にfail closedとする共通処理 |
| `src/lib/authLinking.ts` / `src/lib/authLifecycle.ts` | Firebase provider collisionのUID維持linkとapplication-wide hydration gate |
| `src/lib/ownerHash.ts` | 生UIDをStorage Keyへ保存しないためのSHA-256 owner hash生成 |
| `src/lib/studyProgress.ts` | Firebase ID tokenとApp Check tokenを付けたStudy API client、Session生成、response検証 |
| `src/lib/studyProgressCore.ts` | IANA／DST対応の日付変換、日別集計、Current／Longest Streakの共有純粋関数 |
| `src/lib/studyPersistence.ts` | 旧`focusDurationSeconds`互換を含むGuest／owner別Study履歴、pending journal、outboxの検証・永続化 |
| `src/lib/studyImport.ts` | owner固定・100件chunk・exact receipt・再開cursorを持つGuest Study import transaction |
| `src/lib/studyCalendar.ts` | 月境界、月末、うるう年、選択日clampを扱う月間Calendar表示用の純粋関数 |
| `src/lib/premiumStudyInsights.ts` | 既存の日別Study集計からWeekly／Monthlyの比較・trend・根拠付き提案を生成する純粋関数 |
| `src/lib/studyCard.ts` | 既存の日別Study集計から直近7日の共有用read-only summaryと選択可能metricを構成する純粋関数 |
| `src/lib/studyCardImage.ts` | 公式iconと日英copyを用いて3種類の高解像度Canvas PNGを描画するclient-only helper |
| `src/lib/timerModeSwitch.ts` | 現在モード・選択モード・実行状態からno-op／即時切替／確認を決める純粋関数 |
| `src/lib/timerPresets.ts` | 運営定義Presetの時間、Premium gate、変更可能状態、25分Study記録境界を表す純粋関数 |
| `src/types/db.ts` | D1のusers/accounts/sessions/rankings/user_items/subscriptions/webhook event/game_progress行型、書込型、プレミアム判定ヘルパー |
| `schema.sql` | Cloudflare D1の正規スキーマ、Subscription・Webhook冪等性・game progress・Study progressを含む外部キー・制約・索引 |
| `migrations/0001_stripe_webhook_events.sql` | Stripe event時刻とWebhook冪等性テーブルの差分案。liveに同等schemaは存在するがmigration適用履歴は未確認 |
| `migrations/0002_game_progress.sql` | 認証済みUIDごとのgame_progressを追加する差分。2026-10-22 JSTにProduction適用・read-only schema検証済み。D1内のmigration履歴は未確認 |
| `migrations/0003_study_progress.sql` | `users.study_time_zone`、`focus_sessions`、user/completed_at indexを追加する適用済み不変差分。SHA-256 `93D6B130DCC3FE37F66E60EF738DD82714F7AB1118EF9FA34429002F78739C3F`を2026-11-17 JSTにProduction適用・read-only schema検証済み。再実行・名称書換えは禁止。D1内のmigration履歴tableは未確認 |
| `workers/stripe-api/src/index.ts` | Stripe Checkout、Firebase/Auth App Check検証、Webhook署名検証、D1 Premium同期、game-data API、Study履歴／timezone API |
| `workers/stripe-api/wrangler.jsonc` | `pomo-tm-stripe-api` のProduction D1 binding、公開variable、test environmentを定義。secret値は含めない |
| `.env.example` | Firebase公開設定、Premium API公開URL、Stripe Workerのsecret／variable名だけを示すプレースホルダー |
| `SECURITY.md` | 現在の通信境界、App CheckとConsole設定、コスト・quotaリスク、将来APIの必須防御 |
| `next.config.ts` | 開発オリジン許可、`output: "export"` による静的 `out` 生成 |
| `wrangler.production.json` | Production frontend `pomo-tm` の静的Assets・Custom Domainを定義するD1 bindingなしの明示的deploy入力 |
| `wrangler.test.json` | Productionと異なるTest Worker名、workers.dev、test D1 bindingを定義し、Production Custom Domainを持たないfrontend Test入力 |
| `package.json` | Next.js static build後にProduction／TestそれぞれのWrangler configを明示するpreview／deploy／dry-runの実行順序 |

### 4.3 コンポーネント間のデータフロー

```text
page.tsx
├─ useTimer
│  └─ awardTomato() ──> PhysicsCanvas.drop(golden)
├─ useGameStorage
│  └─ counts / currency / item inventory / buffs / unlocks / altitude を永続化
├─ PhysicsCanvas
│  ├─ onBonusTomato() ──> 論理獲得数更新
│  ├─ onGoldenTomatoDrop() ──> 所持Gold・累計Gold更新
│  └─ onAltitudeChange() ──> 現在標高・最高標高更新
├─ ShopModal
│  ├─ 消費型アイテム使用時に所持数を1減らして30分バフを開始
│  ├─ 永久解放購入時のみ PhysicsCanvas.removeGolden(count)
│  └─ PremiumPlanCard ──> Firebase token + App Check token ──> Stripe API Worker
├─ SettingsModal
│  ├─ 言語選択 ──> page.tsxのlanguage State更新 ──> pomotm_lang保存・UI即時更新
│  └─ onAuthStateChanged ──> Firebase User表示 / signOut(auth)
├─ AuthModal
│  ├─ Google ──> signInWithPopup ──> Firebase Authentication
│  ├─ 新規登録 ──> createUserWithEmailAndPassword ──> updateProfile
│  └─ Email login ──> signInWithEmailAndPassword ──> Firebase Authentication
└─ RewardModal
   └─ 動画選択 ──> アイテム付与 ──> 自動消滅トースト／休憩タイマー再開
```

### 4.4 `PhysicsCanvas` 公開APIと主要Props

- Imperative Handle:
  - `drop(golden: boolean)`: 現在高度の供給キャリアを開始または特殊イベント中のキューへ追加。
  - `removeGolden(count: number)`: World上のGold Bodyを上側から削除し、実削除数を返す。
- ゲーム状態PropsはMatter.jsのメインEffectを再作成せず、Refへ同期して長寿命RAFから参照する。
- ブーストモードはHomeで既存Premium entitlementとgame hydrationを通過した場合だけ`useTimer`へ認可済みON状態を渡す。`PhysicsCanvas`はBoost固有のProp、Premium判定、Storage、API通信、UFO描画経路を持たず、既存`drop(golden)`だけを処理する。
- Matter.js初期化Effectの依存配列は `[hydrated]` のみ。State変化ごとにEngineを再生成しない。

### 4.5 既知の未使用・限定使用項目

現在の挙動を誤認しないため、以下を明示する。

- `CONFIG.world.initialCameraScale`、`CONFIG.maxRestoredBodies`、`CONFIG.goldenChance` は現在の主要ロジックでは未使用。
- `PhysicsCanvasProps.counts` は渡されるが、Body復元や描画には未使用。
- `UnlockedItems.bird` / `balloon` は保存可能だが、現在のShopに購入UIはなく、通常キャリアの発生条件にも使われない。
- 広告unit／slot、`adsbygoogle` 呼出し、空の広告placeholderは組み込まれていない。公開AdSense client IDを含むGoogle scriptはホームルートだけでloadする。同じURL上の操作状態に対するAuto Ads除外とPremium除外はRepositoryだけでは保証できず、AdSense管理画面とProductionの現在状態は未確認である。

## 4.6 タイマーモード切替・連続モード・休憩リセット・アイテム獲得通知

- Pomo／Breakのタイマー実行中に別モードを手動選択した場合は、現在のタイマーがリセットされることを日英の専用ダイアログで確認し、承認後だけ既存のPause・初期時間リセット・切替処理を1回実行する。Cancel、Escape、背景CancelではTimer、残り時間、Boost、Bonus、Reward、Game Dataを変更しない。Pause中は確認なしで切り替え、同じモードの再選択は何もしない。Boost中のPomo→Breakも同じ確認境界を通す。
- 休憩モード中にリセットを行う場合は、現在の休憩時間とボーナスが失われることを既存の確認表示で伝え、承認後のみ実行する。
- 自動切替は `canUseAutoSwitch` による権限ゲートを必ず通す。`canUseAutoSwitch = isPremium` であり、Standardではfalse、Premiumではtrueとする。falseへ変化した場合は自動切替StateとRefを即座にOFFへ戻す。
- Premiumのボーナス自動取得と連続再生は別機能である。Premiumは連続再生のON/OFFにかかわらずPomo完了時に広告動画を表示せずボーナスを開始する。連続再生がONの場合だけ、Break完了後も停止せずPomoと供給スケジュールを再開する。
- Pomo完了時のランダムアイテム抽選・インベントリへの1回限りの加算は、自動切替の有無にかかわらず維持する。`pendingItemRewardRef` と `itemRewardGrantedRef` による二重付与防止を変更しない。
- アイテム獲得表示は操作を遮るモーダルではなく、自動消滅するトーストである。ズームインと発光を伴って表示し、1.5秒後にフェードを開始、2秒後に自動で閉じる。手動の開封・受取ボタンは表示しない。
- Standardでは従来どおり動画選択を表示する。動画完了時はボーナス、スキップ時は通常Breakを開始し、どちらもアイテムトーストを表示する。Premiumでは動画選択を表示せず、ボーナスを自動取得して同じアイテムトーストを表示する。
- Matter.jsの更新はタイマー・動画・トーストの状態に関係なく継続する。

## 4.7 Firebase Authentication連携

- 認証基盤はFirebase Authenticationへ一本化する。Auth.js、NextAuth Route Handler、Credentials Provider、独自D1 Adapter、独自メール登録APIは使用しない。
- Firebase Web App設定は `NEXT_PUBLIC_FIREBASE_API_KEY`、`NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`、`NEXT_PUBLIC_FIREBASE_PROJECT_ID`、`NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`、`NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`、`NEXT_PUBLIC_FIREBASE_APP_ID` から読み込む。Analyticsを将来有効化する場合だけ `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` を設定する。
- `src/lib/firebase.ts` はブラウザ上かつ必須の公開設定値が揃った場合だけFirebase Appを初期化し、既存Appがあれば再利用する。App Check公開site keyがある場合はreCAPTCHA Enterprise providerをAuthより先に一度だけ初期化する。設定済み環境では `appCheck`、`auth` と選択画面を毎回表示する `googleProvider` を共有し、環境変数未設定の静的buildでは各値をnullとしてプリレンダーを継続する。
- Google認証は `signInWithPopup()`、メールログインは `signInWithEmailAndPassword()`、新規登録は `createUserWithEmailAndPassword()` を使用する。新規登録後は `updateProfile()` で表示名を設定する。
- Google popupが `account-exists-with-different-credential` を返した場合だけ、Google credentialと衝突emailをAuth Modalのメモリ内に一時保持し、同じemailの既存メール／パスワードAccountへの再認証後にFirebase公式の `linkWithCredential()` でlinkする。再認証emailの完全一致とlink後のFirebase UID一致を検証し、既存UID、D1 `users.id`、Premium、Game Data、Study Historyのownerを維持する。pending credentialをlocalStorageへ保存せず、link失敗時は途中で成立したメールsessionをsign outする。
- Provider collisionのメール再認証開始前からlink成功または確認済みsign-outまでapplication-wide linking gateを有効にする。Firebase Auth observerが途中のメールUIDを通知しても、Game claim／同期、Study import／同期、Premium hydrationは開始せず、link成功後の同一UIDを再購読してから通常hydrationを開始する。link失敗後にsign-out確認できない場合はgateをfail-closedのまま維持する。
- `credential-already-in-use`、`provider-already-linked`、link失敗では別UIDへsign-inし直したりAccount Dataをmergeしたりせず、安全な失敗を表示する。同一emailだけを根拠に異なるFirebase UIDまたはD1 rowを自動統合しない。Google／メールprovider有効状態、One-account-per-email policy、Authorized DomainsはFirebase Consoleで別途確認する。
- メール新規登録後は `sendEmailVerification()` を実行し、送信成功時は作成直後のセッションを維持する。送信失敗時だけ安全のためサインアウトする。メールログイン後は `emailVerified` がtrueの場合だけモーダルを閉じる。
- 未確認ユーザーの再送操作は、登録直後の同一セッションが残っていればそのUserを使用する。セッションがない場合だけメール／パスワードで一時再認証し、`sendEmailVerification()` 後にサインアウトする。成功後60秒のcooldown中は再送ボタンを無効化する。
- Settings Modalは既存の `onAuthStateChanged()` 購読を一つだけ維持し、フォーカス・表示復帰時に未確認password userを `reload()` して最新状態へ同期する。Effect cleanupで購読とDOMイベントを解除し、未確認Userはログイン済み表示から除外する。ログアウトは `signOut(auth)` を使用する。
- 認証モーダルは設定画面から明示的に開いた場合だけ表示する。未ログイン時に自動表示せず、ゲストはタイマー・物理・ゲーム機能を制限なく利用できる。
- Firebase ConsoleではGoogleとメール／パスワードのSign-in providerを有効化し、ローカルおよび本番のホスト名をAuthorized domainsへ登録する。
- Authentication App Checkを利用する本番projectはIdentity Platformへアップグレードし、Firebase App Checkへ本番Web AppとreCAPTCHA Enterprise score-based keyを登録する。enforcement前にmetricsで正規通信を確認し、料金・quota・提供条件をConsoleで確認する。
- Account Bの認証済みAPI WorkerだけがFirebase ID tokenとApp Check tokenをサーバー検証してD1へ接続する。静的ゲームWorkerとブラウザはD1へ直接接続しない。Cloudflare Rate LimitingはDashboardで実測値に基づきPremiumおよびgame-data endpointへ別途設定する。詳細は `SECURITY.md` に従う。
- `schema.sql` とD1のユーザー・Subscription関連テーブルはPremium状態同期に使用するが、ブラウザ認証やパスワード検証には使用しない。Firebase Authenticationを本人確認の正規経路として維持する。

## 5. 変更時チェックリスト

- `npx tsc --noEmit` が成功すること。
- `npm run build` で `/`、`/privacy`、`/terms` が生成されること。
- `npm run build` で `out` が生成され、`out/index.html`、`out/privacy.html`、`out/terms.html`、`out/manifest.webmanifest` が存在すること。
- `npm run deploy:production:dry-run` と `npm run deploy:test:dry-run` が各configから `./out` のassetsを読み込み、entry-pointまたはassets directory missingを報告しないこと。
- `npm run stripe-worker:dry-run` がStripe専用Workerをsecret実値なしでbundleできること。
- `wrangler.production.json` だけが `pomotm.com` と `www.pomotm.com` のCustom Domainを持ち、D1 bindingを持たないこと。`wrangler.test.json` はTest D1 bindingだけを持ち、Production Custom Domainを持たないこと。
- Pomo/Break/Pause/Reset/Spaceキー、実行中の双方向モード切替確認、Cancel時の残り時間・Boost維持、同一モードのno-op、Standardの広告動画完了／スキップ分岐、Premiumの動画なしボーナス自動取得、ボーナス終了リセットを確認すること。
- ProductionでFirebase ID TokenとApp Check Tokenを伴う `/premium` の結果が `verifiedPremiumAccess` と `isPremium` へ反映され、DevelopmentではDEV Premium DebugがProduction entitlementと分離されること。`cancelAtPeriodEnd = true` でもAPIが `isPremium = true` の期間は連続再生、Boost、Pomo insights、ユニークタイマー、ボーナス自動取得が維持されること。
- Guest／Free／Premium／Premium照会失敗／アカウント切替でブーストモードがfail-closedとなり、Premiumだけが有効化できること。ON時はPomo再生中だけDebugと同じ1秒intervalで既存供給経路を追加し、OFF・Pause・Break・Premium喪失で停止すること。Debugと同時ONまたは反復切替でも供給intervalを重複させず、UFO Debug／通常UFO、Reward条件、Timer／Study Progressを変更しないこと。
- `/study`のPomo insightsは既存`/premium`がtrueのときだけ生成され、Guest／Free／照会失敗時はロックまたはfail-closed表示になること。Daily／Weekly／Monthly trend、前期間の同経過日数比較、曜日・IANA現地時間帯集計、Personal Records、履歴ゼロ／時刻帯field欠損時の分析抑制を確認すること。
- `/study`のPomo insightsを320／375／390／430／768／1024／1440pxで確認し、ページ全体に横スクロールがなく、曜日グラフがカード内に収まり、横長のtrend／Streak／時間帯グラフだけがカード内でスクロールでき、軸ラベルが欠落しないこと。
- FreeのClassic 25／5、PremiumのDeep Pomo 50／10とLong Pomo 90／15が表示され、実行中またはBreak中は変更できず、Premium喪失時は実行中の残り時間を保護して次の遷移からClassicへ戻ること。50／90分完了を25分Study Sessionとして記録せず、連続再生、Boost、Timer完了、Reward処理に重複loopを作らないこと。
- Matter.jsがタイマー停止中とページ非表示中にも更新される一方、Study slot表示中だけは`Engine.update`前で停止し、Home復帰時に同じWorldから再開すること。
- Home→Study→HomeとBrowser Back／ForwardでTimerが継続し、Canvas instanceが二重化・再生成されず、Study中の通常／debug／Bonus供給とHome keyboard操作が停止すること。
- 320px程度の狭い画面でツールバーが親幅を押し広げず、横スワイプでき、スクロールバーが見えないこと。
- `/privacy`、`/terms`、404のstatic outputにAdSense loaderがなく、ホームだけに1件あること。手動広告unit、`data-ad-slot`、`adsbygoogle.push`、空の広告placeholderがないこと。
- モバイルCanvas開始位置が7.75remのまま維持され、Desktop/Mobileで空の広告領域を確保しないこと。
- Home画面に旧プライバシーポリシーリンクがなく、法務リンクがSettings最下部だけに表示されること。
- 通常、Bonus、Gold Boostの色・サイズ独立抽選を確認すること。
- 3,000m、5,000m、10,000mのイベント境界と45秒／15秒切替を確認すること。
- デバッグOFFでZap・UFO・10秒・診断ログ／表示が無効、デバッグONで従来機能が有効になること。物理診断の安全処理は常時動作すること。
- Deep Coreの中央限定Static化、側面Dynamic、Terrain吸収の絶対Y基準を確認すること。
- 猫の通常1/1,000・デバッグ1/100抽選、90ms運搬／落下アニメーション、125ms走行アニメーション、テーマ色反転、画面外削除を確認すること。猫の通過でSleeping Bodyが起床しないこと。
- localStorage破損値でクラッシュせず、安全な初期値へ戻ること。
- Guestデータのみ／D1データのみのログインがそれぞれclaim／loadされ、双方が存在する場合は自動変更なしで二択Modalが表示されること。Modalを閉じても双方が保持され、アカウント採用と端末Guest採用の各選択を再実行できること。
- User Aの認証済みcacheがlogout後のGuestまたはUser Bへ表示・保存されず、User A再ログインではAのD1データを取得できること。revision競合時に自動上書きせず選択へ戻ること。
- Settingsから日本語／英語を切り替えるとヘッダー・Shop・設定モーダル・Terms / Privacyリンクと法務本文が即時更新され、再読み込み後も `pomotm_lang` から復元されること。
- Settingsの音量は初期ONで、OFF時は着地音とループ音だけが停止し、再読込後も `pomotm_sound_enabled` から復元されること。破損値・Storage利用不能時はONとなり、OFF中の接地音をON復帰時に遡って鳴らさないこと。
- Settings最下部のTerms/Privacyリンクが日英で切り替わり、各長文モーダルがスクロールでき、閉じた後もSettingsが表示されていること。
- 未ログインで認証UIが自動表示されず、タイマーとゲームを制限なく利用できること。SettingsからAuth Modalを開閉できること。Firebase Googleログイン後に名前・メール・画像が表示されること。メール登録では8〜30文字・英大文字・英小文字・数字を満たすパスワードだけがFirebaseへ送信されること。目アイコンで表示を切り替えられること。確認メール送信後も未確認ユーザーはログイン済み表示から除外され、確認リンク完了後は追加ログインなしでSettingsへ反映されること。再送が60秒間連打防止されること。重複メール・不正入力・誤パスワード・ポップアップキャンセルが安全に処理されること。ログアウト後に `onAuthStateChanged()` 経由でゲスト表示へ戻ること。
- App Check本番key設定後にGoogle・メール認証がVerifiedとしてmetricsへ記録されること。production buildでdebug providerが無効であることを確認し、Authentication enforcementはIdentity Platform、料金・quota、正規通信を確認してからConsoleで有効化すること。
- ユーザー操作後の初回接地で通常／GiantのSEが1回だけ鳴り、大量同時接地で連打されないこと。UFO／Space Alien表示中だけループ音が鳴り、退場・タブ非表示・アンマウントで停止すること。
