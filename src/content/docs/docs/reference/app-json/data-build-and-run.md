---
title: "データ、ビルド、実行"
description: "ビルド設定、文字列テーブル、TypeScript と Rust の配置、アプリコマンド、サインインを設定します。"
---
アプリの TypeScript と Rust がどのように実行されるか、ビルドが何を参照するか、およびアプリがどのコマンドを追加するかを説明します。

| キー | 値 | 役割 |
|---|---|---|
| `env` | 名前のリスト、または `{ name, launch }` エントリ | `import.meta.env.NAME` として読み取る公開設定、または `url "{env:NAME}"` を持つ Contract の `api` グループのベース全体です。プロセス環境が `.env.local` より優先され、次に `app.json` の隣の `.env` が参照されます。API ベースにはビルド時の値が必要であり、`launch: true` は使用できません。信頼できる Web ソースビルドでは、これら両方の読み取り方法にわたって未宣言の名前や未使用の名前がチェックされます。値はアプリに同梱されるため、シークレットは含めないでください。 |
| `strings` | `{ base }` | `app.contract` の隣にある `strings/<locale>.json` の文字列テーブルで、`t("key")` によって読み取られます。`base`（デフォルトは `en`）は、すべての `t` のチェック対象であり、他のロケールのフォールバック先となるロケールです。 |
| `typescript` | `{ placement, sources, platforms }` | `app.ts` が実行される場所です。`placement` はグローバルまたはプラットフォームごとに `main`（デフォルト）または `worker` を指定します。`sources` は `{ "core": "../../src/core" }` のように、アプリの TypeScript がインポートするアプリ外部のディレクトリを指定します。 |
| `rust` | `true`、`false`、モード、またはオブジェクト | Web では `module.package` で Rust ロジッククレートを指定します。アプリの Rust コードを編集した後は、再ビルドして再起動してください。スキーマは引き続き置換モードを受け付けますが、Exact 3 は実行中のアプリの Rust クレートを置き換えません。 |
| `server` | `{ database }` | テストおよび検証用のサーバー設定です。`database: false` はデータベースを保持しないサーバーを宣言します。 |
| `commands` | オブジェクト | Exact 2 が作成した `exact.mjs` アプリスクリプト用の、アプリ独自の動詞です。各項目は引数リストとしてのコマンドです。Exact 3 には `exact.mjs` が同梱されていないため、何も実行されません。 |
| `before_build` | 引数リスト | `["bun", "scripts/fetch.mjs"]` のように、リポジトリに保持されていないファイルを準備するために Exact 2 の `exact.mjs` が各ビルド前に実行していたコマンドです。Exact 3 には `exact.mjs` が同梱されていないため、何も実行されません。 |
| `preload` | オブジェクト | サポートするホスト上でプロセス起動時に送信される名前付きリクエストです。`url`、`method`、`headers`、`body`、`timeoutMs`、および `when`（`start` または `foreground`）を持ちます。文字列には、`secret.keep` グラント（grant）用の `{secret:NAME}` や、宣言された設定用の `{env:NAME}` を使用できます。 |
| `event_streams` | オブジェクト | 宣言されたイベントストリームです。それぞれが `on_event` ハンドラーと、省略可能な `on_open`、`on_end`、`idle_ms` を持ちます。公開ターゲットがこれらをサポートしている必要があります。 |
| `auth` | オブジェクト | システムブラウザでのサインインです。`{ "scope": ... }` でスコープを指定します。`kind: "oauth2-pkce"` では `issuer`、`authorizationEndpoint`、`tokenEndpoint`、`clientId`、`scopes`、`callback`、および保持される `secret` を設定し、[同一オリジンの Cookie セッション](/exact-docs-ja/docs/reference/app-json/data-build-and-run/#web-cookie-sessions)用に `web` を指定します。 |
| `forma` | パス | アプリのデザインを表す、`app.json` からの相対パスの `.forma` ファイルです。存在する場合のデフォルトは `app.contract` の隣の `app.forma` です。 |

| `frame_health` | `{ mode }` | フレームタイミングの設定です。`core` は起動時からカウンタを要求し、`off` は無効にします。 |
| `regions` | オブジェクト | リンクされたリージョンリクエストと、そのトランスポートおよびアーティファクトの制限です。 |
| `brand` | `{ logo, wordmark }` | アプリのロゴとワードマーク（`image`、`text`、`font`、`weight`）です。 |
| `verify` | `{ accept }` | ブランドパレットのコントラストなど、アプリのデザイン上の仕様である `verify` チェックの検出結果を承認するように指定します。 |
| `dev` | `{ rebuild }` | `rust` および `typescript` の再ビルド設定で、それぞれ `"save"`（デフォルト）または `"manual"` を指定します。 |

## Web Cookie セッション

`auth.web.kind` を `"cookie-session"` に設定し、有効な `auth.issuer` を指定して、`session`、`signIn`、`signOut` をページオリジン上のパスに設定してください。Contract 内では `exactAccount()` などのアカウント操作を使用します。マニフェストだけでは API リクエストは匿名のままになります。バックエンドはトークンを保持し、`HttpOnly`、`Secure`、`SameSite=Lax` 属性付きの Cookie を設定します。

ルート（route）を持たないページのバックエンドを含め、すべてのバックエンドは以下のチェックを実装する必要があります。

1. 同じサブジェクトであっても、サインインのたびに新しいログイン世代（generation）を発行してください。少なくとも 128 ビットの乱数をパディングなしの base64url でエンコードします。トークンのリフレッシュ中もこの世代を維持してください。サインアウト状態にはリテラル `none` を使用します。
2. セッション GET では、`Exact-Login: <generation>` と `Cache-Control: no-store` を返してください。その JSON ボディには 3 つの文字列フィールドを保持します。サインイン時は `state` を `signed-in` にし、空でない `subject` を設定します。それ以外の `state` はサインアウト状態とみなされ、空の `subject` を設定します。`error` には失敗の内容を記述できます。セッションリクエスト自体には世代は含まれません。
3. 宣言された同一オリジンソースまたはいずれかのアカウント POST のハンドラーを実行する前に、リクエストの `Exact-Login` と Cookie から導出した世代を比較してください。ヘッダーが欠落している、形式が不正である、または値が異なる場合は、`Exact-Login: changed` と `Cache-Control: no-store` を付けて空の `409` を返します。ログイン状態もサブジェクトも明かさないでください。アプリケーションの読み取り、書き込み、アップストリーム呼び出し、Cookie の変更は一切行わないでください。
4. 受け入れられたすべてのリクエストでは、アプリケーションの競合が発生した場合や Cookie を変更する POST であっても、受信した Cookie から導出した世代を `Exact-Login` として返してください。不一致の書き込みを適用して誤って成功を返すバックエンドをブラウザは検出できません。[リファレンスミドルウェア](https://github.com/expo/exact/blob/main/web/tests/auth-cookie/login.mjs)を参照してください。

Exact はこのヘッダーを予約し、ページのオリジンにのみ送信します。世代はメモリ内にのみ保持され、アプリコード、ストレージ、URL、タブ間メッセージ、およびログには含まれません。サーバーログからもこのヘッダーを除外してください。世代を含まないセッション応答はすべてのソーストラフィックをブロックします。世代を確認できないソース応答は、保留中の処理をキャンセルし、非公開の応答や下書きを消去して、セッションチェックをトリガーします。キューに入った書き込みは `login-changed` で失敗します。チェックが失敗した場合や、拒否された世代が繰り返された場合、アカウントは `error` 状態（state）になり、何が不足していたかがコンソールに出力されます。別のサブジェクトでドキュメントが開かれると、他のタブは直ちに作業内容を消去します。同じサブジェクトで開かれた場合は、セッションを再度読み取り、世代が変更されていた場合にのみ作業内容を消去します。ページには [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API) が必要であり、利用できない場合は `error` を報告します。

ライブのドキュメント全体を使用してください。パブリッシャーは、スナップショット、分割リージョン、埋め込み、フラグメント、および `keep` を拒否します。また、応答でヘッダーを確認できない `event_streams` や、`Exact-Login` を独自に宣言するソースも拒否します。Contract には EventSource、WebSocket、beacon、またはナビゲーションリクエスト向けのソース形式はありません。ルート設定されたアカウントページでは `persist` も拒否されます。
