# Exact ドキュメント（非公式日本語訳）

[expo/exact](https://github.com/expo/exact) 公式ドキュメント（[exact.expo.dev/docs](https://exact.expo.dev/docs)）の非公式日本語訳サイトです。

- **公開サイト** https://kazutoyo.github.io/exact-docs-ja/
- **原文ドキュメント** https://exact.expo.dev/docs

## このサイトについて

- AI（LLM）を用いて公式ドキュメントの更新差分を継続的に日本語訳しています。
- 翻訳の誤りや古い記述が含まれる場合があります。正確な仕様は各ページ上部のリンクから公式ドキュメント（英語）を参照してください。
- 誤訳や用語の修正提案は、Issue または [glossary.json](./glossary.json) / [cache/ja.json](./cache/ja.json) への Pull Request で受け付けています。

## 構成

- **静的サイト生成** Astro Starlight（Pagefind による日本語全文検索、Contract / Forma の Shiki シンタックスハイライト）
- **差分翻訳キャッシュ** Markdown のコードブロックを除外し、本文の段落単位で SHA-256 ハッシュをキーに [cache/ja.json](./cache/ja.json) で管理
- **同期スクリプト** `https://exact.expo.dev/llms.txt` と各 `.md` から変更された段落だけを検出し、予算上限（`DAILY_BUDGET_JPY`）付きで翻訳・再生成

## ローカル開発

Node.js 22.6 以上が必要です。

```bash
npm install
npm test
npm run dev       # ローカルプレビュー
npm run build     # 静的ビルド（dist/）
```

公式との差分確認と同期スクリプトの実行例:

```bash
npm run sync:dry-run                                        # 差分と見積もり確認のみ
GEMINI_API_KEY=... DAILY_BUDGET_JPY=10 npm run sync:gemini  # Gemini API で差分翻訳
npm run sync:prepare && npm run sync:apply                  # バッチ出力・取り込み
```

## ライセンス

原文ドキュメントおよび本リポジトリは [MIT License](./LICENSE) のもとで公開されています。原文の著作権は `650 Industries, Inc. (Expo)` に帰属します。本サイトは Expo による公式プロジェクトではありません。
