---
title: "アプリマニフェストとグラント（grant）リファレンス"
description: "app.json のすべてのトップレベルキー、モジュールが必要とするケーパビリティ（capability）、およびデータモジュールが宣言するグラント（grant）行を参照します。"
---
`app.json` は `app.contract` の隣に配置します。アプリの識別情報、パッケージ、およびプラットフォーム設定を記述します。必須のトップレベルキーは `app`（`id` と `name` を含む）のみです。`tools/browser/app.schema.json` に照らして不明なキーやその他のエラーを検出するには、`exact check` を実行してください。

このスキーマは、単一のホストがサポートする範囲よりも多くの項目をカバーしています。たとえば `exact check ios` や `exact check web` を実行して、そのホストのパッケージ、グラント（grant）、および設定を検証してください。

- `app.json` の `grants` 配列に、`clipboard.write` などの[モジュールケーパビリティ](/exact-docs-ja/docs/reference/app-json/module-capabilities/)を列挙します。
- ホストが要求する場合は、データモジュール内で `clock` などの[グラント行](/exact-docs-ja/docs/reference/app-json/grant-lines/)を宣言します。

```json
{
  "app": { "id": "com.example.sample", "name": "Sample" },
  "host": {
    "ios": { "bundleId": "com.example.sample-ios" },
    "android": { "applicationId": "com.example.sample_android" }
  },
  "name": "Sample",
  "start_url": "/",
  "icons": [{ "src": "assets/icon-1024.png", "purpose": "any maskable" }],
  "grants": ["clipboard.write"]
}
```

マニフェストまたはグラント（grant）を変更した後は、各ターゲットをリビルドしてください。iOS デバイス向けには `exact build ios --unsigned` を、静的サイト向けには `exact --static-web build . --out dist` を実行します。
