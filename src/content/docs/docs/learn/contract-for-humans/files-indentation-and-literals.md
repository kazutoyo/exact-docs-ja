---
title: "ファイル、インデント、リテラル"
description: "Contract ファイルの構成（ブロックとインデント、コメント、要素の 2 通りの記述方法、リテラル値、インポート）を説明します。"
---
アプリは、`app.json` マニフェストと `app.contract` エントリファイルを含むフォルダです。`app.contract` 内の最初の `component` がアプリのルートになります。他のファイルに追加の宣言を配置し、エントリファイルから `use` でインポートします。アプリのチェックやビルドを行うための最小限の `app.json` は次のようになります。

```json app.json
{
  "name": "Demo",
  "app": {
    "id": "dev.exact.demo",
    "name": "Demo"
  }
}
```

## ブロックとインデント

`:` で終わる行はブロックを開始します。ブロック内の各行は、ヘッダー行よりスペース 2 つ分深くインデントします。コンポーネント、その中の `view`、`action`、`if`、`for`、および子要素を持つ要素はすべてブロックです。

```contract
component Greeting:
  state name = "World"
  view:
    column(gap=8, padding=16):
      text("Hello")
      text(name, font-weight=700)
```

- インデントにはスペースを使用します。タブは拒否されます（`syntax-tab-indent`）。
- `( )`、`[ ]`、`{ }` の内側ではインデントは関係ないため、長い属性リスト、レコード、`match` は複数行にまたがって記述できます。
- `+`、`-`、`*`、`/`、`&&`、`||`、`??`、`==`、`!=`、`<=`、`>=` で終わる行は、次の行へ継続します。
- `exact fmt --canonical app.contract` は、2 スペースのインデントとすべてのブロックヘッダー末尾の `:` という正規の表記にファイルを書き換えます。

## コメントと無効化された行

`//` は行末まで続くコメントを開始します。`/-` はその後に続く宣言、属性、またはビューのサブツリーを破棄するため、削除せずにビューの一部を一時的に無効化できます。

```contract
// The app's root component.
component App:
  view:
    column(gap=8):
      text("Shown")
      /- text("Not shown while you work on it")
```

## 要素と属性

要素はタグ、そのコンテンツ、および属性で構成されます。Contract では 2 通りの書き方がサポートされており、フォーマッタは記述された形式を維持します。

- 丸括弧を使う形式: `text("Hello", font-size=20)`。丸括弧内ではカンマで項目を区切ります。
- スペースを使う形式: `text "Hello" font-size=20`。

名前の付いていない最初の項目が要素のコンテンツになります（`text` や `button` のテキスト、`image` のソースなど）。その他の項目は `name=value` の形式で記述する属性です。値には `12`、`name`、`pending(items)`、`(dense ? 4 : 12)` などの任意の式を指定できます。丸括弧は省略可能ですが、長い値の終わりを明確にするのに役立ちます。

## リテラル

| リテラル | 例 |
| --- | --- |
| 数値 | `12`, `1.5`, `-40` |
| 長さまたは時間 | `14px`, `1.5rem`, `100%`, `300ms`, `2s`, `45deg` |
| 文字列 | `"Hello"` |
| テンプレート文字列 | `` `${count} items` `` |
| 真偽値 | `true`, `false` |
| 値なし | `none` |
| リスト | `["a", "b"]`, `[]` |

テンプレート文字列は、各 `${...}` 式の値をテキストに埋め込みます。

## インポート

ファイルでは、そのファイル内で宣言された名前とインポートされた名前のみを使用できます。`use` では、インポートする各名前とインポート元のファイルを指定します。

```contract parts.contract
type Station = {
  name: string,
  minutes: number,
}

component StationRow(station: Station):
  view:
    row(gap=8):
      text(station.name)
      text(`${station.minutes} min`)
```

```contract
use { Station, StationRow } from "./parts.contract"

component App:
  state stations = [
    Station(name="Palo Alto", minutes=4),
    Station(name="Menlo Park", minutes=9),
  ]
  view:
    column(gap=12, padding=16):
      for s in stations key=s.name:
        StationRow(station=s)
```

`use A, B from "./file.contract"` は、波括弧を省略した同じインポート構文です。ファイル内で使用するすべての名前をインポートする必要があります。たとえば、`Station` をインポートせずに構築しているファイルは拒否されます（`contract-use-missing`）。（`contract` バイナリの）`target/debug/contract fmt --uses app.contract` を実行すると、不足している名前を `use` 行に書き込んでくれます。
