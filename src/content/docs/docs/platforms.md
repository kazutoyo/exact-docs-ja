---
title: "プラットフォームを選択する"
description: "Exact がビルド対象とする各プラットフォーム、それぞれに必要な要件、およびベータ版以降の対応予定を比較します。"
---
まずは Web 上で `exact dev` から始めてください。他のプラットフォームでも同じアプリディレクトリをそのまま使えます。ターミナルは `terminal.contract` に独自のビューを持ちます。各ガイドでは、プラットフォームに必要なツール、作業中のアプリ実行方法、ビルド方法を説明しています。

| プラットフォーム | ビルド環境 | 作業中の実行方法 | ステータス |
| --- | --- | --- | --- |
| [Web](/exact-docs-ja/docs/start-site/) | 任意のコンピューター | `exact dev web` | 最も成熟 |
| [iOS](/exact-docs-ja/docs/platforms/ios/) | Apple シリコン搭載 Mac と Xcode | `exact dev ios` | 最も成熟 |
| [macOS](/exact-docs-ja/docs/platforms/macos/) | Apple シリコン搭載 Mac と Xcode | `exact dev macos` | 最も成熟（積極開発中） |
| [Android](/exact-docs-ja/docs/platforms/android/) | Android SDK を備えた Mac または Linux コンピューター | 再ビルドして再インストール | 試用可能 |
| [Windows](/exact-docs-ja/docs/platforms/windows/) | Visual Studio C++ ビルドツールを備えた Windows x64 | `exact-windows app.plan` | 試用可能（プレビュー版） |
| [Terminal](/exact-docs-ja/docs/platforms/terminal/) | Mac または Linux コンピューター | `exact tui dev` | 試用可能 |
| [Linux](/exact-docs-ja/docs/platforms/linux/) | GTK 4 を備えた Linux x86-64 | `exact dev linux` | アルファ版 |

`exact setup` は Web、iOS、macOS、Linux、Android 向けの主なビルドツールを確認します。Windows とターミナルは確認対象外です。

## ツールなしでプラットフォームを確認する

リリース予定の各プラットフォームに対して `exact check` を実行してください。プラットフォーム SDK や実機がなくても、未対応の機能を検出できます。`app.ts` を含むアプリでは、macOS と Linux のチェックに [TypeScript ツール](/exact-docs-ja/docs/start/#typescript-tools) が引き続き必要です。

対象プラットフォーム上でもアプリを実際に試してください。[各ホストのコントロール](/exact-docs-ja/docs/reference/controls/) には、各プラットフォームが受け付けるコントロールと実際に描画するコントロールの一覧があります。たとえば、[Android](/exact-docs-ja/docs/platforms/android/#what-android-shows) はスイッチを受け付けますが、描画は行いません。

```sh
exact check web
exact check ios
exact check macos
exact check android
exact check linux
```

Windows とターミナルには `exact check` ホストがありません。`exact-windows` はウィンドウを開く前にプランを検証し、`exact tui build` はターミナルで描画できないスタイルを拒否します。

## ベータ版の対象外

ベータ版は Web、iOS、Android を対象としており、並行して macOS、Windows、Linux の開発も段階的に進めています。以下はベータ版以降まで対象外です。

- **watchOS と tvOS:** これらを受け付ける `exact` コマンドはありません。watchOS のカウンターと tvOS のスコアキーパーという 2 つの試験アプリが共有ランタイム上で動作しますが、これらのプラットフォーム向けのその他の作業は保留中です。
- **Direct3D 12:** ゲームは Metal、Vulkan、および Web 上の WebGPU で描画します。Windows プレビューでは Exact の CPU ペインターで描画します。
- **その他の Android コントロール:** 現在 Android で表示されるコントロールは [Android ガイド](/exact-docs-ja/docs/platforms/android/#what-android-shows) に一覧があります。残りのコントロールは実機スマートフォンでの計測に基づいて判断されます。
- **Windows パッケージ:** `exact build windows` はまだ Windows パッケージャーが存在しないため拒否されます。コンパイル済みプランを `exact-windows` で実行してください。

その他の延期事項については、[ベータ版のスコープ](https://github.com/expo/exact/blob/main/rules/DEFERRED.md) を参照してください。
