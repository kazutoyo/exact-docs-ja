---
title: "Exact 2 からの移行"
description: "既存のアプリを Exact 2 のまま維持しつつ、別のチェックアウトで Exact 3 を試します。"
---
Exact 3 は [expo/exact](https://github.com/expo/exact) のデフォルトバージョンです。2 つのバージョンはそれぞれ別の Git 履歴を持っています。ローカルの編集内容や未コミットの作業は、既存のチェックアウトに残してください。

## アプリを Exact 2 のまま維持する

[アーカイブされた Exact 2 ガイド](https://exact.expo.dev/docs/exact2/start)と[最終ソースリリース](https://github.com/expo/exact/releases/tag/exact2-final)をご利用ください。そのリリースの別コピーを作成するには、親ディレクトリから次を実行します。

```sh
git clone --branch exact2-final https://github.com/expo/exact.git exact2
```

アプリは Exact 2 のチェックアウトを参照したままにしてください。その履歴の開発ブランチは [exact2-release](https://github.com/expo/exact/tree/exact2-release) です。

## 並行して Exact 3 を試す

Exact 3 用に新しいディレクトリを用意します。同じ親ディレクトリから次のコマンドを実行してください。`../my-app` は `exact3` から Exact 2 アプリへのパスに置き換えてください。

```sh
git clone https://github.com/expo/exact.git exact3
cd exact3
cargo run --locked -p exact-cli --bin exact -- migrate ../my-app --from-exact2
```

これにより移行チェックリストが出力され、アプリ自体は変更されません。パスを指定しない場合、コマンドは現在のディレクトリ（`exact3` のチェックアウト）をチェックします。新しいチェックアウトで [Hello を実行](/exact-docs-ja/docs/start/)し、データのコピーを使ってアプリの一部を小さく試してみてください。ビルドや更新のプロセスを移行する前に、[CLI リファレンス](/exact-docs-ja/docs/reference/cli/set-up-and-develop/#migrate)を確認してください。

## チェックリストの読み方

最初の数行には、各ホストがサポートする内容と予定されている移行ツールが記載されます。これらは空のプロジェクトでも表示されます。合格（pass）はコマンドがソースの検査を完了したことを意味します。インストール済みのデータ、認証情報、更新には手を加えません。

残りの行には、Exact 2 アプリのこの出力例のように、アプリ内のファイル名が列挙されます。

```text
app.json#/rust: Use a value allowed by the manifest schema.
app.contract: ready for `contract migrate`.
```

- **`app.json`。** 各行は JSON ポインターでフィールド名を示し、Exact 3 がそこに期待する内容を説明します。
- **Contract ファイル。** `ready for contract migrate` とマークされたファイルでは、Exact 3 で廃止された記法が使われています。行番号と列番号が示されている行は手動での編集が必要です。

## iOS で Siri とショートカットのメタデータを確認する

Exact 3 のマニフェストには、値が不足している際のカスタム Siri 質問や、失敗時にアプリを開く提案に相当する設定がありません。`addItem` という名前のツールの場合、移行チェックリストは両方のフィールドを指摘します。

```text
app.json#/intents/tools/addItem/apple/openOnFailure: Remove unknown key `openOnFailure`.
app.json#/intents/tools/addItem/parameters/name/prompt: Remove unknown key `prompt`.
```

パラメーターの `prompt` とツールの `apple.openOnFailure` を削除し、`apple.systemImage` や `apple.tool` がある場合はそれらも削除してください。これらのキーがあると、`exact check` は `[app-manifest]` を報告し、`exact build ios --plan` は `build.stamp-refused` で停止します。

[ツール記述子](/exact-docs-ja/docs/reference/app-json/system-integration/)を残す場合、`intents.tools` の各エントリには `title` が必要です。入力についてはパラメーターの `title` と `description` で説明してください。文字列パラメーターには `entity` を指定でき、数値には `"type": "integer"` を指定できます。Apple 向けの設定は `apple.phrases`（各フレーズに `${applicationName}` を含む）と `apple.authentication`（`required`、`local`、または `always`）のみです。

ビルド済みの iOS ホストは Siri やショートカット経由でこれらのツールを実行できません。アプリディレクトリで `exact build ios --plan --json` を実行してください。有効な記述子がある場合でも、プランは `native_reasons` に `/intents` と `table.tools` を含めて `stampable: false` を報告します。`intents` だけを削除しても `table.tools` が残ります。

そのホストを使用するには、`intents` と Contract の `tool` 宣言の両方を削除してください。アクションは残し、アプリのコントロールから呼び出します。不足している値の入力を求め、ユーザーがアプリ内でエラーを修正して再試行できるようにしてください。

## Contract ファイルの更新

`contract migrate` は 1 つのファイルをインプレースで書き換えるため、チェックリストで準備完了（ready）と示された各 `.contract` ファイルについて、コピーまたはコミット済みのファイルに対して実行してください。`exact3` から次のコマンドを実行します。

```sh
cargo run --locked -p contract -- migrate ../my-app/app.contract
```

Exact 2 のファイルに対して、各ブロックの最初の行末のコロンや `shape` を `type` に変換するなど、廃止された構文を更新します。この Exact 2 の宣言は、

```contract
shape Note
  id: string
  title: string
```

次のようになります。

```contract
type Note = {
  id: string,
  title: string,
}
```

その後、ファイルをチェックします。Exact 3 に存在しないパッケージからのインポートなど、移行で残った課題が報告されます。ターゲットのサポート状況も確認するには、ホスト（`check web` や `check ios` など）を渡してください。

```sh
cargo run --locked -p exact-cli --bin exact -- check ../my-app/app.contract
```

Exact 3 には 13 個の `@exact/*` パッケージがあります。`auth-session`、`background`、`clipboard`、`device`、`keyboard`、`local-auth`、`local-server`、`media`、`notifications`、`oauth`、`photos`、`sign-in`、`webview` です。

パッケージ呼び出しを移植する前に、[どの操作が各ホストで実行できるか](/exact-docs-ja/docs/packages/#where-packages-run)を確認してください。Web では一部の選択された操作が実行されます。iOS、Android、macOS、Linux で Contract から利用できる標準パッケージ呼び出しは、文（statement）として使用する `@exact/clipboard` の `writeText` のみです。グラント（grant）を追加しても、未対応の操作を有効にすることはできません。

## SVG チャートの iOS への移行

UIKit はパスの `d` 値を更新できますが、各 `svg` 内のシェイプ数はビルド時に固定されます。独立したパスのループに対して `exact check ios` が `host.ios.vector` を報告する場合は、ループを `svg` の外に移動してください。パスが変化したり重なったりしても同一性が保たれるよう、各系列に安定した ID を指定します。

```contract
type Series = { id: string, d: string }
component App:
  state series = [Series(id="sales", d="M0 0L10 10"), Series(id="costs", d="M0 10L10 0")]
  view:
    column width=20 height=20 position="relative":
      for s in series key=s.id:
        svg position="absolute" inset=0 width=20 height=20 viewBox="0 0 20 20":
          path d=s.d stroke="#127654" fill="none"
```

リストが空のときでも column はチャートのサイズを維持します。パスがリスト順に揃うように、すべての SVG に元のサイズ、`viewBox`、`preserveAspectRatio` を指定してください。クリップ、ブレンディング、グループ不透明度を共有するパスは 1 つの描画にまとめてください。分割すると重なりの見た目が変化する場合があります。

## アプリロジックとデータの移行

Web、iOS、Android、macOS、Linux では、`answer` ディスパッチャーを `app.ts` の[アプリソースごとに 1 つの名前付きエクスポート](/exact-docs-ja/docs/learn/typescript/#export-a-function)に置き換えてください。HTTP の読み取りと書き込みは Contract の `source` ブロックで宣言します。使用する組み合わせを確認してください。たとえば、コレクションを持つスタンドアロンの iOS ビルドや macOS ビルドでは、`app.ts` ワーカーを同時に実行することはできません。

| Exact 2 の機能 | Exact 3 での代替手段 |
| --- | --- |
| 認証済みリクエスト | Web では同一オリジンの Cookie セッションを使用します。iOS および単一ウィンドウの macOS アカウントビルドでは、データ保護キーチェーンから `{secret:name}` ヘッダーを設定できます。macOS のサインインは配布向けには未検証です。Linux のアカウントリクエストは発行元の `GET /api/me` に制限されます。Android はアカウントの読み取りを拒否します。[サインインとシークレット](/exact-docs-ja/docs/learn/sign-in/)を参照してください。 |
| ライブフィード | Web は[宣言された Server-Sent Events](/exact-docs-ja/docs/learn/data-on-the-web/#follow-a-declared-stream) をサポートします。4 つのネイティブターゲットは `event_streams` を拒否します。以前の `fetch` オプション `exactStream` は Exact 3 のアプリソースで WebSocket を開けません。データアクター向けの WebSocket サポートは Web、iOS、Android で予定されています。 |
| 設定や下書き | [`persist` を使ったルート状態（state）](/exact-docs-ja/docs/learn/data/#save-a-small-value)を宣言します。Web、iOS、Android、macOS で保存できます。Linux は起動ごとに宣言された値から開始します。Web では、`web_settings.slots` により同一オリジン上の[古いキーをインポート](/exact-docs-ja/docs/learn/data-on-the-web/#offline-data-on-the-web)できます。 |
| 永続的な行データ | macOS と Linux はローカルコレクションをサポートします。iOS、Linux、および単一ウィンドウの macOS アプリはアカウントコレクションをサポートします。[macOS のサインイン](/exact-docs-ja/docs/learn/sign-in/#try-sign-in-on-macos)は配布向けには未検証です。ローカル iOS コレクションは認定ビルド（qualification build）に制限されます。Web と Android は両方の形式を拒否します。代替手段については[オフライン Web ストレージ](/exact-docs-ja/docs/learn/data-on-the-web/#offline-data-on-the-web)を参照してください。 |

## インストール済みアプリのアップグレードを計画する

いずれのホストも Exact 2 からのインプレースアップグレードは自動で行いません。既存のインストールを置き換える前に、アプリデータのコピーを使ってテストしてください。次の手順が予定されています。

| ストア | 予定されている移行方法 |
| --- | --- |
| `persist` | 明示的に宣言された設定を引き継ぎます。新しいスロットを宣言するだけでは Exact 2 の値はインポートされません。 |
| `secret.keep` | 同じアプリ ID 配下のプラットフォームストアに認証情報を保持します。この引き継ぎが利用可能になるまでは、再サインインできるようにしてください。 |
| `storage.fs` | 新しいストアに切り替える前に、キーごとにファイルをコピーします。コピーを検証するまで古いファイルを残してください。 |
| `storage.sqlite` | `@exact/migrate-v2` というネイティブリーダーとブラウザ用エクスポートスクリプトを提供します。現時点ではどちらも提供されていません。テーブルを新しいレコードにどう対応付けるかはアプリ側で定義する必要があります。 |
| Over-the-air 更新 | ストアバイナリを通じて信頼を引き継ぎ、起動に成功した後に古い更新ディレクトリを廃止します。現時点では 2 つの更新ストリームを分離したままにしてください。 |

Exact 3 向けに新しいモバイルバイナリを配信してください。[署名付き Exact 3 更新](/exact-docs-ja/docs/updates/#opt-a-build-into-signed-updates)では、iOS と macOS のソースビルドに `delivery.json` をバンドルできます。ビルド済みの iOS 開発ホストはこれを拒否し、Android ハイブリッドビルダーはこれを省略します。Linux では `host.linux.updates` が必要です。フル Web ページは更新をステージングできますが、引き続き埋め込みビルドを実行します。

## TypeScript でホスト種別を読み取る

Exact 3 の `app.ts` にはグローバルの `exactHost()` がありません。`app.contract` でコンポーネントの上に `type Page = { platform: string }` を宣言してください。コンポーネント内で `exactPage()` を使ってプラットフォームを [TypeScript ソース](/exact-docs-ja/docs/learn/typescript/#export-a-function)に渡します。

```contract
  resource page = exactPage() as shape Page
  resource host = readHost(page.platform) as shape string
```

ブラウザでは `page.platform` は `"web"` になります。ネイティブホストは `"ios"`、`"android"`、`"macos"` などの名前を返します。`exactHost()` が返していた 2 つの値を維持するには、次の関数を `app.ts` に追加してください。

```ts
export function readHost(platform: string): string {
  return platform === "web" ? "web" : "native";
}
```

ホスト種別だけではオンデバイスの音声認識が利用可能かどうかは判別できません。利用可能かどうかは音声認識エンジン側で別途確認してください。
