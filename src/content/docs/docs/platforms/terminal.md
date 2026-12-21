---
title: "ターミナル向けの開発とビルド"
description: "文字セルでビューを記述し、ライブリロードを使ってターミナル上で実行し、単一の実行可能ファイルをビルドします。"
---
ターミナルアプリは、文字セル内のテキストとしてビューを描画し、Exact 独自のランタイム上で TypeScript を実行します。`exact tui dev` はライブリロード付きで実行し、`exact tui build` は 1 つの実行可能ファイルにパッケージ化します。

## ランナーをインストールする

Mac または Linux コンピューターで [Exact のインストール](/exact-docs-ja/docs/start/#install-exact)の手順を実行した後、クローンからターミナルランナーをインストールします。

```sh
cargo install --locked --path host/tui-stub
```

これにより、`exact tui` が参照する `exact` と同じ場所に `exact-tui-build` と `exact-tui-stub` がインストールされます。`exact setup` はターミナルのチェックを行いません。

## ターミナルアプリを書く

ターミナルアプリには、専用の Contract ファイルである `terminal.contract` と、データ用の TypeScript ファイルである `app.ts` があります。サイズは文字セル単位で指定し、列には `ch`、行には `lh` を使用します。

```contract
component App:
  resource greeting = hello() as shape string
  view:
    column padding="1lh 2ch" border="1px solid" border-radius=1:
      text greeting
```

```ts
export function hello(): string {
  return "Hello from the terminal";
}
```

ターミナルが描画できるスタイルには限りがあります。ターミナルコンパイラは、それ以外のスタイルを次の ID で拒否します。

- `terminal-length`: `Nch`、`Nlh`、パーセンテージ、`auto`、または 0 以外の長さ指定。単位のない数値はピクセルを意味します。
- `terminal-refused`: `opacity`、`font-size`、`transform`、`box-shadow` など、ターミナルで描画できないスタイル。
- `terminal-tag`: `canvas`、`video`、`audio`、`iframe`、`svg`、`picture` など、ターミナルで表示できない要素。

## 実行してビルドする

```sh
exact tui dev terminal.contract app.ts
exact tui build terminal.contract app.ts -o my-app
./my-app
```

`exact tui dev` はターミナル画面を制御し、いずれかのファイルを保存するとその場でリロードして、`Reloaded gen 1` とリロードにかかった時間を表示します。デフォルトのフルスクリーンではなくプロンプトの下に描画してターミナルのスクロールバックを保持するには、`--mode inline` を指定します。終了するには Ctrl+C を押します。`exact tui build` は `-o` で指定したパスに 1 つの実行可能ファイルを出力します。

[live harness の例](https://github.com/expo/exact/tree/main/host/tui-stub/examples/tui-live-harness)は、より大きなターミナルアプリです。実行中に自身のファイルを編集し、`tui.hot.state` を使用してリロードをまたいで TypeScript の値を保持します。
