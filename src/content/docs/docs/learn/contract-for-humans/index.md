---
title: "Contract：人間向けガイド"
description: "Exact アプリの言語である Contract を、最初のコンポーネントからルート、データ、タイマー、翻訳テキストまで順を追って学びます。"
---
Contract は、Exact アプリの画面を記述するための言語です。`.contract` ファイルには、アプリが表示するデータ、保持する状態（state）、その状態を変更するアクション、そして各ホストが描画するビューを宣言します。コンパイラは実行前にファイル全体をチェックし、Web、iOS、Android などの各ホストは独自のコントロールを使ってビューを描画します。

このガイドでは、現在の構文である Contract Slate v1 を 1 トピックずつ解説します。各章の例は `main` ブランチのコンパイラでコンパイルできます。ファイルのコンパイル方法と、どのホストで実行できるかの確認方法については、[最初のコンポーネント](/exact-docs-ja/docs/learn/contract-for-humans/your-first-component/)を参照してください。

- [最初のコンポーネント](/exact-docs-ja/docs/learn/contract-for-humans/your-first-component/): カウンターの作成と実行方法。
- [ファイル、インデント、リテラル](/exact-docs-ja/docs/learn/contract-for-humans/files-indentation-and-literals/): ブロック、コメント、インポート、リテラル値。
- [値と型](/exact-docs-ja/docs/learn/contract-for-humans/values-and-types/): レコード、列挙型（enum）、オプション型（option）、リスト。
- [式と関数](/exact-docs-ja/docs/learn/contract-for-humans/expressions-and-functions/): 演算子、`match`、`fn`、リストメソッド。
- [状態（state）、派生値（derive）、アクション](/exact-docs-ja/docs/learn/contract-for-humans/state-derives-and-actions/): アクションが読み書きするものと、1 回の評価における制限。
- [ビューと繰り返しコンテンツ](/exact-docs-ja/docs/learn/contract-for-humans/views-and-repeated-content/): 要素、条件分岐、ループ、スタイル、イベント。
- [コンポーネント、プロバイダ、スロット](/exact-docs-ja/docs/learn/contract-for-humans/components-providers-and-slots/): props、`provide` と `inject`、`slot`。
- [ルートとオーバーレイ](/exact-docs-ja/docs/learn/contract-for-humans/routes-and-overlays/): 画面、戻る操作（Back）、リダイレクト、シート、アラート、メニュー。
- [リソースとミューテーション](/exact-docs-ja/docs/learn/contract-for-humans/resources-and-mutations/): HTTP ソース、レスポンス、ビルド時データ、コレクション。
- [時間とローカライゼーション](/exact-docs-ja/docs/learn/contract-for-humans/time-and-localization/): タイマー、日付、翻訳テキスト。

アーカイブされた Exact 2 ガイドでは古い構文が使われており、現在のコンパイラでは拒否されます。たとえば、トップレベルの `shape` 宣言（`syntax-legacy-shape`、代わりに `type` を使用）や `and`（`syntax-legacy-boolean-op`、代わりに `&&` を使用）は拒否されます。
