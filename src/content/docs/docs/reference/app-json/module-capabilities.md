---
title: "モジュールのケーパビリティ（capability）"
description: "app.json でカメラ、クリップボード、プッシュ通知などのモジュールケーパビリティ（capability）を付与します。"
---
操作に必要なケーパビリティ（capability）を `app.json` に記載してください。`exact check ios` のようにターゲットを指定して `exact check` を実行すると、不足しているケーパビリティを検出できます（`manifest-grant-missing`）。ターゲットを指定しないチェックでは、グラント（grant）が不足していても通過する場合があります。

グラント（grant）を追加する前に、[各ホストでどの標準パッケージ呼び出しが実行できるか](/exact-docs-ja/docs/packages/#where-packages-run)を確認してください。Web では一部の操作のみサポートされています。iOS、Android、macOS、Linux では、Contract から `@exact/clipboard` の `writeText` をステートメントとして呼び出せます。コレクション、Canvas ドロワー、`worlds` を持たないスタンドアロンの iOS アプリでは、`@exact/media` の `startAudioRecording` と `stopAudioRecording` も呼び出せます。下の表には、ホストが拒否するものも含めて、宣言されているケーパビリティ（capability）を一覧表示しています。

- `manifest-usage-description-missing` の場合は、`apple.permissions` に Apple の用途説明文を追加します。
- `manifest-android-permission-missing` の場合は、トップレベルの `permissions` に Android パーミッションとその目的を追加します。
- `manifest-config-missing` の場合は、`config` にパッケージ設定を指定します。

たとえば、写真の撮影とテキストのコピーを行う Web アプリでは、マニフェストに次のエントリを含めます。

```json
{
  "grants": ["media.camera", "clipboard.write"]
}
```

Contract は、標準パッケージのストリーム（`contract-module-stream-unsupported`）、ビュー（`contract-module-view-unsupported`）、および `writePng` のようなバイト列を必要とする操作（`contract-module-bytes`）のインポートを拒否します。

| ケーパビリティ（capability） | パッケージ | 必要とする機能 |
|---|---|---|
| `auth.callback` | `@exact/auth-session` | `openAuthSession`。Web では、同じ配列に `"auth.callback <callback URL>"` も追加してください。 |
| `background.sync` | `@exact/background` | `queryAvailability`、`registerSync`、`requestSync`、`unregisterSync` |
| `background.transfer` | `@exact/background` | `enqueueTransfer` および `transferProgress` ストリーム（`enqueueTransfer` には URL オリジンのグラント（grant）も必要です） |
| `clipboard.read` | `@exact/clipboard` | `readText` |
| `clipboard.write` | `@exact/clipboard` | `writeText`、`writeHtml`、`writePng`、および組み込みの `copyText` |
| `ipc.listen` | `@exact/local-server` | `bindUnixSocket` |
| `local-auth` | `@exact/local-auth` | `authenticate` および `canAuthenticate` |
| `media.camera` | `@exact/media` | `takePhoto` および `Viewfinder` ビュー |
| `media.microphone` | `@exact/media` | `startAudioRecording`、`stopAudioRecording`、および `pcmTap` ストリーム |
| `net.listen.loopback` | `@exact/local-server` | `bindLoopback`、`closeListener`、および `requests` ストリーム |
| `notifications.deliver` | `@exact/notifications` | `scheduleLocal` および `actions` ストリーム |
| `notifications.push` | `@exact/notifications` | `subscribePush`、`unsubscribePush`、および `silentPush` ストリーム |
| `photos.library` | `@exact/photos` | `queryLibrary`。写真選択（`pickMedia`）にはグラント（grant）は不要です |
| `signin.apple` | `@exact/sign-in` | `signInWithApple` および `getAppleCredentialState`（`config["@exact/sign-in"]["apple.clientId"]` も必要です） |
| `signin.google` | `@exact/sign-in` | `signInWithGoogle`（`config["@exact/sign-in"]["google.serverClientId"]` も必要です） |
| `webview.partition.admin` | `@exact/webview` | `listPartitions` および `deletePartition`（`webview.partition.attach` も必要です） |
| `webview.partition.attach` | `@exact/webview` | ストレージパーティション内の `WebView`、`listPartitions`、および `deletePartition` |

[録音を読み取る iOS または Web プロバイダー](/exact-docs-ja/docs/packages/#exactmedia)の場合は、ローカルモジュールで `requires fs.read` を宣言し、`app.json` の `grants` に `"fs.read app:/tmp"` を追加してください。クリップを削除するには、`requires fs.write` を宣言し、`"fs.write app:/tmp"` をグラント（grant）します。

マニフェストでは、標準パッケージのグラント（grant）を URL オリジンやパスプレフィックスにスコープ指定することはできません。`@exact/oauth` の両方の操作は `manifest-grant-scope-owed` で失敗します。iOS、macOS、Linux における `enqueueTransfer` も同様です。Android と Web では、その操作は `contract-module-target-unsupported` で拒否されます。
