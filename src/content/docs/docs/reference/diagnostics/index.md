---
title: "診断（diagnostic）リファレンス"
description: "診断（diagnostic）ID からエラーを検索し、失敗例と修正例を比較します。"
---
`diag/tables/diagnostics.toml` と `diag/fixtures/` から自動生成されているため、直接編集しないでください。`exact explain <id>` でも同じエントリが出力されます。`type-unknown-name` などの Contract コンパイラ ID は[コンパイラ診断（diagnostic）リファレンス](/exact-docs-ja/docs/reference/compiler-diagnostics/)に、静的 Web ビルドの `web.*` ID は[Web ビルドリファレンス](/exact-docs-ja/docs/reference/web/#refusals)に掲載されています。

ID のプレフィックスからセクションを選択してください。

- [コマンドライン](/exact-docs-ja/docs/reference/diagnostics/command-line/): `cli.*`、`explain.*`、`governs.*`、`feedback.*`
- [コンパイラ](/exact-docs-ja/docs/reference/diagnostics/compiler/): `analyze-*`、`lower-*`、`forma.*`
- [チェックと修正](/exact-docs-ja/docs/reference/diagnostics/checks-and-fixes/): `check.*`、`fmt.*`、`fix.*`、`verify.*`
- [セッション](/exact-docs-ja/docs/reference/diagnostics/sessions/): `session.*`
- [Studio ボード](/exact-docs-ja/docs/reference/diagnostics/studio-boards/): `studio.*`
- [開発と配信](/exact-docs-ja/docs/reference/diagnostics/development-and-delivery/): `dev.*`、`build.*`、`push.*`
