---
title: "ビューと繰り返しコンテンツ"
description: "ビュー内の条件分岐、キー付きループと空ブロック、イベントからアクションに渡される値、名前付きスタイル、仮想化リストについて説明します。"
---
ルートコンポーネントの `view` には要素を 1 つだけ配置できます（`lower-one-root`）。複数の要素を並べる場合は、`column`（上から下）または `row`（横並び）の中に入れてください。

## 条件分岐とループ

- `if`、`elif`、`else` はいずれか 1 つの分岐を表示します。
- `for x in xs key=k` は各項目に対してブロックを繰り返します。キーによって各項目が識別されるため、リストの並び順が変わっても行は独自の状態（state）を保持します。ループの後の `empty:` ブロックは、リストに項目がない場合に表示されます。
- ビュー内の `let` は、同じブロック内の後続行で使う値に名前を付けます。
- `match` は 1 つのケースに対応するブロックを表示します。

```contract
type Task = {
  id: string,
  title: string,
  done: bool,
}

component App:
  state tasks: Task[64] = [
    Task(id="a", title="Write tests", done=false),
    Task(id="b", title="Ship", done=true),
  ]
  action toggle(id: string, done: bool):
    tasks = tasks.map(t => t.id == id ? t with { done: done } : t)
  view:
    column(gap=12, padding=16):
      let open = tasks.filter(t => !t.done)
      text("Tasks", role="heading", aria-level=1)
      if open.length == 0:
        text("All done")
      elif open.length == 1:
        text("One task left")
      else:
        text(`${open.length} tasks left`)
      for t in tasks key=t.id:
        row(gap=8):
          input(type="checkbox", checked=t.done, change=toggle(t.id), aria-label=t.title)
          text(t.title)
      empty:
        text("No tasks yet")
```

iOS では、`exact check ios` が通常のチェックボックス（`input(type="checkbox", ...)`）を拒否します。iOS 向けにビルドする場合は、スイッチ（`input(type="checkbox", switch, ...)`）または `button(role="checkbox", aria-checked=...)` を使用してください。

## イベント

イベント属性には、ボタンの `press=save` や入力フィールドの `input=edit` のように呼び出すアクションを指定します。呼び出し時に記述した値が先頭に渡され、イベント自体の値がその後に続きます。上記の例では、`change=toggle(t.id)` はタスクの ID に続いてチェックボックスの新しい `checked` 値を渡して `toggle` を呼び出すため、`toggle` は `(id: string, done: bool)` を受け取ります。テキストフィールドは `string`、チェックボックスやスイッチは `bool`、レンジ入力は `number` を渡し、`press` と `submit` は何も渡しません。パラメーターが一致しない場合、コンパイラはイベントがどの引数を渡すかを表示します（`analyze-handler-arity`）。

[ホスト間のインタラクション](/exact-docs-ja/docs/learn/interactions/)では、各ホストが描画するコントロールと送信するイベントを一覧にしています。

## スタイル

要素には、`padding=12` や `font-weight=700` のように CSS 名の属性としてスタイルプロパティを指定します。`style` はファイルの先頭で名前付きのプロパティセットを宣言し、`style=[...]` はその 1 つ以上を適用します。要素に直接書いたプロパティは、スタイルから適用された同じプロパティを上書きします。

```contract
style Card:
  padding=12
  border-radius=8
  background-color="-exact-secondary-background"

style Faded = Card with:
  opacity=0.6

style tone(urgent: bool):
  color=(urgent ? "-exact-system-red" : "-exact-label")

component App:
  state urgent = true
  view:
    column(gap=8, padding=16):
      column(style=[Card]):
        text("Due today", style=[tone(urgent)])
      column(style=[Faded]):
        text("Done yesterday")
```

- `style B = A with:` は `A` をベースにしてプロパティを追加または置換します。
- `tone(urgent: bool)` のようなパラメーター付きのスタイルは、値を計算して適用します。
- `-exact-label`、`-exact-secondary-background`、`-exact-system-red` はカラーロールです。各ホストがライトモードとダークモードのそれぞれで、そのロールに応じた独自の色を描画します。固定の 16 進数カラーはダークモードでも色が変わらないため、コンパイラは警告を出します（`lower-colour-one-scheme`）。

[要素とスタイル](/exact-docs-ja/docs/reference/elements/)では、Web コンパイラが受け付けるタグ、属性、スタイルを一覧にしています。

## 長いリスト

`list virtualized=true` は表示領域内とその周辺の行を生成します。高さは `height`、`max-height`、または `flex` で制限してください（`lower-collection-unbounded`）。内部には `for` を 1 つだけ配置でき、それ以外の要素を並べることはできないため（`lower-collection-template`）、ヘッダーや読み込み中の行もリストの 1 項目として扱います。`estimated-item-height` は、行が描画される前の推定の高さをリストに伝えます。

スクロール先の末尾行が存在するよう、まずは 1 ページ分の行から開始します。ここでは `range(24)` で 0 から 23 までの数値を生成しています。末尾付近までスクロールすると、`reachend=more` が `more` を呼び出し、次の 24 個の数値（最大 1,000 行まで）を追加します。

```contract
component App:
  state rows: number[1000] = range(24)
  action more:
    rows = rows.concat(range(24).map(i => rows.length + i)).slice(0, 1000)
  view:
    list(virtualized=true, height=400, estimated-item-height=48, reachend=more):
      for r in rows key=r:
        row(height=48):
          text(`Row ${r}`)
```
