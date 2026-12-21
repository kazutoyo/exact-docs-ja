---
title: "値と型"
description: "レコードの宣言と更新、列挙型（enum）ケースへの値の保持、欠損値に対するフォールバックの選択、リスト長の制限定義を扱います。"
---
基本型は `number`、`string`、`bool` です。数値は JavaScript と同様に 64 ビット浮動小数点数です。レコード、列挙型（enum）、オプション型（option）、リストはこれらの型から構築されます。

## レコード

`type` はレコードとそのフィールドを宣言します。レコードを構築するには、その型を名前付きで各フィールドの値を渡して呼び出します。`with { ... }` はレコードをコピーし、指定されたフィールドを置き換えます。

```contract
type Ticket = {
  id: string,
  title: string,
  points: number,
  done: bool,
}

component App:
  state ticket = Ticket(id="t1", title="Fix login", points=3, done=false)
  derive closed = ticket with { done: true }
  derive changed = closed != ticket
  view:
    column(gap=8):
      text(ticket.title)
      text(changed ? "Closing changes it" : "Already closed")
```

2 つのレコードは、すべてのフィールドが等しいときに等価とみなされます。最後のフィールドの後ろの末尾カンマは省略可能です。この例では、`exact check web` はフィールドの読み取りとレコード更新を拒否します（`web.static-required`）。

## 列挙型（enum）

`enum` は、固定されたケースの集合のうちのいずれか 1 つとなる値を宣言します。ケースは値を持つことができます。ケースは `Name.Case` のように記述し、ケースの値は順番に渡します。

```contract
enum Filter = All | Open | Done

enum Draft = Clean | Editing(text: string)

component App:
  state filter = Filter.Open
  state draft = Draft.Clean
  action edit(text: string):
    draft = Draft.Editing(text)
  action show(f: Filter):
    filter = f
  view:
    column(gap=8):
      match draft:
        Clean:
          text("Saved")
        Editing(text):
          text(text)
      input(input=edit, aria-label="Note")
      button("Show done", press=show(Filter.Done))
```

`match` はケースとそのケースが保持する値を読み取ります。式としての `match` の使い方については、[式と関数](/exact-docs-ja/docs/learn/contract-for-humans/expressions-and-functions/)を参照してください。

## オプション型（option）

`T?` は型 `T` の値、または値がないことを表します。`none` は値なし、`some(x)` は値 `x` です。オプションの値を読み取るには、`none` に対するフォールバックを指定する `??` または `match` を使用します。

```contract
type Person = {
  name: string,
  nickname: string?,
}

component App:
  state person = Person(name="Guest", nickname=none)
  derive called = person.nickname ?? person.name
  action nick(text: string):
    person = person with { nickname: some(text) }
  view:
    column(gap=8):
      text(`Hello, ${called}`)
      input(input=nick, aria-label="Nickname")
```

`x?.f` はオプショナルなレコードのフィールド `f` を読み取ってオプションを返すため、`items.find(i => i.done)?.title ?? "None"` は完了した項目が存在する場合にそのタイトルを読み取ります。`?.` で読み取るフィールド自体はオプション型であってはなりません。オプショナルなレコードのオプショナルなフィールドを読み取るには `match` を使用してください。

## リスト

`T[]` は `T` のリストです。`T[N]` は最大 `N` 個の項目を持つリストであり、コンパイラはそのリストに対する処理量の上限を定めるためにこれを使用します（[評価制限](/exact-docs-ja/docs/learn/contract-for-humans/state-derives-and-actions/#evaluation-limits)を参照）。Contract には `xs[i]` がありません。`xs.at(i)` がオプションを返し、`xs.at(-1)` が最後の項目を返します。リストは値であるため、メソッドは常に新しいリストを返し、元のリストを変更することはありません。
