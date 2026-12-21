---
title: "Exact ドキュメント"
description: "Web、iOS、Android 向けのアプリを Exact で構築します。動作するサンプルから始めて、データ、インタラクション、ネイティブ機能を追加していきましょう。"
---
まずは [Hello](/exact-docs-ja/docs/start/) または [ウェブサイトを構築する](/exact-docs-ja/docs/start-site/) から始めましょう。既存の Exact 2 チェックアウトがある場合は、[移行ガイド](/exact-docs-ja/docs/migrate/)をお読みください。

## Exact アプリの仕組み

### エージェントネイティブ

CLI を使ってビューを検査し、そのソースを特定して、ボタンを押したときに何が起きるかを検証できます。

### 速度最優先

静的ページは HTML と CSS だけで配信できます。Web コンパイラはページが必要とする分だけ JavaScript を追加します。

### プラットフォームネイティブ

ビューには Contract、アプリケーションロジックには TypeScript、プラットフォーム機能にはネイティブモジュールを使用します。

## Exact のセットアップ

このプロンプトをコーディングエージェントに渡して Hello サンプルをビルドし、結果を確認します。

```text title="Run Hello with Exact"
Help me run the Exact Hello example on the web. Read https://exact.expo.dev/docs/start.md first.

Use a fresh clone of https://github.com/expo/exact.git or a clean Exact 3 checkout. Keep any Exact 2 checkout and local changes intact.

Check the pinned tool versions and ask before installing any missing tools.

Build apps/hello in a new output directory, open the page and confirm it says “Hello world”. Show me the URL or file path and the source file I can edit.
```

## ドキュメントを探す

- [最初のアプリを実行する](/exact-docs-ja/docs/start/): exact コマンドをインストールし、Hello からアプリを作成して、お使いのコンピューターでビルド可能な各プラットフォーム上で実行します。
- [ウェブサイトを構築する](/exact-docs-ja/docs/start-site/): ページを作成し、ルートを定義して、ウェブサイトのどの部分に JavaScript が必要かを選択します。
- [Contract を学ぶ](/exact-docs-ja/docs/learn/contract-for-humans/): 最初のコンポーネントからルート、データ、タイマーまで、Exact アプリの言語を学びます。
- [ゲームを作成する](/exact-docs-ja/docs/learn/games/): Rust ゲームを作成し、1 ティックずつシミュレーションして動作を検証します。
- [モジュールを構築する](/exact-docs-ja/docs/modules/): Contract でインターフェースを定義し、各ホストに実装します。
- [CLI リファレンス](/exact-docs-ja/docs/reference/cli/): Exact のコマンド、引数、終了コード、JSON の結果を確認します。

## AI エージェント向け

コーディングエージェントにこれらのドキュメントを渡すか、任意のページを Markdown として読み込ませてください。[すべてのエージェント向けリソースを見る](/exact-docs-ja/docs/agents/)。

- [スタートプロンプト](/exact-docs-ja/docs/agents/#start-prompt): 最初に読むべき 1 つのファイルです。
- [Markdown ページ](/exact-docs-ja/docs/agents/#markdown-pages): 任意のページ URL に .md を追加します。
- [llms.txt](/exact-docs-ja/docs/agents/#llmstxt): 全ページをまとめた 1 つのインデックスです。
- [sitemap.md](/exact-docs-ja/docs/agents/#sitemapmd): 種類と前提条件付きのページ一覧です。
- [ターミナルでの参照](/exact-docs-ja/docs/agents/#terminal-lookups): コマンドのヘルプと診断（diagnostic）です。
- [フィードバック](/exact-docs-ja/docs/agents/#feedback): ローカルに問題を記録します。
