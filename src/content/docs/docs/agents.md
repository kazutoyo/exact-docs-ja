---
title: "エージェント向けリソース"
description: "コードの配置先を選択し、ターミナルから実行中のアプリを操作して、MCP クライアントから Contract をチェックします。"
---
`main` ブランチ上の [expo/exact](https://github.com/expo/exact) チェックアウトには、以下の手順を使用してください。古いプロジェクトについては、[Exact 2 インデックス](https://exact.expo.dev/docs/exact2/llms.txt) を参照してください。

## 開始プロンプト

```text title="Start with Exact"
Read https://exact.expo.dev/docs/start.md before building an app with Exact. Use the commands for that version.

Build the Hello example in a new directory. Open the generated page and verify that it displays Hello world. Tell me which file to edit and how to rebuild it.
```

## コードの配置先の選択

アプリの各部分は、それを表現できる最初のレイヤーに記述してください。

1. **Contract**（`app.contract`）: ビュー、状態（state）、アクション、ルート、型、HTTP ソース、ローカルコレクション、およびテスト。
2. **TypeScript**（`app.ts`）: Contract で表現できないロジックを、各ソースごとに 1 つの名前付きエクスポートとして記述します。iOS、Android、macOS、Linux では `ibex3` 上で動作し、Web ではブラウザモジュールとして動作します。[Contract から TypeScript を呼び出す](/exact-docs-ja/docs/learn/typescript/)を参照してください。
3. **Rust**: 決定論的なゲームやシミュレーション、コーデック、および Rust クレートを必要とする処理。[ゲームを書く](/exact-docs-ja/docs/learn/games/)を参照してください。
4. **モジュール**: 上位のどのレイヤーからも到達できないプラットフォーム API。`app.json` の `packages` に `@exact/*` パッケージまたは独自の `local/<name>` モジュールを、必要な `grants` とともに記載します。[アプリ固有のモジュールを構築する](/exact-docs-ja/docs/modules/)を参照してください。

## 言語仕様の参照

`contract vocab` を実行すると、[Contract ルックアップカード](/exact-docs-ja/docs/agents/contract-card/)（すべての関数、タグ、パート、テストステップ、セッションコマンド、および短いハウツー）を一度に出力できます。特定の関数、タグ、スタイル、またはレシピを調べるには `contract vocab <name>` を、すべての表を表示するには `contract vocab --all` を実行してください。チェックアウトからは `cargo run --locked -p contract -- vocab` として実行できます。

## アプリの操作

`exact open` はカレントディレクトリの `app.contract` に対するセッションを開始し、`.exact/` 配下に保持します。それ以降のすべてのコマンドは同じセッションに接続します。特定のホストを操作する場合はターゲットの前にホスト名（`web` または `ios`）を指定し、セッション自身のエンジンを使用する場合は省略します。[テストガイドのカウンター](/exact-docs-ja/docs/learn/testing/#write-a-test)の例では次のように操作します。

```sh
exact open /
exact press increment
exact show count
exact checkpoint
exact why count
exact close
```

- **操作する:** [`press`](/exact-docs-ja/docs/reference/cli/drive-a-session/#press)、[`type`](/exact-docs-ja/docs/reference/cli/drive-a-session/#type)、[`back`](/exact-docs-ja/docs/reference/cli/drive-a-session/#back)、[`scroll`](/exact-docs-ja/docs/reference/cli/drive-a-session/#scroll)、および [`clock`](/exact-docs-ja/docs/reference/cli/drive-a-session/#clock) でアプリを進行させ、各ターンで発行されたリクエストを報告します。
- **読み取る:** [`show`](/exact-docs-ja/docs/reference/cli/drive-a-session/#show) は画面またはノードのテキストを出力し、[`style`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#style) はスタイル値を出力し、[`wait`](/exact-docs-ja/docs/reference/cli/drive-a-session/#wait) はノードにテキストが表示されるか、状態（state）が成立するまでブロックします。
- **ネットワークに応答する:** [`requests`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#requests) はアプリが待機中のリクエストを一覧表示し、[`answer`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#answer) はボディファイルまたは失敗でリクエストに応答します。
- **説明する:** [`why`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#why) は状態（state）、ノード、リクエスト、またはスタイルを設定したターンとソース行を示します。[`record`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#record) は各ターンの処理内容を出力し、[`inspect`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#inspect)、[`provenance`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#provenance)、および [`lookup`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#lookup) はノードをソースコードに対応付けます。
- **チェックポイントに戻る:** [`checkpoint`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#checkpoint) はセッションの現在位置を出力し、[`reopen`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#reopen) は新しいエンジンを以前のチェックポイントまでリプレイします。

セッションは最初の `open` 時にコンパイルしたアプリを保持します。ソースを編集した後は、`exact close` を実行して再度開いてください。

## テストと検証

テストは `app.test.contract` に記述し、`exact test` で実行します。`exact verify` はアプリの画面、URL、およびリクエストを自動的に巡回して検証します。[アプリのテストと検証](/exact-docs-ja/docs/learn/testing/)を参照してください。

変更を完了として報告する前に、`exact check` でエラーが出ないこと、`exact test` で失敗が 0 件であること、そして `exact verify` が `verified (hostless)` を報告するか、またはすべての未確認項目が説明されていることを確認してください。その後、アプリを出荷先の各ホスト上で実行します。`exact dev` は Web、iOS、macOS、および Linux 上でアプリを提供します。

## MCP 経由での Contract チェック

`exact-agent-mcp` は、コンパイラを使用して Contract ファイルの型チェックを行うローカル MCP サーバです。チェックアウトからビルドするには次のようにします。

```sh
cargo build --locked -p exact-agent-mcp
```

アプリのディレクトリに対してこれを実行する stdio サーバを MCP クライアントに追加します。

```json
{
  "command": "/path/to/exact/target/debug/exact-agent-mcp",
  "args": ["dev-preflight", "/path/to/my-app"]
}
```

以下の 3 つの読み取り専用ツールを提供します。

- `check` はアプリのディレクトリ内のファイル（デフォルトは `app.contract`）を型チェックし、その診断（diagnostic）を返します。
- `check_source` はファイルに書き込むことなく、指定されたパスの未保存ソースを型チェックします。
- `list_contract_files` はディレクトリ内の `.contract` ファイルを一覧表示します（デフォルトは 64 件、最大 128 件）。

そのディレクトリ外のファイルや 16,384 バイトを超えるソースは読み取らず、1 セッションで応答するツール呼び出しは最大 1,024 回です。`exact-agent-mcp manifest <app-dir>` は、アプリが公開するルート、クエリパラメータ（`query_params`）、シェイプ、および宣言された `tools` を JSON として出力します。

このサーバはお使いのマシン上で動作します。ドキュメントサイト独自のサーバである `https://exact.expo.dev/mcp` は、`search_docs`、`get_page_markdown`、および `get_site_overview` を使ってこれらのガイドを検索します。

## Markdown ページ

ページ URL に `.md` を追加するか、Markdown を直接リクエストしてください。

```sh
curl -fsSL -H 'Accept: text/markdown' https://exact.expo.dev/docs/start
```

## llms.txt

[ガイドインデックス](https://exact.expo.dev/llms.txt) は最新の Markdown ページにリンクしています。トピック別にガイドを探す際にご利用ください。

## sitemap.md

[サイトマップ](https://exact.expo.dev/sitemap.md) には、概要、更新日、および前提条件が含まれています。

## ターミナルでの参照

[CLI をビルド](/exact-docs-ja/docs/start/)した後、チェックアウト内で `target/debug/exact help` を実行します。ビルドオプションを確認するには `exact help build`、スキーマを確認するには `exact ops build --json`、エラーを調べるには `exact explain` に続けて診断（diagnostic）ID を指定してください。

## フィードバック

メモを記録する前に `exact feedback status` を確認し、ユーザーの設定を尊重してください。送信する前に `exact feedback preview` でメモをローカルで確認し、ユーザーに許可を求めてください。詳しくは[コマンドリファレンス](/exact-docs-ja/docs/reference/cli/help-and-feedback/#feedback)を参照してください。
