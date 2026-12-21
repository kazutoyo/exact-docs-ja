---
title: "ルートとオーバーレイ"
description: "routes による画面の宣言、outlet での描画、push・back・go による遷移、古いパスのリダイレクト、およびシート・アラート・メニューの表示方法を説明します。"
---
ユーザーが移動する各画面はルートです。`routes` は各画面に名前とパスを割り当て、宣言したルーター値（ここでは `nav`）がアプリのナビゲーション状態（state）になります。ルートにより、Web では「戻る」ボタンと画面ごとの URL が、iOS ではナビゲーションバー、戻るボタン、エッジスワイプが、macOS ではツールバーの戻るナビゲーションが、Android では予測型「戻る」が提供されます。

```contract
routes nav:
  recipes "/" Recipes:
    recipe "/recipes/:name" Recipe
  redirect "/r/:name" -> recipe status = 301
  notfound render=build

component App:
  action follow(url: string):
    nav = go(nav, url)
  view:
    main(navigationKey=`${top(nav).id}`, navigate=follow, width="100%", height="100%"):
      outlet

component Recipes:
  action open(name: string):
    nav = push(nav, path("recipe", name))
  view:
    column(gap=8, padding=16):
      text("Recipes", role="heading", aria-level=1)
      for n in ["Pancakes", "Ramen"] key=n:
        button(n, press=open(n))

component Recipe(name: string):
  view:
    column(padding=16):
      text(name, role="heading", aria-level=2)
```

- ルートの行は、名前、パス、およびそれを描画するコンポーネントで構成されます。別のルートの下にインデントされたルートは、その上にプッシュされます。パス内の `:name` はパラメーターであり、ルートのコンポーネントが同じ名前の prop として受け取ります。
- ルートのビュー内にある `outlet` は、現在の画面スタックを描画します。
- `redirect "/old" -> route` は古いパスを指定したルートへ転送します。`status = 301` を指定しない限り `302` になります。
- `notfound` は、どのルートにも一致しないパス用の画面です（`notfound render=build MyNotFound` でカスタムコンポーネントを使用します。`notfound` を省略すると、コンパイラが「Page not found」画面を追加します）。Web では、`notfound` 行に `render=build` が必要です。
- ルートに `render=build` を指定すると、Web で静的 HTML ページとして事前レンダリングされます（`pages=` については、[リソースとミューテーション](/exact-docs-ja/docs/learn/contract-for-humans/resources-and-mutations/)を参照してください）。

## 画面間の移動

ルーターは 1 つの値です。アクションは `nav` に新しいルーターを代入することで別の画面へ移動します。

| 関数 | 結果 |
| --- | --- |
| `push(nav, location)` | その URL がすでに先頭にない限り、画面を追加します。 |
| `back(nav)` | 下に別の画面がある場合、先頭の画面を削除します。 |
| `replace(nav, location)` | ID を維持したまま先頭の画面を変更します。トップ階層（root）では、location がトップ階層のルートと一致している必要があります。 |
| `reset(nav, location)` | スタック全体を `location` へ至る画面群で置き換えます。 |
| `go(nav, location)` | 開いている画面へ移動するか、なければ新しくプッシュします。リンクと `navigate` にはこれを使用します。 |
| `open(nav, location)` | そのルートを宣言しているタブ内で `location` を開きます。 |
| `select(nav, tab)` | タブを表示します。 |

`path("recipe", name)` は、ルート名とそのパラメーターから location を組み立てます。現在の画面を読み取るには、`top(nav)`（その `name`、`url`、`id`、`params`）、`stack(nav)`、`depth(nav)`、クエリ値を取得する `searchParam(entry, "q")`、`#` 以降のテキストを取得する `fragment(entry)` を使用します。`tab name "/path"` 行ではそれぞれ独自の画面スタックを持つタブを宣言します。各ホストが期待するレイアウトを確認するには、`contract vocab screen` および `contract vocab tabs` を実行してください。

## シート、アラート、メニュー

- 画面の上に表示する「保存」と「キャンセル」付きのフォームは、`navigationPresentation="modal"` を指定したルートです。iOS、macOS、Android ではネイティブシートとして開き、Web では Escape キーで閉じられ背後の画面が操作不可になるモーダルオーバーレイとして開きます。完全なシートの例は `contract vocab modal` を実行して確認してください。
- ボタン付きの確認ダイアログは `dialog role="alertdialog"` です。アクション内で `showModal(id)` を使うか、ボタンに `commandfor="id"` と `command="show-modal"` を指定して開きます。`commandfor="id"` と `command="close"` を指定したボタンで閉じます。
- メニューはボタンを並べた `column popover="auto" role="menu"` で、ボタンの `popovertarget` から開きます。通常メニューと長押しメニューについては `contract vocab menu` を実行してください。

```contract
component App:
  state items: string[16] = ["Milk", "Eggs"]
  state aimed = ""
  action ask(item: string):
    aimed = item
    showModal("remove")
  action remove:
    items = items.filter(i => i != aimed)
  view:
    column(gap=8, padding=16):
      for i in items key=i:
        button(`Delete ${i}`, press=ask(i), destructive=true)
      dialog#remove(role="alertdialog", aria-label=`Delete ${aimed}?`):
        text("This can’t be undone.")
        button("Delete", press=remove, destructive=true, commandfor="remove", command="close")
        button("Cancel", commandfor="remove", command="close")
```

`tag#id` は要素に `id` を付与するため、`dialog#remove` は `dialog(id="remove", ...)` と同じ意味になります。`destructive=true` は何かを削除するボタンであることを示します。
