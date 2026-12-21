---
title: "式と関数"
description: "演算子、式としての match、fn で宣言する純粋関数、およびリストや文字列のメソッドとその Web 上での名称について説明します。"
---
## 演算子

| 種類 | 演算子 |
| --- | --- |
| 算術 | `+`, `-`, `*`, `/`, `%`, 単項 `-` |
| 比較 | `==`, `!=`, `<`, `<=`, `>`, `>=` |
| 論理 | `&&`, `\|\|`, `!` |
| 条件分岐 | `cond ? a : b` |
| オプション | `x ?? fallback`, `x?.field` |
| リソースまたはミューテーションのステータス | `x is Ok`, `x is Pending`, `x is Failed`, `x is Idle` |

`+` は文字列の連結にも使います。文字列は Web と同じく UTF-16 コード単位の順序で比較されます。

## match

`match` は enum や option のケース、あるいはリソースの状態（state）に応じて分岐します。文やビューノードとして書く場合、各ケースはブロックになります。式として書く場合は、中括弧内（`match s { case Small => "S", ... }`）またはインデントされたブロック（`match s:`）として記述できます。

```contract
enum Size = Small | Medium | Large

fn label(s: Size) -> string = match s {
  case Small => "S",
  case Medium => "M",
  case Large => "L",
}

component App:
  state size = Size.Medium
  view:
    text(label(size))
```

Web において、`exact check web` は現在この例を拒否します。`size` がスカラー以外の状態（state）値を保持しているためです（`web.static-required`）。

## 関数

`fn` はファイルの先頭で純粋関数を宣言します。パラメーターと戻り値には型があり、それ以外のものは読み取りません。1 行の本体は `=` の後に続きます。長い本体は `let` 行のブロックとなり、最終行が戻り値になります。

```contract
fn price(cents: number) -> string:
  let dollars = floor(cents / 100)
  let rest = cents % 100
  `$${dollars}.${rest < 10 ? "0" : ""}${rest}`

fn twice(n: number) -> number = n * 2

component App:
  state cents = 1250
  view:
    column:
      text(price(cents))
      text(price(twice(cents)))
```

この例では、`exact check web` が `price` 内の `floor` 呼び出しを拒否します（`web.static-required`）。

## リストと文字列

リストと文字列には `length` プロパティ（`xs.length`）と、Web と同じ名前のメソッド（`map`、`filter`、`find`、`some`、`every`、`concat`、`slice`、`join`、`includes`、`indexOf`、`at`、`isEmpty`、`toLowerCase`、`toUpperCase`、`startsWith`、`endsWith`、`trim`、`split`、`replaceAll`）があります。コールバックは `x => expr` と書きます。

```contract
type Item = {
  name: string,
  cents: number,
}

component App:
  state items: Item[64] = [
    Item(name="Milk", cents=349),
    Item(name="Bread", cents=1200),
  ]
  state query = ""
  derive shown = items.filter(i => i.name.toLowerCase().includes(query.toLowerCase()))
  derive cheap = items.some(i => i.cents < 500)
  derive names = items.map(i => i.name).join(", ")
  action search(text: string):
    query = text
  view:
    column(gap=8):
      input(value=query, input=search, aria-label="Search")
      for i in shown key=i.name:
        text(i.name)
      text(names)
      text(cheap ? "Something is under $5" : "Nothing is under $5")
```

Contract には `sort`、`reduce`、`pow`、`parseInt` がありません。`sortBy(xs, x => key)` はキーでソートし、`contract vocab <name>` は Contract にない名前の代わりに何を使えばよいかを教えてくれます。`contract vocab --all` はすべての関数を一覧表示します。
