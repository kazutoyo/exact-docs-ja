---
title: "サインインとシークレット"
description: "iOS では OAuth、Web では Cookie セッションでサインインし、リクエストにトークンを添えて送信します。"
---
アプリはユーザーを独自のサービスにサインインさせ、そのユーザーのアクセストークンをリクエストに含めて送信できます。Contract は誰がサインインしているかを読み取り、サインインおよびサインアウトを開始しますが、トークンを保持することはありません。ホストがトークンを保管し、リクエストの送信時に付与します。

サインインフローはホストによって異なります。

- **iOS** は、アカウントごとにレコードを保持するアプリにおいて OAuth 2.0 と PKCE でサインインします（[アカウントごとにレコードを保持する](/exact-docs-ja/docs/learn/sign-in/#keep-records-per-account)を参照）。ホストはトークンを Keychain に保存します。
- **Web** は、ページ自身のオリジン上のサーバーが維持する Cookie セッションを通じてサインインします。ページがトークンを直接参照することはありません（[Web でサインインする](/exact-docs-ja/docs/learn/sign-in/#sign-in-on-the-web)を参照）。
- **Linux** は、アカウント分割されたコレクションのテスト用にローカルプロバイダーをサポートします。issuer として `http://127.0.0.1:<port>`、エンドポイントとしてその issuer 上の `/oauth/authorize` と `/oauth/token`、コールバックとして `<app.id>:/oauth` を使用します。許可される API リクエストは、`Authorization: Bearer {secret:<auth.secret>}` を伴う `GET <issuer>/api/me` のみです。
- **macOS** は[単一ウィンドウのアカウントアプリ](/exact-docs-ja/docs/learn/sign-in/#try-sign-in-on-macos)をビルドできます。AppKit フローは**配布用としては未検証**です。
- **Android** はアカウントを読み取るアプリを拒否します。

## サインインを設定する

`app.json` の `auth` ブロックでプロバイダーを記述します。以下は iOS アプリ向けの例です。

```json app.json
{
  "name": "Books",
  "app": { "id": "com.example.books", "name": "Books" },
  "auth": {
    "kind": "oauth2-pkce",
    "issuer": "https://id.example.com",
    "authorizationEndpoint": "https://id.example.com/oauth/authorize",
    "tokenEndpoint": "https://id.example.com/oauth/token",
    "clientId": "books-ios",
    "scopes": ["openid", "profile"],
    "callback": "com.example.books:/oauth",
    "secret": "auth.access_token"
  }
}
```

`auth` ブロックでは上記のすべてのキーが必須であり、未知のキーは拒否されます。

| キー | 値 |
| --- | --- |
| `kind` | `"oauth2-pkce"`（現在指定可能な唯一の種類です）。 |
| `issuer` | プロバイダーの HTTPS issuer URL（または `localhost` や `127.0.0.1` のループバック HTTP URL）。ユーザー名、パスワード、フラグメントを含めることはできません。トークンエンドポイントは同じ issuer を返す必要があります（[トークンエンドポイントの戻り値](/exact-docs-ja/docs/learn/sign-in/#what-the-token-endpoint-returns)を参照）。 |
| `authorizationEndpoint`, `tokenEndpoint` | ユーザー名、パスワード、フラグメントを含まず、クエリに予約済みの OAuth パラメーター（認可 URL の `response_type`, `client_id`, `redirect_uri`, `scope`, `state`, `code_challenge`, `code_challenge_method`、トークン URL の `grant_type`, `code`, `client_id`, `redirect_uri`, `code_verifier`, `refresh_token`）を含まない HTTPS URL。`localhost` と `127.0.0.1` では HTTP が許可されます（マニフェストチェックでは `[::1]` も許可されますが、ネイティブ OAuth では拒否されます）。 |
| `clientId` | プロバイダーにおけるアプリのクライアント ID。 |
| `scopes` | 空白文字や制御文字を含まない空でない文字列の、空でないリスト。 |
| `callback` | プロバイダーに登録されたリダイレクト URI。`com.example.books:/oauth` や `com.example.books://oauth` のようなリバース DNS 形式のプライベートスキームです。クエリに `code`、`state`、`iss`、`error`、`error_description`、`error_uri` を指定することはできません。 |
| `secret` | リクエストがアクセストークンに使用する名前（例: `auth.access_token`）。先頭が `.` 以外の、1〜64 文字の小文字アルファベット、数字、`.`、`_`、または `-` で構成します。 |

オプションの `web` エントリを指定すると、Web 上でのサインインが追加されます（[Web でサインインする](/exact-docs-ja/docs/learn/sign-in/#sign-in-on-the-web)を参照）。`auth` ブロックなしでアカウントを使用すると、`app-auth-required` で拒否されます。

## アカウントを読み取る

`exactAccount()` は、ホストがサインイン中のアカウントを返すソースです。すべて文字列型の `state`、`subject`、`error` のうち任意のフィールドを持つレコード型を宣言し、リソースで読み取ります。

```contract
type Account = {
  state: string,
  subject: string,
  error: string,
}

component Books:
  resource account = exactAccount() as shape Account
  derive signedIn = account.state == "signed-in"
```

- `state` は iOS、macOS、Linux では `"signed-out"`、`"signed-in"`、`"locked"`、または `"unavailable"` になります。Web では、ページのサーバーがこれを返します（[Web でサインインする](/exact-docs-ja/docs/learn/sign-in/#sign-in-on-the-web)を参照）。
- `subject` はプロバイダーにおけるアカウントの識別子で、誰もサインインしていない場合は `""` になります。
- `error` はホストがアカウントストアを読み取れない場合のエラーコードを示します。
- これら以外のフィールドは `type-account-shape` で拒否されるため、トークンが Contract の値に到達することはありません。このリソースは引数および `keep` を取りません（`type-account-keep`）。

## サインインとサインアウト

`exactSignIn()` と `exactSignOut()` は、アクションがミューテーションへ送信するソースです。応答には `ok`、`code`、`message`、`retryable` のうち任意のフィールドが含まれます。

```contract
type AuthOutcome = {
  ok: bool,
  code: string,
  message: string,
  retryable: bool,
}

component Books:
  mutation signInAttempt as shape AuthOutcome
  mutation signOutAttempt as shape AuthOutcome
  action signIn:
    send signInAttempt = exactSignIn()
  action signOut:
    send signOutAttempt = exactSignOut()
```

iOS と macOS では、`exactSignIn()` はシステムシート（`ASWebAuthenticationSession`）でプロバイダーのサインインページを開き、PKCE を用いて認可コードをトークンと交換します。`exactSignOut()` は保存されているトークンを消去します。

どちらも成功・失敗にかかわらず応答を返します。サインインが成功した場合は `ok` が true、コードが `signed_in` となり、サインアウトが成功した場合は `signed_out` となります。失敗した場合は `ok` が false になり、ユーザーがキャンセルした場合の `access_denied` や、トークンエンドポイントの応答が Exact の期待と異なる場合の `invalid_token_response` などのコード、表示用の `message`、および `retryable` が返されます。ミューテーションは最初の応答があるまで option 型を保持するため、`match` で読み取ります。

```contract
derive signInWhy = match signInAttempt { case some(r) => r.ok ? "" : r.message, case none => "" }
```

## リクエストとともにトークンを送信する

ソースは、ヘッダー内の `{secret:<name>}` プレースホルダーを使用してリクエストにアクセストークンを追加します。

```contract
type Profile = {
  name: string,
}

source me() -> Profile:
  url "https://api.example.com/me"
  header "Authorization" "Bearer {secret:auth.access_token}"
```

- アクセストークンには `app.json` の `auth.secret` で指定した名前を使用します。個別のグラント（grant）は不要です。
- プレースホルダーはヘッダー内でのみ機能し、URL 内では機能しません。
- iOS と macOS では、リクエストの送信時にホストが Keychain からプレースホルダーを埋めます。誰もサインインしていない場合などトークンが保存されていないときは、何も送信される前にリクエストが拒否されます。Keychain 項目はデバイス上に留まり、デバイスの初回ロック解除後にのみ読み取れます。
- リクエストが 401 を受け取った場合、またはトークンの有効期限が切れている場合、ホストはトークンを 1 回リフレッシュしてリクエストを再送信します。リフレッシュトークンが拒否された場合（`invalid_grant`）はサインアウトされます。
- Web では `{secret:…}` ヘッダーは `web.static-required` で拒否されます。代わりにページ自身のサーバーへリクエストを送り、サーバー側でトークンを付与させてください（[Web でサインインする](/exact-docs-ja/docs/learn/sign-in/#sign-in-on-the-web)を参照）。

### ヘッダーで別のシークレットを使用する

iOS では、リクエストで `header "X-Device-Key" "{secret:device.key}"` のような 2 つ目のヘッダーを使用できます。アプリのデータモジュールで `secret.keep device.key` を宣言してください。`app.json` にのみグラント（grant）を記述すると、コンパイラは `app-auth-source-secret` を報告します。このグラント（grant）によりホストがシークレットを読み取れるようになります。リクエストの送信時点で、値はすでに Keychain に存在している必要があります。

`app.ts` では、1 行に 1 つのグラント（grant）を記述した単一の文字列リテラルとしてグラント（grant）をエクスポートします。

```ts app.ts
export const grants = "secret.keep device.key";
```

アプリに `app.ts` がなく、Rust データクレート（`data/Cargo.toml`）を使用している場合は、`data/src/lib.rs` の `grants()` からリテラルを返します。

```rust data/src/lib.rs
pub fn grants() -> &'static str {
    "secret.keep device.key"
}
```

### トークンエンドポイントの戻り値

トークンエンドポイントは、以下のフィールドを含む最大 32 KiB の JSON で応答します。

| フィールド | 値 |
| --- | --- |
| `access_token` | ベアラートークン。 |
| `token_type` | `"Bearer"`。 |
| `subject` | `exactAccount()` が報告するアカウントの識別子。 |
| `issuer` | `app.json` の `auth.issuer` と同じ issuer。 |
| `refresh_token` | 任意。これがない場合、トークンの有効期限が切れると再サインインが必要になります。 |
| `expires_in` | 任意。トークンの有効期間（0 以上の整数秒）。 |

`subject` と `issuer` は標準の OAuth トークンレスポンスには含まれないため、`tokenEndpoint` にはこれらを付与するサーバーを指定してください。これらを含まない応答は `invalid_token_response` で失敗します。

## アカウントごとにレコードを保持する

iOS と macOS では、サインインは `partition account keep-sealed` によってアカウントごとに別々のレコードを保持するコレクションを持つアプリでのみ動作します。コレクションについては[デバイス上にデータを保持する](/exact-docs-ja/docs/learn/data/#keep-records-in-a-collection)で説明しています。このアプリはサインインし、上記の API からアカウント名を表示し、各アカウントの書籍を分離して保持します。

```contract
type Book = {
  id: string,
  title: string,
}

collection books: Book key id origin:
  order (title)
  partition account keep-sealed

component Books:
  state draft = ""
  resource account = exactAccount() as shape Account
  resource profile = me() when account.state == "signed-in" as shape Profile else empty(name="")
  mutation signInAttempt as shape AuthOutcome
  mutation signOutAttempt as shape AuthOutcome
  derive signedIn = account.state == "signed-in"
  derive signInWhy = match signInAttempt { case some(r) => r.ok ? "" : r.message, case none => "" }
  action signIn:
    send signInAttempt = exactSignIn()
  action signOut:
    send signOutAttempt = exactSignOut()
  action typeTitle(v: string):
    draft = v
  action add:
    if signedIn && draft.trim() != "":
      write books.add(Book(title=draft))
      draft = ""
  view:
    column gap=8:
      if !signedIn:
        button "Sign in" press=signIn disabled=pending(signInAttempt)
        if signInWhy != "":
          text `Sign-in failed: ${signInWhy}` role="status"
      if signedIn:
        text `Signed in as ${profile.name}`
        button "Sign out" press=signOut
        input value=draft input=typeTitle aria-label="Title"
        button "Add book" press=add
        list virtualized=true height=384 estimated-item-height=48:
          for b in books:
            row height=48:
              text b.title
```

上記のセクションの `Account`、`AuthOutcome`、`Profile` 型および `me()` ソースと、[サインインを設定する](/exact-docs-ja/docs/learn/sign-in/#configure-sign-in)の `app.json` を組み合わせることで、`exact check ios app.contract` はこのアプリを受け入れます。

- コレクションはアカウントがサインインしている間のみ開きます。サインアウト中は閉じられており、書き込みは拒否されます。
- サインアウトするか別のアカウントとしてサインインすると、コレクションは閉じられます。レコードはアカウントごとのフォルダーにデバイス上に残り、そのアカウントが再びサインインしたときに開かれます。
- `auth` ブロックがない状態で `partition account keep-sealed` を指定すると、コレクションの宣言箇所で拒否されます。

アカウントパーティションを持つ iOS アプリでは、テキストフィールドをシンプルに保ってください。`value` と 1 つの `input` ハンドラーのみを使用します。`submit`、`keycapture`、`keydown`、`hover` は省略し、1 つのフィールドで `input` と `change` を併用しないでください。

このホストでは、ジェスチャー、ドラッグハンドル、並べ替えリスト、画像、ベクター描画（`svg`）、アラート、ダイアログ、戻るガード（back guard）、`copyText`、`orientationlock`、Wake Lock、リスト配置（list placement）、共有コマンド、および `-exact-control-size` も除外されます。[`app.ts` でグラント（grant）を宣言する](/exact-docs-ja/docs/learn/sign-in/#use-another-secret-in-a-header)ことはできますが、iOS アカウントホストは TypeScript 関数の実行や `app.ibc` のバンドルを行えません。サポートされていない機能を見つけるには `exact check ios app.contract` を実行してください。

## macOS でサインインを試す

`apps/notes/release` から始めてください。その `host.macos` ブロックでは最小システムバージョンとウィンドウサイズを設定します。アプリは iOS と同じアカウントパーティション、コールバック、プロバイダーを使用します。トークンエンドポイントがサインイン時とリフレッシュ時の両方で `subject` と `issuer` を返すことを確認してください。

アプリディレクトリで `exact check macos` を実行します。1 つのウィンドウ、1 つの `input` ハンドラーを持つ通常のフィールド、および仮想化リストを使用してください。チェッカーは、2 つ目のウィンドウや、画像、ジェスチャー、ダイアログ、バンドルされたバイトコードなどアカウントアーカイブが提供できない機能を拒否します。`app.ts`、ネイティブストア、および `delivery.json` は除外してください。

アプリは 1 つのインスタンスのみ実行してください。`open -n` で起動された 2 つ目のプロセスは、ログインとアカウントディレクトリを共有します。各アカウントには単一のライターのみが許可されます。最初のインスタンスがコレクションを開いている場合、2 つ目はそれを開けません。アプリを再度開く前に、最初のインスタンスを終了してください。

`exact dev macos --once` でアプリをビルドします。アドホックビルドを起動すると、シートが開く前に **Sign-in unavailable** と表示されます。ビルダーは必要なプロファイルを埋め込めないため、アカウント機能を持つアプリに対して `--sign-identity` を拒否します。署名 ID を指定してテストするには、`exact build macos --release --unsigned` を実行してください。対応するプロビジョニングプロファイルを `Contents/embedded.provisionprofile` に埋め込み、認可された `com.apple.application-identifier` でアプリに署名します。`keychain-access-groups` は指定しないか、その識別子のみを指定してください。[Apple のキーチェーンアクセスグループ](https://developer.apple.com/documentation/security/sharing-access-to-keychain-items-among-a-collection-of-apps) および [macOS キーチェーン](https://developer.apple.com/documentation/technotes/tn3137-on-mac-keychains) を参照してください。

システムシートとキーチェーンの代替実装を用いて、ループバックプロバイダーに対して Notes のテストを実施しました。サインインは**配布向けとしては未検証**のままです。出荷前に、Hardened Runtime を有効にして公証（notarize）した Developer ID ビルドを別の Mac でテストしてください。

- サインアウト状態のクリーンな起動時に、アカウントディレクトリとキーチェーンへの書き込みを確認してください。共有ストアは現在、ロックされたキーチェーンとストレージエラーを区別するために 1 バイトの `lease.mark` を書き込みます。これには資格情報は含まれません。アイテムゼロ状態での起動チェックはまだ未完了です。署名が `anchor apple generic` を満たし、埋め込まれたプロファイルがアプリ識別子を認可していることを検証してください。初回ロック解除後のこのデバイスのデータ保護キーチェーン、アプリのプライベートグループ、アクセス権がない場合の拒否動作、およびログインキーチェーン項目やプロンプトが出ないことを確認してください。同じ ID でのアップデートではアクセス権が維持され、異なる署名のコピーでは失敗する必要があります。
- リクエスト元ウィンドウでシステムシートを試し、閉じてキャンセルしてから、サインインしてプロファイルを取得してください。ループバックと実際の HTTPS プロバイダーの両方をテストしてください。保存済みのメモがある状態で、オンラインおよびオフラインで再起動してください。オフラインでは、プロバイダーに接続せずにメモを表示します。401 を強制的に発生させ、1 回のリフレッシュ、ローテーションされたトークンペア、および 1 回のリトライが行われることを確認してください。
- サインアウトして再起動してください。サインアウトマーカーがトークンスロットを置き換えること、下書きが消えること、および別のアカウントから最初のアカウントの行が見えないことを確認してください。再度サインインしてそれらの行を復元してください。`open -n` で 2 つ目のプロセスを確認し、失敗したリクエストの後も含めて、ファイルとログにトークンが残っていないかスキャンしてください。
- macOS および iOS 上の Hello と通常の Notes で、サイズ、起動時間、およびサインインコードが含まれていないことを再確認してください。サインアウト時に保留中のリクエストを厳密に 1 回だけ拒否し、古いトークンのさらなる使用をブロックして両方のウィンドウをクリアするようになるまでは、2 つ目のウィンドウを無効のままにしてください。

## Web でのサインイン

Web では、ページのオリジン上のサーバーがユーザーをサインインさせてトークンを保持し、ブラウザーは `HttpOnly` のセッション Cookie のみを保持します。上記のキーと並べて、`auth` ブロックに `web` エントリーを追加してください。

```json
"web": {
  "kind": "cookie-session",
  "session": "/auth/session",
  "signIn": "/auth/sign-in",
  "signOut": "/auth/sign-out"
}
```

各パスは単一の `/` で始まり、ページのオリジン内にとどまります。フラグメントとパーセントエスケープは省略してください。

- ページは `session` へ `GET` を送信します。サーバーは文字列フィールド `state`、`subject`、`error` を持つ JSON を返します。`"signed-in"` のみがサインイン済みとして扱われます。
- `exactSignIn()` と `exactSignOut()` は、`X-Exact-Account` ヘッダー（`"exactSignIn"` または `"exactSignOut"`）を付けて `signIn` と `signOut` に POST します。サーバーは `AuthOutcome` 形式の JSON を返します。サインインが `ok` に true、および `location` 文字列を返した場合、ページはその URL がページのオリジンまたは発行元（issuer）のオリジンに属している場合にのみその URL を開きます。

ページは独自のリクエストをセッション Cookie 付きで送信するため、API を同じオリジンの背後に配置してください。サーバーがセッションを確認し、API を呼び出す際に Bearer トークンを付与します。[Web サインイン後の API 呼び出し](/exact-docs-ja/docs/learn/data-on-the-web/#calling-an-api-after-web-sign-in) でそのようなソースを示しています。

Cookie セッションを有効にするには、Contract で `exactAccount()` などのアカウント操作を宣言してください。`auth.web` を設定しただけでは、API リクエストは匿名のままになります。

1 つのライブドキュメント内のすべてのアクセスは 1 つのアカウントを共有します。直接アクセス時は、確認が完了するまで API 読み取りの開始を待機します。パブリッシャーは、スナップショット、split regions、埋め込み、フラグメント、`keep`、`event_streams`、および予約済みの `Exact-Login` ヘッダーを宣言するソースを拒否します。ルート付きのアカウントページは `persist` も拒否します。

ルートの有無にかかわらず、同じ [Cookie セッションプロトコル](/exact-docs-ja/docs/reference/app-json/data-build-and-run/#web-cookie-sessions) が適用されます。公開前に既存のバックエンドを更新してください。

1. 同じサブジェクトであっても、ログインのたびに新しい世代（generation）を発行します。少なくとも 128 ビットの乱数をパディングなしの base64url としてエンコードしてください。トークンのリフレッシュ時はこの値を維持し、サインアウト時は `none` を使用します。
2. セッション GET では、`Cache-Control: no-store` とともに `Exact-Login` でその世代を返します。いずれかのヘッダーが欠けていると、ページは `error` を報告してコンソールにそのヘッダー名を出力し、API リクエストを送信しません。
3. 同一オリジンの API リクエストまたはいずれかのアカウント POST を処理する前に、`Exact-Login` を Cookie のログイン情報と比較します。不一致、欠落、または不正な形式のヘッダーの場合は何もせず、`Exact-Login: changed` と `Cache-Control: no-store` を付けた空の `409` を返します。
4. 通常のアプリケーション競合を含め、受け入れたすべてのレスポンスで、受信 Cookie の世代を確認応答として返します。この値は決してログに出力しないでください。

ページは応答を表示する前にこのヘッダーを確認します。このタブまたは別のタブでの変更により、プライベートな応答と下書きがクリアされ、進行中の処理がキャンセルされます。キューに入った書き込みは `login-changed` で失敗します。Web Locks と BroadcastChannel がタブ間を調整します。同じログインの下で開かれたタブは、他のタブの下書きと応答をそのまま残します。プロバイダーのコールバックが Cookie を直接置き換えた場合、次のリクエストまたはピアからの通知が届くまで、タブに前のアカウントのローカルファイルが表示されたままになることがあります。

## 標準のサインインパッケージ

組み込みのサインインには[標準パッケージ](/exact-docs-ja/docs/packages/)は不要です。

- Web では、`@exact/auth-session` がポップアップでサインインページを開きます。ネイティブホストはこのパッケージを拒否します。
- Web では、[`@exact/sign-in`](/exact-docs-ja/docs/packages/#exactsign-in) が設定された各クライアント ID を対応するプロバイダーに渡します。`signInWithApple` または `signInWithGoogle` を呼び出す前に、プロバイダーのブラウザー SDK を読み込んでください。ネイティブホストはこのパッケージを拒否します。
- すべてのホストが `@exact/oauth`（`manifest-grant-scope-owed`）と `@exact/local-auth`（生体認証またはパスコード確認）を拒否します。
