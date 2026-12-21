---
title: "パッケージとモジュール"
description: "アプリがリンクするパッケージやネイティブモジュール、その設定、ハッチワード（hatch word）、およびデータ属性を指定します。"
---
アプリがどのパッケージおよびネイティブモジュールをリンクするか、またそれぞれをどのように設定するかを説明します。

| キー | 値 | 役割 |
|---|---|---|
| `packages` | 名前のリスト、またはオブジェクト | Contract がインポートするパッケージ（`@exact/clipboard` や `local/camera` など）を列挙します。リストを指定すると各パッケージに空の設定が渡されます。オブジェクトを指定すると、インターフェースの宣言に従ってターゲットごとに各パッケージの設定を渡せます。シークレットは、それを保持する環境変数（`{ "env": "EXACT_GOOGLE_MAPS_API_KEY" }` など）で参照してください。 |
| `modules` | タグのリスト | アプリのモジュールが提供するカスタム要素タグです。未宣言のカスタムタグは `bake-unknown-module` の原因になります。Web では、`modules/web` ディレクトリがない状態で `"app-sources"` を指定すると、[信頼できるブラウザソース](/exact-docs-ja/docs/learn/data-on-the-web/#trusted-browser-sources)が選択されます。 |
| `grants` | 文字列のリスト | プロバイダーが必要とする[モジュールケーパビリティ（capability）](/exact-docs-ja/docs/reference/app-json/module-capabilities/)およびスコープ付きエントリです。 |
| `link` | ランナーのケーパビリティ（capability）名または `local/<slug>` のリスト | 本番ネイティブビルドが使用前に事前リンクするランナーのケーパビリティ（`markdown`、`motion`、`router`、`sqlite`、`auth_session`、`presence` など）または `local/<slug>` パッケージです。指定しない場合、ビルドはアプリとそのグラント（grant）が使用するものだけをリンクします。これらは `app.json` の `grants` とは別のものです。 |
| `config` | オブジェクト | ファーストパーティのパッケージ ID ごとの名前付き設定文字列です。 |
| `moduleConfig` | オブジェクト | モジュール名をキーとする設定です。設定だけでは起動モジュールは有効になりません。 |
| `implementations` | オブジェクト | ビルドが単独で選択できない場合に、各モジュールインターフェースがターゲット上でバインドする実装を `{ "@exact/geolocation": { "web": "@fast/geolocation-web" } }` のように指定します。ここにエントリがない状態で候補が 2 つある場合は拒否されます（`bake-implementation-ambiguous`）。 |
| `launch` | モジュール名のリスト | macOS における起動順の起動モジュールです。iOS ではこれらのエントリは `contract-module-target-unsupported` で拒否されます。 |
| `hatches` | 単語のリスト、またはオブジェクト | アプリの hatch ワードです。`hatch="word"` が付いたノードは、そのプラットフォームビューをアプリモジュールに渡します。オブジェクトの場合は、`{ "avatar": ["ios", "macos", "web"] }` のように各単語を処理するプラットフォームを指定します。Contract が使用しているにもかかわらずこのキーに含まれない単語は拒否されます（`bake-undeclared-hatch`）。 |
| `data` | 単語のリスト | アプリの `data-*` 属性の単語から `data-` を除いたものです。Contract 内の `data-*` 属性がこのキーにない場合は拒否されます（`bake-undeclared-data`）。 |
| `permissions` | オブジェクト | プラットフォーム間で共有されるパーミッション名と用途説明文です。Android パーミッションを持つ標準パッケージでは、各パーミッションをここに記述する必要があります（例: `"android.permission.CAMERA": "Take a photo."`）。 |
| `android` | `{ permissions }` | 選択したローカルモジュールの `AndroidManifest.xml` フラグメントに対してアプリが承認する Android パーミッションのリストです。 |

| `apple` | オブジェクト | Apple ビルドのスイッチです。`permissions`（パーミッション名ごとの用途説明文）、`haptics`（ハプティックキューと `haptics/` 配下の AHAP ファイルの対応付け）、`twoFingerWorlds`、`launchLink` を指定します。 |
| `worlds` | オブジェクト | iOS、macOS、Android、Linux、Web 上の 3D ゲームワールドサーフェスです。Contract の各キャンバスサーフェス名を対応する Rust ワールドクレートにマッピングします。Android は単一の `"world"` サーフェスキーのみサポートします。 |
