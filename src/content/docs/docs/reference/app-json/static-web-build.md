---
title: "静的 Web ビルド"
description: "静的 Web ビルドを調整します（ルートの公開、プリレンダリングされるエントリー、ドロワー、設定、ショートカット）。"
---
`exact --static-web build` 用のスイッチです。ビルド自体については [Web リファレンス](/exact-docs-ja/docs/reference/web/) を参照してください。

| キー | 値 | 説明 |
|---|---|---|
| `web` | `{ url_states, snapshots }` | 静的 Web ビルドが公開する有限の URL 状態（state）とそのスナップショットです。[URL スナップショット](/exact-docs-ja/docs/reference/web/#url-snapshots)を参照してください。 |
| `web_host` | `patterns` または `exact-path` | ビルドを配信するホストがパターンでルーティングするか（`patterns`、デフォルト）、完全一致パスのみでルーティングするか（`exact-path`）を指定します。単一のクライアントシェルには `patterns` が必要です。 |
| `web_routes` | object | `client_shell` はすべてのクライアントルートに対して 1 つのドキュメントを公開します。`reserved_literals` を指定すると、タブ内を含め、リテラルパスが後続のキャプチャよりも優先されます。このオプションでは型付きパラメーター、リダイレクト、静的ページは使用できません。`preserve_query_order` はクエリキーの順序を保持します。`numbered_queries` には、`-1` のようなサフィックスも受け入れるキーを列挙します。 |
| `web_entries` | パスのリスト | `/` 以外に事前レンダリングするパスのリストです。 |
| `web_closure_limit` | 1〜4096 の整数 | ビルドがコールドドキュメントとして事前レンダリングする URL の最大数です。デフォルトは 512 です。 |
| `web_drawers` | object | 名前別の Canvas 2D ドロワーで、それぞれ `{ wasm, memory_pages }`（アプリ内の WebAssembly ファイルと、1〜65536 ページの固定メモリ）を指定します。 |
| `web_live_markdown` | boolean | 共有の Rust リーダーを使用して、変化する Markdown ドキュメントとキー付きのリソース行をレンダリングします。 |
| `web_mounted_references` | boolean | マウントされたアプリ内の一意のターゲットに対して動的 ID 参照を解決します。 |
| `web_previews` | `{ origin }` または `{ origins }` | サンドボックス化された Web プレビューの固定オリジンです。 |
| `web_settings` | `{ namespace, version, slots }` | 安定した同一オリジンのストレージキー配下に保持されるルート設定です。`namespace` のデフォルトは `app.id` です。 |
| `web_shortcuts` | `{ in_editors, repeat, when_hidden }` | 現在のドキュメントまたはモーダル内の表示されているボタンの `aria-keyshortcuts` を実行します。`in_editors` のコードはテキストフィールド内でも動作し、`repeat` のコードはキー長押し時に動作し、`when_hidden` には非表示中でもショートカットが機能するボタン名を指定します。 |
| `web_source_worker` | ワーカー名 | アプリソースを持つライブ Markdown リーダーが内部で動作する、`modules/web` 内のワーカーです。 |
| `web_styled_markdown` | boolean | 挿入された Markdown フィールドを、ソースオフセットとローカルな元に戻す（undo）機能付きのスタイル付きテキストとして描画します。 |
| `web_tooltips` | object | 手動ツールチップの表示方法です。`placement`（`above` または `below`）、遅延、`viewport_inset`、および閉じ方を指定します。 |
| `web_worlds` | object | Contract のキャンバスサーフェス名ごとの、アプリ内のビルド済みゲームディレクトリです。 |
