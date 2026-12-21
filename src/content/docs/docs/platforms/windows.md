---
title: "Windows 上でアプリを実行する"
description: "アプリをプランにコンパイルし、CPU ペインターによって描画される Win32 ウィンドウの Windows プレビューで開きます。"
---
Windows プレビューは、コンパイル済みの Contract プランをサイズ変更可能な 1 つの Win32 ウィンドウで開きます。他のプラットフォームと同じエンジンを使用し、Exact の CPU ペインターで描画します。`exact dev windows` や Windows パッケージはまだありません。アプリをプランにコンパイルしてから、`exact-windows` でそのプランを開いてください。

## ツールをインストールする

Windows x64 上で、[Git](https://git-scm.com)、[rustup](https://rustup.rs/)、[Bun](https://bun.com/)、および [Visual Studio C++ ビルドツール](https://visualstudio.microsoft.com/visual-cpp-build-tools/) をインストールしてください。[Exact のインストール](/exact-docs-ja/docs/start/#install-exact) に従ったあと、クローンから Contract コンパイラと Windows ランナーをインストールしてください。

```sh
cargo install --locked --path contract/cli
cargo install --locked --path host/windows
```

これにより、`exact` の隣に `contract` と `exact-windows` がインストールされます。`exact setup` は Windows を確認しません。

## アプリの実行

アプリディレクトリで `app.contract` を Windows 向けのプランにコンパイルし、開きます。

```sh
contract build app.contract --target windows -o app.plan
exact-windows app.plan
```

変更するたびにプランを再コンパイルしてください。プレビューはリロードされません。`/` 以外のルート（route）を開くには、`exact-windows app.plan /items/a` のようにプランの後ろにパスを渡してください。Alt+Left で前のルートに戻ります。

## プレビューで実行される内容

`exact-windows` はウィンドウを開く前に、条件分岐の内側にあるコントロールやまだ開かれていないルートも含めてプラン全体を検査します。プレビューに不足している機能を使用するプランは拒否され、その理由が表示されます。

- **動作する機能:** ビュー、テキスト、スクロールビュー、リスト、ボタンやその他のコントロール、ルート、およびナビゲーション履歴。テキストはビットマップフォントを使用します。
- **未対応の機能:** テキストフィールド、画像、TypeScript 関数、HTTP リクエスト、ホストコマンド、ネイティブモジュール、およびブラウザーや別ウィンドウを開くリンク。リポジトリの [Windows に関する注記](https://github.com/expo/exact/blob/main/host/windows/README.md)では、テキストフィールドを追加する別の forms ランナーについて説明しています。
- **データ:** アプリは状態（state）をメモリ内に保持します。ウィンドウを閉じると破棄されます。

DirectWrite テキスト、テキストサービス、UI Automation、GPU コンポジション、および署名済みアプリパッケージについては現在検証中です。Direct3D 12 は[ベータ版の対象外](/exact-docs-ja/docs/platforms/#not-in-the-beta)です。
