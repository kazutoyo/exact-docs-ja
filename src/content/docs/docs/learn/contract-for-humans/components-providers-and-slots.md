---
title: "コンポーネント、プロバイダー、スロット"
description: "型付き props やアクション props を持つ子コンポーネント、行ごとの状態（state）、provide と inject による下位への値の受け渡し、slot を使ったレイアウトを説明します。"
---
別のコンポーネントから利用されるコンポーネントを子コンポーネントと呼びます。パラメーター（props）はコンポーネント名の後に記述し、利用側では名前付きで渡します。パラメーターにはデフォルト値を設定できます。`action(T)` 型のパラメーターを使うと、子コンポーネントから親のアクションを呼び出せます。

```contract
type Contact = {
  id: string,
  name: string,
  starred: bool,
}

component App:
  state contacts: Contact[64] = [
    Contact(id="1", name="Home", starred=false),
    Contact(id="2", name="Work", starred=true),
  ]
  action star(id: string):
    contacts = contacts.map(c => c.id == id ? c with { starred: !c.starred } : c)
  view:
    column(gap=8, padding=16):
      for c in contacts key=c.id:
        ContactRow(contact=c, toggle=star)

component ContactRow(contact: Contact, toggle: action(string), compact: bool = false):
  state expanded = false
  action flip:
    expanded = !expanded
  view:
    column(gap=4):
      row(gap=8):
        text(contact.name)
        button(contact.starred ? "Unstar" : "Star", press=toggle(contact.id))
        button(expanded ? "Less" : "More", press=flip)
      if expanded && !compact:
        text(`ID ${contact.id}`)
```

- コンポーネント内の `props:` ブロックは、同じパラメーターの別の記述方法です。
- 子コンポーネントは独自の `state`、`derive`、`action` を持つことができます。`for` の配下では各行がそれぞれ独自のコピーを持ち、リストの並び順が変わっても行のキーとともに保持され、行が削除されると破棄されます。

## provide と inject

`provide` を使うと、利用箇所ごとに prop を渡さなくても、提供するコンポーネントのビュー内にあるすべてのコンポーネントから値を参照できるようになります。コンポーネントは `inject` と型を指定してその値を読み取ります。最も近い親の提供元が優先されます。

```contract
component App:
  state dense = true
  provide:
    dense
  view:
    column:
      Label(text="First")
      Label(text="Second")

component Label(text: string):
  inject:
    dense: bool
  view:
    text(text, padding=(dense ? 4 : 12))
```

ここの `dense` のように名前だけを指定すると、その名前の値が提供されます。`name = expr` は計算された値を提供し、アクションも同様に提供できます。

## スロット

`slot` を宣言したコンポーネントは、呼び出し元の配下にインデントされた要素を受け取り、ビュー内で `children` と書かれた場所にそれらを表示します。レイアウトを一度だけ記述し、各画面で中身を埋めることができます。

```contract
component App:
  view:
    column(gap=16):
      Section(title="Today"):
        text("Two meetings")
      Section(title="Tomorrow"):
        text("Nothing planned")

component Section(title: string):
  slot
  view:
    column(gap=8):
      text(title, font-weight=700)
      children
```
