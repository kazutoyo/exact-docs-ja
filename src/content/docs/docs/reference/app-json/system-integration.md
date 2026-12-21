---
title: "システム統合"
description: "ショートカット、URL スキーム、ファイルタイプ、共有ターゲット、ウィジェット、ライブアクティビティ、アプリ内課金を宣言します。"
---
システムのメニュー、共有シート、リンク、ウィジェット、アプリ内課金など、アプリ自身のウィンドウの外側でアプリがどのように表示・連携されるかを設定します。

| キー | 値 | 機能 |
|---|---|---|
| `shortcuts` | `{ name, url, short_name, description, icons }` のリスト | アプリアイコンのメニュー項目です。それぞれがナビゲーションルートで対応する `url` を開きます。ルートコンポーネントの最上位ノードに `navigate=` を設定してください。 |
| `protocol_handlers` | `{ protocol, url }` のリスト | アプリが開く URL スキームです。ネイティブホストは、`/open?u=%s` のような絶対アプリパスである `url` の `%s` の位置に着信 URL 全体を渡します。`distribution_only: true` は、アーカイブまたは `--distribution` ビルドの場合のみ Apple バンドルにハンドラーを登録します（ローカルのモジュールルートでの登録はスキップします）。 |
| `file_handlers` | `{ action, accept, name }` のリスト | アプリが開けるファイルタイプと、それぞれに対して実行するアクションです。 |
| `share_target` | `{ action, params, method, enctype }` | `action` に受信側のルートを設定します。Web では[Web アプリマニフェスト](/exact-docs-ja/docs/reference/app-json/identity-and-install/)を公開し、`params.title`、`params.text`、`params.url` のうち少なくとも 1 つに一意のクエリパラメーター名を指定します。ブラウザはこれらのフィールドを GET で送信します。静的サイトではファイルを受信できません。iOS ではこのキーを省略してください（Exact は iOS の共有拡張機能をビルドしません）。 |
| `launch_handler` | `{ client_mode }` | 起動時または開かれたドキュメントの遷移先を指定します。`navigate-existing`（デフォルト）は最前面のウィンドウに渡し、`navigate-new` はドキュメントごとに新しいウィンドウを開き、`focus-existing` は最前面のウィンドウを手前に表示します。 |
| `open_url` | `{ schemes }` | `http`、`https`、`mailto`、`tel` 以外に `openURL` がシステムへ渡せる URL スキーム（エディターの `vscode` など）です。未宣言のスキームは拒否されたままになります。 |
| `intents` | `{ entities, tools }` | Apple App Intents、Android AppFunctions、および WebMCP 向けの Contract ツールを記述します。ビルド済み（prebuilt）の iOS ホストは Siri やショートカット経由でこれらのツールを実行できません。 |
| `widgets` | ウィジェットエントリのリスト | ホーム画面およびロック画面ウィジェットです。それぞれに `kind`、描画する `component`、`props`、`refresh`、`families`、`preview` を指定します。 |
| `live_activities` | Live Activity エントリのリスト | Live Activities です。それぞれに `kind`、描画する `component`、`state`、`preview` を指定し、プッシュ更新用に `push` を指定します。 |
| `watch` | `{ source, component }` | アプリの Apple Watch 画面です。`app.contract` の隣に配置した Contract ファイルとそのルートコンポーネントを指定し、独自のライブプランにコンパイルされます。 |
| `purchases` | `{ catalog }` | アプリ内課金です。`catalog` は `app.json` からの相対パスで指定する商品の JSON ファイルで、各 ID は App Store Connect および Google Play Console で設定した商品に対応します。 |

| `audio_session` | `ambient`、`playback`、または `playback-mix` | アプリのサウンドが共有するオーディオセッションです。`ambient`（デフォルト）は他のアプリとミックスされサイレントスイッチに従います。`playback` はスイッチを無視して他のオーディオを中断します。`playback-mix` はスイッチを無視して他のオーディオとミックスされます。 |
| `background_tasks` | `{ id, kind, handler, constraints }` のリスト | バックグラウンド同期タスクです。`kind` は `refresh` または `processing` です。`handler` には引数を取らないアプリソース名を指定します。`constraints` はネットワーク要件（`any`、`connected`、`unmetered`）と電源フラグ（`ios.requiresExternalPower`、`android.charging`）を設定します。iOS はこのリストから `UIBackgroundModes` と `BGTaskSchedulerPermittedIdentifiers` を導出し、最初のシーンが接続される前にタスクを登録します。[`@exact/background`](/exact-docs-ja/docs/packages/#exactbackground) を参照してください。 |

iOS では、バックグラウンドタスクにスタンドアロンアプリが必要です。ハンドラーはバンドルされたバイトコードのみを実行するため、`delivery.json` を持つアプリではビルド時にタスクが拒否されます。各ハンドラーは Contract 内で戻り値の型を `unit`、`bool`、または `string` として宣言し、`app.ts` からエクスポートしてください。タスクを完了するには、それぞれ `null`、`true`、または `"done"` を返します。`false` またはそれ以外の文字列を返すと再試行が要求されます。

iOS のバックグラウンドハンドラーは、`local/*` パッケージの `async` 操作を await できます。バックグラウンド呼び出しにはユーザーアクティベーションが伴わないため、Exact は `present` 操作を拒否します。タスクの有効期限が切れると、Exact は保留中の呼び出しをキャンセルします。

## iOS 上のツールメタデータ

`intents.tools` の各キーは Contract の `tool` を指定します。そのエントリには空でない `title` が必須です。オプションの `doors` リストでは `apple`、`android`、または `web` 向けの記述子を選択します。`destroys` ツールは `apple` のみを選択できます。

- `parameters` 配下ではアクションのパラメーター名を使用します。各パラメーターには `title` と `description` を指定できます。文字列には `intents.entities` で宣言された `entity` を指定でき、数値には `"type": "integer"` を指定できます。
- Apple 固有の設定は `apple.phrases`（それぞれ `${applicationName}` を含む文字列のリスト）と `apple.authentication`（`required`、`local`、または `always`）のみです。

Apple の記述子は、ツールの入力、結果スキーマ、および確認要件を記録します。ショートカットの登録は行いません。入力の説明には `description` を使用し、失敗の報告には Contract の `fails when` 句を使用してください。不足している値に対するカスタム Siri プロンプトを設定したり、失敗時にアプリを開く選択肢を提供したりするマニフェストキーはありません。

パラメーターの `prompt`、`apple.openOnFailure`、`apple.systemImage`、または `apple.tool` を指定すると、`exact check` はそのフィールドのパスで `Remove unknown key` を伴う `[app-manifest]` エラーを報告し、`exact build ios --plan` は `build.stamp-refused` で停止します。該当するキーを削除してください。

有効なツールとそのメタデータがある場合、`exact build ios --plan --json` は `stampable: false` を返して終了コード 0 で終了します。`native_reasons` リストには 2 つのブロッカーが示されます。

- `/intents` にはネイティブバイナリが必要です（`manifest_native_binary`）。
- ビルド済み（prebuilt）ホストは Contract の `table.tools` エントリを実行できません（`core_engine_unsupported`）。

ビルド済み（prebuilt）ホストを使用する場合は、`intents` と `tool` 宣言の両方を省略してください。コントロールから基盤となるアクションを呼び出し、不足している入力や失敗はアプリ内で処理してください。
