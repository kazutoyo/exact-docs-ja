---
title: "最初のコンポーネント"
description: "1つの状態（state）、1つのアクション、1つのビューを備えたカウンターを読み解き、ビルド、配信、コンパイラによるファイルチェックを行います。"
---
コンポーネントは、画面に何を表示し、入力にどう反応するかを記述します。[カウンターの例](https://github.com/expo/exact/tree/main/apps/web-fixture/counter)では、ボタンを押すたびに画面上の値に 1 が加算されます。

`apps/web-fixture/counter/counter.contract` を開きます。

```contract
component Counter:
  state count = 0
  action increment:
    count = count + 1
  view:
    column:
      text `${count}` testId="counter-value"
      button press=increment testId="counter-increment":
        text "Add one fold"
```

- `state` は、このコンポーネントのインスタンス用の数値を保持します。
- `action` は状態の変化を記述します。ボタンは押されるたびに `increment` を呼び出します。
- `view` はボタンの上に現在の数値を表示します。2 つのテスト ID により、ドライバ用の安定したコントロール名が付与されます。

## 試してみる

[CLI をビルド](/exact-docs-ja/docs/start/)したら、チェックアウトディレクトリから次のコマンドを実行します。

```sh
mkdir -p target/site
target/debug/exact --static-web build apps/web-fixture/counter --out target/site/counter --json > target/site/counter.json
bun web/serve/serve.mjs --publication target/site/counter
```

サーバー URL の末尾に `/counter` を付けて開きます。**Add one fold** を 2 回押すと、カウンターに **2** と表示されます。ルート URL には静的ページが表示されます。[app.contract](https://github.com/expo/exact/blob/main/apps/web-fixture/counter/app.contract) で 2 つのルートを比較してみてください。

## ホストなしでファイルをチェックする

`contract build` はファイルをコンパイルしてその診断（diagnostic）を出力します。チェックアウトのルートからコンパイラをビルドし、カウンターをチェックしてください。

```sh
cargo build --locked -p contract
target/debug/contract build apps/web-fixture/counter/counter.contract --json
```

空の配列（`[]`）は、エラーも警告もなくファイルがコンパイルされたことを意味します。各診断（diagnostic）には、`id` とルール名および修正方法を示すメッセージが含まれます。[診断リファレンス](/exact-docs-ja/docs/reference/diagnostics/)と `exact explain <id>` は、CLI の診断および主要なコンパイラ診断（`analyze-read-after-assign` や `lower-termination-bound` など）を網羅しています。`contract vocab <name>`（例: `contract vocab modal`）を実行すると、タグ、属性、関数、概念に関するコンパイラ自身の解説が表示されます（一部のカードではコロンなしの形式がまだ表示されます）。

## どのホストでファイルを実行できるかチェックする

`exact check <host> app.contract` は、`web`、`ios`、`android`、`macos`、または `linux` 向けにファイルをチェックします。カウンターとそのインポートを Web 向けにチェックするには、チェックアウトのルートからこのコマンドを実行します。

```sh
target/debug/exact check web apps/web-fixture/counter/app.contract
```

Web チェックはフォルダの `app.json` マニフェストも読み込みます（[ファイル、インデント、リテラル](/exact-docs-ja/docs/learn/contract-for-humans/files-indentation-and-literals/)を参照）。コンパイルに成功しても、特定のホストが拒否する機能を使用している場合があります。配信対象の各ホストごとにチェックを実行してください。

- Web ビルドは、[レコード更新](/exact-docs-ja/docs/learn/contract-for-humans/values-and-types/#records)や[価格関数](/exact-docs-ja/docs/learn/contract-for-humans/expressions-and-functions/#functions)内の `floor` 呼び出しなど、状態（state）を読み取る一部の式を拒否します（`web.static-required`）。
- iOS は通常のチェックボックス（`input(type="checkbox", ...)`）を拒否しますが、スイッチ（`input(type="checkbox", switch, ...)`）や `button(role="checkbox", aria-checked=...)` は受け付けます。
- 翻訳テキストを実行できるホストはまだありません（[翻訳テキスト](/exact-docs-ja/docs/learn/contract-for-humans/time-and-localization/#translated-text)を参照）。
