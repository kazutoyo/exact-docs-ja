---
title: "ホストとリリース"
description: "プラットフォームごとのホスト設定、インストール方法、更新チャンネルを設定します（ツールチェーン関連のキーは変更しないでください）。"
---
プラットフォームごとのホスト設定、アプリのインストール方法、およびアップデートの取得元について説明します。

| キー | 値 | 説明 |
|---|---|---|
| `host` | object | `web`、`ios`、`macos`、`android`、`linux`、`windows`、`tvos`、`watchos` 配下の各プラットフォームのホスト設定です。スキーマでは `host.web` 内に `head`、`csp`、`cspReportOnly` を指定できます。静的ビルドの `head` では、ローカルのスタイルシートリンクと遅延スクリプトを使用できます。`host.android.applicationId` と `host.ios.bundleId` は[ストア識別子](/exact-docs-ja/docs/reference/app-json/identity-and-install/)を選択します。`host.ios` では `buildNumber`、`deviceFamily`、`minimumOS`、`icon`（Icon Composer プロジェクト）、`launchImage`、`appClip`、`associatedDomains`、`backgroundModes`、`urlSchemes` も指定できます。生の `host.ios.infoPlist` および `host.ios.entitlements` 辞書は拒否されます（型付きフィールドとグラント（grant）を使用してください）。`host.macos` では `minimumOS`、`activationPolicy`、`window`、`urlSchemes`、`store`、`storeSources`、`workspace`、`prewarmReader`、`workerEngine` を指定できます。`host.windows` では `window` を指定でき、`windows`、`linux`、`android` では `painter` を指定できます。 |
| `install` | object | `web`、`ios`、`macos` 配下でのアプリのインストール方法です。`methods`（それぞれ `browser`、`testflight`、`app-store`、`download`、`terminal` などの `kind` と `url` を持ちます）、オプションの `recommended` メソッド、および追加の `urls` を指定します。 |
| `deploy` | object | アプリの更新元と適用方法です。`channel`、`channels`、`signing`（`keys`、`key`）、`activate`（`next-launch`、`app-decides`、`immediate`）、およびプラットフォームごとの `store` を指定します。これはポリシーであり、アイデンティティではありません。 |
| `toolchain` | コンテンツハッシュ | ツールチェーンによって書き込まれます。アプリがピン留めされている Web ツールチェーンアーカイブです。 |
| `toolchainRelease` | object | アップデータによってピン留め情報とともに書き込まれます。承認された署名済みツールチェーンリリースです。 |
| `toolchainVerifiedRelease` | object | `exact update --check` によって書き込まれます。検証済みの新しい署名済みリリースであり、更新が適用されると削除されます。 |
| `toolchainTrustMigrated` | boolean | トラスト登録およびアプリのトラスト状態（state）を通じて検証された更新によって設定されます。 |

4 つの `toolchain` キーは手動で編集しないでください。

## macOS のウィンドウサイズ

`host.macos.window` の 4 つの寸法はすべて、コンテンツ領域をポイント単位で表します。標準のタイトルバーは、その上部に追加のスペースを占めます。

- `width` と `height` はメインウィンドウの初期サイズを設定します。デフォルトは 900 × 640 です。
- `minWidth` と `minHeight` は、メインウィンドウおよび設定（Settings）を含む名前付きで開かれるウィンドウの最小サイズを設定します。デフォルトは 320 × 240 です。

各寸法は正の値である必要があります。最小の幅と高さは、対応する初期サイズの寸法を超えることはできません。
