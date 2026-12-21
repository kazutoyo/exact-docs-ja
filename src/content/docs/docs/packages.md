---
title: "標準パッケージ"
description: "標準の @exact パッケージをアプリに追加し、Contract からその操作を呼び出します。"
---
Exact には `@exact/<name>` という名前の 13 個の標準パッケージが含まれています。これらの宣言はツールチェーンに同梱されています。`app.json` にパッケージを追加する前に、使用しているホストがどの操作を実行できるかを確認してください。

## パッケージが動作する環境

**iOS、Android、macOS、Linux** では、Contract は `@exact/clipboard` の `writeText(text=value)` をステートメントとして呼び出せます。コレクション、Canvas ドロワー、または `worlds` を持たないスタンドアロンの iOS アプリでは、[`@exact/media`](/exact-docs-ja/docs/packages/#exactmedia) の `startAudioRecording` と `stopAudioRecording` も呼び出せます。iOS および Android でのより広範なサポートも予定されています。その他のデバイス機能については、[組み込み機能](/exact-docs-ja/docs/builtins/)を確認するか、ターゲットごとに[アプリ所有モジュール](/exact-docs-ja/docs/modules/)を提供してください。

`exact check ios` が `modules.send` を報告する場合、エイリアスを付けてインポートしていたとしても、ホストが実行できない各操作の名前が示されます。グラント（grant）を追加しても、不足している実装を補うことはできません。JSON 出力の検出結果では、関連するコマンド、送信、および完了エラーが `consequences` の下にまとめられます。

**Web** では、最後の列にある操作を使用します。「拒否（Refused）」は、そのパッケージからの Contract 呼び出しが Web ターゲットのチェックを一切通過しないことを意味します。プラットフォームが明示的に除外されている場合は `contract-module-target-unsupported` が発生します。ブラウザー要件については、各パッケージの項目を確認してください。

| パッケージ | 宣言された用途 | Web での対応 |
|---|---|---|
| [`@exact/auth-session`](/exact-docs-ja/docs/packages/#exactauth-session) | システムブラウザー経由でのサインイン | `openAuthSession` |
| [`@exact/background`](/exact-docs-ja/docs/packages/#exactbackground) | 定期および単発のバックグラウンド同期 | 拒否 |
| [`@exact/clipboard`](/exact-docs-ja/docs/packages/#exactclipboard) | クリップボードの読み取りと書き込み | `readText`、`writeText`、`writeHtml` |
| [`@exact/device`](/exact-docs-ja/docs/packages/#exactdevice) | デバイスおよびネットワークの詳細 | `getInfo`、`getNetwork` |
| [`@exact/keyboard`](/exact-docs-ja/docs/packages/#exactkeyboard) | ソフトウェアキーボードを非表示にする | `dismiss` |
| [`@exact/local-auth`](/exact-docs-ja/docs/packages/#exactlocal-auth) | 生体認証またはパスコード確認 | 拒否 |
| [`@exact/local-server`](/exact-docs-ja/docs/packages/#exactlocal-server) | ローカルポートでのリッスン | 拒否 |
| [`@exact/media`](/exact-docs-ja/docs/packages/#exactmedia) | 音声の録音と写真の撮影 | `startAudioRecording`、`stopAudioRecording`、`takePhoto` |
| [`@exact/notifications`](/exact-docs-ja/docs/packages/#exactnotifications) | ローカルリマインダー | `scheduleLocal` |
| [`@exact/oauth`](/exact-docs-ja/docs/packages/#exactoauth) | OAuth 2.0 および OpenID Connect | 拒否 |
| [`@exact/photos`](/exact-docs-ja/docs/packages/#exactphotos) | 写真と動画の選択 | `pickMedia` |
| [`@exact/sign-in`](/exact-docs-ja/docs/packages/#exactsign-in) | Apple または Google でのサインイン | プロバイダーの SDK を使用した `signInWithApple` および `signInWithGoogle`、さらに `getAppleCredentialState` |
| [`@exact/webview`](/exact-docs-ja/docs/packages/#exactwebview) | Web ビューのストレージパーティション | 拒否 |

Contract はパッケージの操作と結果シェイプをインポートします。`networkChanges` や `Viewfinder` など、一部のパッケージが宣言しているストリームやビューはインポートできません。`exact check` はそのインポートを `contract-module-stream-unsupported` または `contract-module-view-unsupported` で拒否します。`app.ts` は標準パッケージを呼び出せません。Web ビルドはそのインポートを `web.static-required` で拒否します。

## パッケージを追加する

`app.json` の `packages` にパッケージ名を記載します。呼び出す操作に必要なグラント（grant）を `grants` に追加します。

```json
{
  "app": { "id": "com.example.notes", "name": "Notes" },
  "packages": ["@exact/clipboard"],
  "grants": ["clipboard.read", "clipboard.write"]
}
```

パッケージの設定は、パッケージ名をキーとして `config` の下に配置します。たとえば、Google でサインインする Web アプリにはクライアント ID が必要です。

```json
{
  "app": { "id": "com.example.notes", "name": "Notes" },
  "packages": ["@exact/sign-in"],
  "grants": ["signin.google"],
  "config": {
    "@exact/sign-in": { "google.serverClientId": "1234-abcd.apps.googleusercontent.com" }
  }
}
```

`packages` には、Contract がインポートする標準パッケージと[アプリ所有モジュール](/exact-docs-ja/docs/modules/)を一覧表示します。別の `modules` キーでは、カスタムビュータグやアプリソース用のブラウザーコードなど、アプリが独自の `modules/` フォルダーで提供するコードを指定します。[Web データガイド](/exact-docs-ja/docs/learn/data-on-the-web/)を参照してください。

`exact check web` や `exact check ios` のようにターゲットを指定して `exact check` を実行すると、`app.json` とアプリが呼び出す操作が照合されます。ターゲットを指定しない場合、`exact check` はグラント（grant）、設定、またはパーミッションをチェックしません。

| 診断（diagnostic） | 原因 |
|---|---|
| `manifest-package-unlisted` | `packages` に記載されていないパッケージを Contract がインポートしています。 |
| `manifest-package-unused` | Contract ファイルでインポートされていないパッケージが `packages` に記載されています。 |
| `manifest-grant-missing` | 呼び出された操作に必要なグラント（grant）が `grants` に記載されていません。 |
| `manifest-config-missing` | 呼び出された操作に必要な `config` 値が欠落しているか空です。 |
| `manifest-usage-description-missing` | Apple ターゲットでは `apple.permissions` に用途の説明が必要です。 |
| `manifest-android-permission-missing` | Android では `permissions` にパーミッションが必要です。 |
| `contract-module-target-unsupported` | 選択したターゲットではそのパッケージを実行できません。 |

## 操作を呼び出す

この例では、Web 上でデバイス情報を読み取ります。必要な操作と結果シェイプを `use` でインポートします。値を返す操作はミューテーションに送信します。応答が成功すると、ミューテーションの `then` アクションが実行されます。何も返さない操作はステートメントとして呼び出します。オプションは名前付きで渡します。

```contract
use getInfo, DeviceInfo from "@exact/device"

component App:
  state summary = "Not read"
  mutation info as shape DeviceInfo then show
  action read:
    send info = getInfo()
  action show:
    match info:
      some(value):
        summary = value.os + " on " + value.arch
      none:
        summary = "No reply"
  view:
    column:
      button "Read device" press=read
      text (failed(info) ? "Read failed" : summary)
```

拒否または失敗した呼び出しはミューテーションを失敗状態のままにします。エラーコードは `match failure(info) { case some(x) => x.code, case none => "" }` で読み取ります。

## パッケージ一覧

以下の表には、ホストが拒否するものも含めて宣言されたすべての操作が記載されています。各行には、その操作が属するパッケージ部分のグラント（grant）が示されています。

### `@exact/auth-session`

Web 専用です。ポップアップでサインインページを開き、`state` 値を確認した後にコールバック URL を返します。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `openAuthSession` | `url: string`, `callback: string`, `state: string`, `ephemeral?: bool` | `AuthResult` | `auth.callback` |

`AuthResult` は `{ callbackUrl: string, ephemeral: bool }` です。`url` には `https`、またはループバックアドレス上の `http` を使用する必要があります。Web では、`grants` にコールバックを `"auth.callback <callback URL>"` として記載する必要があり、記載しない場合は呼び出しが `GrantDenied` で失敗します。

### `@exact/background`

5 つのターゲットすべてがこれらの Contract 呼び出しを拒否します。これとは別に、スタンドアロンの iOS ビルドでは `app.json` の `background_tasks` から[バックグラウンドタスク](/exact-docs-ja/docs/reference/app-json/system-integration/)を登録できます。登録しても `registerSync` や `requestSync` が呼び出し可能になるわけではありません。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `queryAvailability` | なし | `BackgroundAvailability` | `background.sync` |
| `registerSync` | `taskId: string`, `minIntervalMs: number` | `bool` | `background.sync` |
| `requestSync` | `taskId: string`, `minDelayMs?: number` | `bool` | `background.sync` |
| `unregisterSync` | `taskId: string` | `bool` | `background.sync` |
| `enqueueTransfer` | `transferId: string`, `url: string` | `TransferReceipt` | `background.transfer`、`url` のオリジンに対する `net.fetch` |

`BackgroundAvailability` は `{ supported: bool, lifetime: "system-relaunch" | "while-running" | "none", minRecurringIntervalMs?: number, reason?: string }` です。`TransferReceipt` は `{ transferId: string, bytesTransferred: number }` です。Android と Web は `enqueueTransfer` を `contract-module-target-unsupported` で除外します。iOS、macOS、Linux では、マニフェストが標準パッケージのグラント（grant）を特定のオリジンにスコープ設定できないため、チェックは `manifest-grant-scope-owed` を報告します。

### `@exact/clipboard`

5 つのターゲットすべてが `writeText` をステートメントとして受け付けます。Web のみ `readText` と `writeHtml` もサポートしています。`writeHtml` は HTML をサニタイズして書き込み、サニタイズされた HTML を返します。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `readText` | なし | `ClipboardText` | `clipboard.read` |
| `writeText` | `text: string` | なし | `clipboard.write` |
| `writeHtml` | `html: string` | `string` | `clipboard.write` |
| `writePng` | `png: bytes` | なし | `clipboard.write` |

`ClipboardText` は `{ text: string? }` であり、クリップボードが空の場合はテキストがありません。`readText` はボタン押下など、ユーザーが開始したアクションから呼び出してください。5 つのターゲットすべてが `writePng` のインポートを `contract-module-bytes` で拒否します。これは Contract が `bytes` 引数を渡せないためです。

### `@exact/device`

Web 専用です。デバイスおよびネットワーク接続に関する詳細を読み取ります。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `getInfo` | なし | `DeviceInfo` | なし |
| `getNetwork` | なし | `NetworkState` | なし |

`DeviceInfo` は `{ os: string, arch: string, logicalCpus: number }` です。Web では、`os` は `"web"` になります。`NetworkState` は `{ connection: string, isInternetReachable: bool?, saveData: bool }` で、`connection` は `"unknown"`、`"none"`、`"wifi"`、`"cellular"`、または `"ethernet"` のいずれかになります。

### `@exact/keyboard`

Web 専用です。アプリ内のテキストフィールドからフォーカスを外します。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `dismiss` | なし | なし | なし |

### `@exact/local-auth`

5 つのターゲットすべてが、生体認証およびデバイスのパスコード操作を拒否します。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `canAuthenticate` | なし | `LocalAuthCapabilities` | `local-auth` |
| `authenticate` | `reason: string` | `bool` | `local-auth` |

`LocalAuthCapabilities` は `{ biometry: string, canProtectSecrets: bool }` であり、`biometry` は `"none"`、`"weak-class2"`、または `"strong-class3"` です。

### `@exact/local-server`

5 つのターゲットすべてが、リスナー操作を拒否します。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `bindLoopback` | `host: string`, `port: number` | `ListenerInfo` | `net.listen.loopback` |
| `bindUnixSocket` | `path: string` | `ListenerInfo` | `ipc.listen` |
| `closeListener` | `listenerId: number` | `bool` | `net.listen.loopback` |

`ListenerInfo` は `{ listenerId: number, address: string }` です。`host` には `127.0.0.1`、`::1`、または `localhost` を指定し、ポート `0` は空きポートを選択します。

### `@exact/media`

マイクから音声を録音し、カメラで写真を撮影します。Web では 3 つの操作すべてを実行できます。コレクション、Canvas ドロワー、または `worlds` を持たないスタンドアロンの iOS アプリでは、`startAudioRecording` と `stopAudioRecording` を実行できます。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `startAudioRecording` | なし | なし | `media.microphone` |
| `stopAudioRecording` | なし | `RecordingOutput` | `media.microphone` |
| `takePhoto` | なし | `string` | `media.camera` |

`RecordingOutput` は `{ durationMs: number, fragmentedMp4: bool, path: string? }` です。iOS と Web では、`result.path` をパターンマッチし、`some(path)` 内の文字列を `local/` プロバイダーに渡します。完了した各クリップには独自の `app:/tmp/` ファイルが作成されます。マイクが開く前にキャンセルするとファイルは生成されません。

プロバイダーの `module.contract` で `requires fs.read` を宣言し、アプリの `grants` に `"fs.read app:/tmp"` を追加します。クリップを破棄するには、`requires fs.write` を宣言し、`"fs.write app:/tmp"` を付与します。読み取りのたびに新しいコピーが返されます。セッション終了時に残っているクリップはすべて削除されます。

- iOS では、`app.json` に `apple.permissions.NSMicrophoneUsageDescription` を追加し、フォアグラウンドでのユーザーアクションから録音を開始します。Swift プロバイダーでは、バイト列の取得に `try await self.context.readFile(path, for: call)` を、破棄に `try await self.context.removeFile(path, for: call)` を使用します。`call` には操作の `CallContext` を渡します。
- Web では、`implementation({storage})` 内で `await storage.fs.readFile(path)` と `await storage.fs.rm(path)` を使用します。

`takePhoto` は写真の `blob:` URL を返します。

### `@exact/notifications`

Web のみが `scheduleLocal` をサポートしています。プッシュ通知の購読は予定されています。5 つのターゲットのいずれも、Contract から購読または購読解除を行うことはできません。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `scheduleLocal` | `id: string`, `title: string` | なし | `notifications.deliver` |
| `subscribePush` | なし | `PushSubscription` | `notifications.push` |
| `unsubscribePush` | なし | なし | `notifications.push` |

`PushSubscription` は `{ token: string, apnsEnvironment: string? }` です。Web では、`scheduleLocal` を使用するにはそのサイトに対する通知パーミッションが必要です。このパッケージ自体はパーミッションをリクエストしません。Web と Android はプッシュ関連の操作を除外します。iOS では宣言はパッケージチェックを通過しますが、ホストにリンクされたプロバイダーがありません。macOS、Linux、Windows はこのパッケージを除外します。

### `@exact/oauth`

5 つのターゲットすべてが、OAuth のサインインおよびリフレッシュ操作を拒否します。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `signIn` | `issuer: string` | `TokenBundle` | `issuer` のオリジンに対する `net.fetch` |
| `refresh` | なし | `TokenBundle` | issuer のオリジンに対する `net.fetch` |

`TokenBundle` は `{ accessToken: string, expiresAtSecs: number }` です。`app.json` ではまだグラント（grant）を特定のオリジンにスコープ設定できないため、`exact check` はすべてのターゲットで両方の操作を `manifest-grant-scope-owed` で拒否します。独自のバックエンドにサインインするアプリについては、[アカウントサインイン](/exact-docs-ja/docs/builtins/#sign-in-to-an-account)の組み込み機能を参照してください。

### `@exact/photos`

Web では、`pickMedia` を使用してユーザーが写真や動画を選択できるようにします。ブラウザーのピッカーは選択されたファイルのみを返します。`exact check web` は、`photos.library` グラント（grant）があっても `queryLibrary` を拒否します。4 つのネイティブターゲットは両方の呼び出しを拒否します。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `pickMedia` | なし | `PhotoAsset[]` | なし |
| `queryLibrary` | なし | `PhotoAsset[]` | `photos.library` |

`PhotoAsset` は `{ id: string, kind: string }` で、`kind` は `"image"` または `"video"` です。`pickMedia` はシステムピッカーを開き、グラント（grant）は必要ありません。ユーザーが開始したアクションから呼び出してください。

iOS で画像が「ファイル」にある場合は、`input type="file" accept="image/*" multiple change=picked aria-label="Choose images"` を使用してください。ドキュメントピッカーは選択されたファイルを `action picked(files: Picked[])` に渡します。写真ライブラリには別のピッカーが必要です。

### `@exact/sign-in`

Web 専用です。サインイン操作はアプリのサーバー向けに ID トークンを返します。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `signInWithApple` | `nonce: string` | `SignInCredential` | `signin.apple` |
| `getAppleCredentialState` | `userId: string` | `enum<"authorized", "revoked", "not-found", "transferred">` | `signin.apple` |
| `signInWithGoogle` | `nonce: string` | `SignInCredential` | `signin.google` |

`SignInCredential` は `{ provider: string, identityToken: string, userId: string }` で、`provider` は `"apple"` または `"google"` です。各サインインには 16〜256 バイトの新しい nonce を渡してください。Apple の操作には `config["@exact/sign-in"]` の下に `apple.clientId` が必要であり、Google の操作には同じオブジェクト内に `google.serverClientId` が必要です。

Web では、対応する操作を呼び出す前に Sign in with Apple JS（`AppleID.auth`）または Google Identity Services（`google.accounts.id`）を読み込んでください。ページにはアプリが使用する各プロバイダーのクライアント ID を含めます。SDK が欠落している場合、サインイン呼び出しは `Unavailable` で失敗します。`getAppleCredentialState` は、このセッションで Apple でサインインしたユーザーには `"authorized"` を、不明なユーザーには `"not-found"` を報告します。

### `@exact/webview`

5 つのターゲットすべてが、ストレージパーティション操作を拒否します。

| 操作 | オプション | 結果 | グラント（grant） |
|---|---|---|---|
| `listPartitions` | なし | `PartitionSummary[]` | `webview.partition.admin`, `webview.partition.attach` |
| `deletePartition` | `partitionId: string` | なし | `webview.partition.admin`, `webview.partition.attach` |

`PartitionSummary` は `{ partitionId: string }` です。このパッケージの `WebView` ビューは Contract からインポートできません。

## 標準パッケージのない機能

Exact 2 のドキュメントには、`@exact/geolocation`、`@exact/maps`、`@exact/contacts`、`@exact/calendar`、`@exact/health`、`@exact/nfc`、`@exact/passkeys`、`@exact/payments`、`@exact/purchases`、`@exact/push`、`@exact/speech-recognition`、`@exact/widgets` など、このリストに含まれていないパッケージが記載されています。`exact check` は、これらのいずれかからのインポートを `contract-use-standard-unavailable` で拒否します。これらの機能には[アプリ所有モジュール](/exact-docs-ja/docs/modules/)を構築してください。
