---
title: "アイデンティティとインストール"
description: "app.json でアプリのアイデンティティ、名前、アイコン、起動時の色、外観、ストアのカテゴリを設定します。"
---
`app.id` は変更せず安定させてください。コンパイル済みプラン内でアプリを識別し、`web_settings` にデフォルトの名前空間を提供します。ストア掲載で異なる識別子を使用する場合は、同じ `app.json` 内に次のいずれかまたは両方のキーを設定してください。

- `host.ios.bundleId` は iOS のビルドと署名用のバンドル識別子を設定します。デフォルトは `app.id` です。ドットで区切られた 2 つ以上の空でないパートを使用し、各パートには ASCII 英字、数字、またはハイフンのみを使用してください。
- `host.android.applicationId` は APK および Google Play 用のパッケージ名を設定します。デフォルトは `app.id` の各ハイフンをアンダースコアに置換した値です。明示的に指定する場合は、ドットで区切られた 2 つ以上のパートが必要です。各パートは ASCII 英字で開始し、ASCII 英字、数字、およびアンダースコアのみを使用してください。

既存のアプリを更新する前に、両方の識別子を確認してください。Android は永続化された状態（state）をインストール済みパッケージのプライベート設定（preferences）に保存します。iOS はそれをアプリの設定に保存し、バンドル識別子と異なる場合はキーに `app.id` を含めます。iOS アカウントの Keychain サービスはバンドル識別子を使用します。識別子を変更しても、保存された状態（state）や資格情報は移行されません。

静的サイトとともに Web アプリマニフェストを公開するには、`start_url` に `/` などのパスを設定し、`icons` に少なくとも 1 つのアイコンを指定します。指定されている場合、ビルドには `id`、`name`、`short_name`、`display`、`start_url`、`theme_color`、`background_color`、`launch_handler.client_mode`、`share_target`、および `icons` が含まれます。

追加のタグには、オプションの `host.web.head` 配列を使用します。省略した場合も、空の配列を指定した場合と同じ効果になります。

| キー | 値 | 機能 |
|---|---|---|
| `$schema` | パスまたは URL | エディターが補完とチェックに使用します。`apps/` 配下のアプリでは `../../tools/browser/app.schema.json` を使用できます。 |
| `app` | オブジェクト（必須） | `id` には `com.example.myapp` のような自身が所有する逆ドメイン形式の識別子を設定します。各パートは英字で始まる必要があります。`name` にはネイティブの表示名を設定します。`version` と `buildNumber` のデフォルトは `"1.0.0"` と `"1"` です。`origin` は Web サインインのオリジンを指定し、`command` は Exact 2 CLI シムを指定します。 |
| `name` | 文字列 | Web マニフェストの正式名称、およびデフォルトの Web ページタイトルです。 |
| `short_name` | 文字列 | ホーム画面や Dock タイルなど、スペースが限られた場所で表示される名前です。 |
| `id` | 文字列 | Web マニフェストの `id` です。通常は `app.id` と同じ値にします。 |
| `description` | 文字列 | インストールプロンプトやストア掲載用に、アプリの内容を 1 文で説明したテキストです。 |
| `start_url` | 文字列 | インストールされた Web アプリ、または新規にルーティングされた iOS ウィンドウの最初のパスです。iOS で `/` 以外のパスを指定するには、リンクされたホストが必要です。 |
| `display` | `fullscreen`、`standalone`、`minimal-ui`、または `browser` | インストールされた Web アプリの枠表示方法です。`standalone` ではブラウザの UI（chrome）がない独自のウィンドウになります。 |
| `display_override` | 表示モードのリスト | 優先される表示モードを順に並べたリストです（例: ウィンドウコントロールの横にコンテンツを表示する `window-controls-overlay`）。 |
| `orientation` | `portrait` などの Screen Orientation 値 | デフォルトの画面の向きです。iPhone と Android はこれに固定されますが、iPad はマルチタスクの要件によりすべての向きを維持します。 |
| `lang` | BCP 47 タグ | ページの `<html lang>` および Web マニフェストの言語です。デフォルトは `en` です。 |
| `icons` | `{ src, sizes, type, purpose }` のリスト | アイコンは `assets/` 配下に配置します。静的 Web では PNG、SVG、ICO、WebP を受け入れ、最初のアイコンをファビコンとして使用します。iOS 配布ビルドの場合は、`host.ios.icon` に Icon Composer プロジェクトを指定するか、1024 px 以上の正方形の `maskable` または `any` アイコンを指定してください。 |
| `background_color` | `#RGB`、`#RRGGBB`、または `#RRGGBBAA` | 最初のフレームの背景色（Web ページ、iOS 起動画面、Android 起動ウィンドウ）です。未設定の場合、各プラットフォームのデフォルトが使用されます。 |
| `theme_color` | 色（color） | Web マニフェストのテーマカラーです。ブラウザのツールバーやインストール済みアプリのタイトルバーに使用されます。 |
| `color_scheme_dark` | オブジェクト | ダークスキームでの置き換え値（`background_color`、`theme_color`、`icons`）です。 |
| `userInterfaceStyle` | `automatic`、`light`、または `dark` | 起動時からの外観モードです。`automatic`（デフォルト）はデバイスに従い、`light` または `dark` は iOS、tvOS、macOS、および Web で固定します。Android、Linux、および Windows はデバイスに従います。 |

| `categories` | `productivity` や `puzzle-games` などのカテゴリのリスト | ストアやカタログ向けのアプリ分類です。Apple がサポートする最初のカテゴリによって Apple バンドルのカテゴリが設定され、ゲームカテゴリの場合はゲームモード（Game Mode）が有効になります。 |
| `privacy_policy` | https URL | アプリのストア掲載用のプライバシーポリシー URL です。 |
