---
title: "コンパイラ診断（diagnostic）リファレンス"
description: "Contract コンパイラのエラーを ID から検索し、コンパイラがそのエラーで拒否するプログラム例を確認します。"
---
`[type-unknown-name] unknown name` のような [`check.finding`](/exact-docs-ja/docs/reference/diagnostics/checks-and-fixes/#checkfinding) メッセージの場合は、角括弧内の ID を参照してください。`contract build app.contract --json` の出力では `id` フィールドを確認してください。`analyze-read-after-assign` のように `exact check` が ID を直接報告する場合は、[診断（diagnostic）リファレンス](/exact-docs-ja/docs/reference/diagnostics/compiler/) を参照してください。

このリファレンスは `contract/corpus/rejects.txt` から生成されています。各エントリには、その ID の最初の例と、ソーステキストのコンパイルまたはファーストフレームのベイク時に出力されたレポートが表示されます。レポートには、利用可能な場合に行番号と列番号が含まれます。

ID のプレフィックスからセクションを選択してください。

- [構文](/exact-docs-ja/docs/reference/compiler-diagnostics/syntax/): `syntax-*`
- [型](/exact-docs-ja/docs/reference/compiler-diagnostics/types/): `type-*`
- [解析](/exact-docs-ja/docs/reference/compiler-diagnostics/analysis/): `analyze-*`
- [ルート](/exact-docs-ja/docs/reference/compiler-diagnostics/routes/): `route-*`
- [ローワリング](/exact-docs-ja/docs/reference/compiler-diagnostics/lowering/): `lower-*`
- [インポートとブロック](/exact-docs-ja/docs/reference/compiler-diagnostics/imports-and-blocks/): `contract-*`
- [ファーストフレーム](/exact-docs-ja/docs/reference/compiler-diagnostics/first-frame/): `bake-*`
