---
title: "ホストをまたぐインタラクション"
description: "フォーム、フォーカス、キー操作、ダイアログ、メニュー、スクロール、リスト、ドラッグ、ジェスチャーを各ホスト上で処理します。"
---
テキストフィールド、ボタン、ダイアログ、長いリストは、Web、iOS、Android、macOS、Linux で動作します。コントロールとイベントを確認するには `exact check <host> app.contract` を実行してください。一部のホストでは、イベントを受け入れるもののまだ送信しない場合があります。このガイドではそうしたケースを指摘しています。

[ブラウザーのインタラクション](/exact-docs-ja/docs/learn/browser-interactions/)では、ページのスクリプトが実行される前の入力や、ボタンのキーボードショートカット、ツールチップなど、Web 固有の機能について説明しています。

## フォームと制御された入力

コントロールは `value` や `checked` を通じて状態（state）を表示し、イベントのアクションがその状態（state）に新しい値を格納します。`input` は値が変化するたびに発火し、`change` はユーザーが選択肢を選ぶなどして値を確定したときに発火します。テキストフィールドで Enter キーを押すと `submit` が発火します（Contract には `form` 要素がありません）。

```contract
component Signup:
  state name = ""
  state plan = "free"
  state seats = 1
  state news = false
  state sent = ""
  action typeName(v: string):
    name = v
  action choosePlan(v: string):
    plan = v
  action chooseSeats(v: number):
    seats = v
  action toggleNews(v: bool):
    news = v
  action send:
    sent = name
  view:
    column gap=8:
      input value=name input=typeName submit=send aria-label="Name"
      select value=plan change=choosePlan aria-label="Plan":
        option "Free" value="free"
        option "Team" value="team"
      input type="range" min=1 max=20 value=seats input=chooseSeats aria-label="Seats"
      input type="checkbox" switch checked=news change=toggleNews aria-label="Email me news"
      button "Sign up" press=send
      if sent != "":
        text `Welcome, ${sent}` role="status"
```

- テキストフィールドまたは `select` は `string` を、range は `number` を、チェックボックスまたはスイッチは `bool` を渡します。最後に省略可能な `InputEvent` 型のパラメーターを追加すると、選択範囲と編集の種類が渡されます。
- `textarea` はテキストフィールドと同じ `value`、`input`、`change` を受け取ります。
- iOS は通常のチェックボックスを拒否します。スイッチには `input type="checkbox" switch` を使用してください。Android は上記のスイッチ、range、`select` を受け入れますが、それらに対するネイティブウィジェットはまだ描画しません。[各ホストのコントロール](/exact-docs-ja/docs/reference/controls/)を参照してください。
- Web、iOS、Linux は `input type="radio"` を拒否します。複数の選択肢から 1 つを選ぶ場合は `select` を使用してください。
- Linux は `input type="date"` と `input type="time"` をサポートしています。値を直接入力することも、ピッカーを使用することもできます。

## フォーカスと選択

コントロールがフォーカスを取得・喪失すると `focus` と `blur` が発火し、`autofocus=true` を指定するとコントロールの表示時にフォーカスが当たります。`focus("id")` アクションはその `id` を持つ要素にフォーカスを移動し、`blur()` はフォーカスを外します。

```contract
component Search:
  state query = ""
  state typing = false
  action typeQuery(v: string):
    query = v
  action clear:
    query = ""
    focus("search")
  action entered:
    typing = true
  action left:
    typing = false
  view:
    column gap=8:
      input id="search" value=query input=typeQuery focus=entered blur=left autofocus=true aria-label="Search"
      button "Clear" press=clear
      text (typing ? "Typing" : "Not typing")
```

- すべてのホストが `focus` と `blur` を送信します。Web、iOS、macOS、Linux は `focus("id")` と `blur()` を実行します。Android はこれらを受け入れますが、まだフォーカスを移動しません。
- `selectText("id")` は Web と macOS でフィールドのテキストを選択します。`setSelectionRange` と `setRangeText`、および `select` と `selectionchange` イベントは Web 専用です。

## キーボード

`keydown` と `keyup` は、キーの名前と、省略可能な修飾キー情報を含む `KeyboardEvent` を渡してアクションを呼び出します。Web では、アクション内で `preventDefault()` を呼び出すと、そのキーに対するブラウザーのデフォルト処理が停止します。

```contract
component Keys:
  state last = ""
  action pressed(key: string):
    last = key
  view:
    column gap=8:
      input keydown=pressed aria-label="Type here"
      text `Last key: ${last}`
```

- Web、macOS、Linux は `keydown` と `keyup` を送信します。
- iOS はハードウェアキーボードの押下を、フォーカスされているエディターまたはページリスナーに送信します。外側から内側へ向けて `keycapture` を実行し、次にターゲットから外側へ向けて `keydown` を実行します。ネイティブの編集処理は引き続き UIKit が処理します。iOS は `keyup` を送信しません。
- Android は両方のイベントを受け入れますが、まだ送信しません。

ボタンの `aria-keyshortcuts`（`"Control+K Meta+K"` など）は、そのボタンを押すキーを指定します。Web ではマニフェストの `web_shortcuts` で有効になります（[エディターのショートカットを宣言する](/exact-docs-ja/docs/learn/browser-interactions/#declare-editor-shortcuts)を参照してください）。macOS と Linux では、`aria-keyshortcuts` に指定されたキーでボタンが押されます。

## ダイアログ、メニュー、シート

`dialog` はボタン上の `command="show-modal"` または `showModal("id")` アクションで開き、`command="close"` または `close("id")` アクションで閉じます。`close` イベントはアクションを呼び出し、`closedby="any"` を指定すると領域外クリックや Escape キーで閉じられるようになります。すべてのホストがダイアログを描画します。

`dialog role="alertdialog"` は、iOS のアラートのようなプラットフォーム標準のアラートです。`aria-label` が質問、`text` がメッセージ、各アクションが閉じる処理も兼ねる `press` 付きの `button` となり、閉じるだけの Cancel ボタンを 1 つ含めます。

```contract
component Notes:
  state deleted = false
  action remove:
    deleted = true
  view:
    column gap=8:
      button "Delete" command="show-modal" commandfor="confirm"
      dialog id="confirm" role="alertdialog" aria-label="Delete the note?":
        text "This can't be undone."
        button "Delete" press=remove commandfor="confirm" command="close"
        button "Cancel" commandfor="confirm" command="close"
      if deleted:
        text "Deleted" role="status"
```

メニューはボタンを並べた `column popover="auto" role="menu"` であり、別のボタンの `popovertarget` で開きます。各項目は `popovertarget` と `popovertargetaction="hide"` を使ってメニューを閉じます。

```contract
component Sort:
  state by = "name"
  action sort(v: string):
    by = v
  view:
    column gap=8:
      button "Sort" popovertarget="sort-menu"
      column id="sort-menu" popover="auto" role="menu":
        button "Name" press=sort("name") popovertarget="sort-menu" popovertargetaction="hide"
        button "Date" press=sort("date") popovertarget="sort-menu" popovertargetaction="hide"
      text `Sorted by ${by}`
```

- Web、macOS、Android、Linux は上記のような独立したメニューを描画します。iOS はページ本文内の独立したメニューを拒否し、ルート付きのナビゲーションバー内（`navigationKey` 内の `header` `row role="group"`）またはルート付きの `link` に対する長押しコンテキストメニューとしてのみネイティブメニューを描画します。
- 長押しメニューは同じ構成の `column` であり、要素上の `contextPopover` で名前を指定し、`contextmenu` アクションと併用します。Web、macOS、Android は要素上にこれを描画し、iOS はルート付きの `link` 要素上に描画します。
- `navigationPresentation="modal"` を持つルートはシートになります。Web、iOS、macOS、Android はこれを表示し、Linux は拒否します。`contract vocab modal` でその例を確認できます。

## スクロール

`scroll` 要素はそのコンテンツをスクロールします。`scroll` イベントは水平および垂直オフセットを渡してアクションを呼び出し、スクロールが停止すると `scrollend` が発火します。`scrollIntoView("id")` は要素が表示領域に入るようにスクロールします。

```contract
component Chapters:
  state offset = 0
  action moved(x: number, y: number):
    offset = y
  action toEnd:
    scrollIntoView("end")
  view:
    column gap=8:
      button "Go to the end" press=toEnd
      text `Scrolled ${offset}`
      scroll height=200 scroll=moved:
        column gap=8:
          text "Chapter 1" height=120
          text "Chapter 2" height=120
          text "Chapter 3" height=120
          text "The end" id="end"
```

- すべてのホストが `scroll` と `scrollend` を送信します。
- Android は要素に対する `scrollIntoView` を拒否します。リスト形式の `scrollIntoView("list-id", key)` は、Web、iOS、macOS、Linux で仮想化リストの行までスクロールします。Android はこれを受け入れますが、まだスクロールしません。
- `scrollBy("id", x, y)` は Web、iOS、macOS で動作します。
- `scrollTo` はありません。

### 引っ張って更新（Pull to refresh）

`list` または `scroll` 上の `refresh` は、ユーザーが下に引っ張ったときにアクションを呼び出し、`refreshing` が true の間はスピナーを表示します。引っ張って更新を描画するのは iOS のみです。Web、macOS、Linux はこれを拒否し、Android は受け入れますがまだ何も描画しません。

## 長いリストとグループ化されたリスト

`list virtualized=true` は画面上の行のみを描画します。これには `key`、`height`、`estimated-item-height` を持つ直下の `for` が 1 つ必要です。`reachend` はユーザーが末尾に近づくとアクションを呼び出すため、次のページの読み込みに適しています。

```contract
type Item = {
  id: string,
  title: string,
}

component Feed:
  state items: Item[] = [Item(id="1", title="First"), Item(id="2", title="Second")]
  state asked = 0
  action more:
    asked = asked + 1
  view:
    list virtualized=true height=400 estimated-item-height=48 reachend=more:
      for i in items key=i.id:
        row height=48:
          text i.title
```

設定画面のようなグループ化されたリストは、`listStyle` に `"inset-grouped"`、`"grouped"`、または `"plain"` を指定した `list` で、各グループに `section` を配置します。行上の `delete` はスワイプによる削除を表します。

```contract
component Groceries:
  state items: string[64] = ["Milk", "Eggs"]
  action remove(item: string):
    items = items.filter(i => i != item)
  view:
    list listStyle="inset-grouped":
      section:
        for i in items key=i:
          row delete=remove(i):
            text i
```

- すべてのホストが仮想化リストを描画し、`reachstart` と `reachend` を送信します。
- iOS、macOS、Android はスワイプによる削除を描画します。Web と Linux はこれを拒否します。
- Web は仮想化されていない `for` を持つ `list` を拒否します。

### カードのインセット

`listStyle="inset-grouped"` を持つリストは、角丸カードの両側に余白を設けます。デフォルトでは、その余白はプラットフォームが選択します。iOS では、コントローラーがマージンを報告したタイミングでこの値が変化することがあります。

リスト内の余白を固定するには `cardInset` を使用します。この 2 カラムの食事エディターでは、リストにすでに 16 ポイントのマージンがあります。`cardInset=0` を指定すると、コントローラーが報告する前であっても、最初のカードはパネルの左端から 16 ポイントの位置から始まります。

```contract
component Meal:
  view:
    row width="100%" height="100%":
      list listStyle="inset-grouped" cardInset=0 flex=1 min-width=1 margin-left=16 margin-right=16:
        section:
          header:
            text "Amount"
          row:
            text "One serving"
      column flex=1 min-width=1:
        text "Nutrition per serving"
        text "Protein 12 g"
```

非負の数値リテラルを記述してください。`cardInset=8` を指定すると、カードはパネルの端から 24 ポイントの位置から始まります。ヘッダーとフッターは、各側のカードインセットにプラットフォームの行インセットを加算します。ヘッダーまたはフッターにパディングを指定すると、その側のデフォルト値が上書きされます。リストは引き続きセーフエリアを尊重します。`"grouped"` スタイルはプラットフォームのマージンを維持します。

## ドラッグ＆ドロップ

`draggable=true` と `dataTransfer` を持つ `link` はドラッグ元になります。`dropAccept` と `drop` アクションを持つ要素はドロップ先になります。iOS、macOS、Linux はドラッグ元からドロップ先へのドラッグを実行します。Web はこれらを拒否し、Android は受け入れますがまだドラッグを開始しません。

Linux では、ドロップ先が同じアプリ内のドラッグ元を必要とします。リンクには `dataTransfer=DataTransfer(text="Peak", type="x-exact/card", data="item-41")`、ドロップ先には `dropAccept="x-exact/card"` のように、両方に同じリテラル型を指定してください。

ユーザーが仮想化リストの行を並べ替えられるようにするには、各行にリスト名を指定した `reorderFor` と `touch-action="none"` を持つグリップを配置し、リストに `reorderdrop` アクションを指定します。Web、iOS、Android、Linux では行を並べ替えられます。macOS はこれを受け入れますが、まだ並べ替えを実行しません。

## ジェスチャーとポインターイベント

| イベント | アクションの呼び出しタイミング・引数 | Web | iOS | macOS | Android | Linux |
| --- | --- | --- | --- | --- | --- | --- |
| `longpress`, `dblclick` | 長押し、またはダブルクリック／ダブルタップの後 | 対応 | 対応 | 未実装（Not yet） | 対応 | 対応 |
| `swipeleft`, `swiperight` | デフォルトで少なくとも 64 ポイントの横方向ドラッグ後に離したとき | 対応 | 対応 | 未実装（Not yet） | 対応 | 対応 |
| `hover` | ポインターの出入りに応じて `true` と `false` を渡して呼び出し | 対応 | 対応 | 対応 | 未実装（Not yet） | 対応 |
| `pan` | 移動距離を渡して呼び出し | 対応 | 対応 | 対応 | 拒否 | 拒否 |
| `pointerdown`, `pointermove`, `pointerup` | `PointerEvent` を渡して呼び出し | 対応 | 拒否 | 対応 | 拒否 | 拒否 |
| `wheel` | `WheelEvent` を渡して呼び出し | 対応 | 拒否 | 拒否 | 拒否 | 拒否 |

「未実装（Not yet）」は、`exact check` がそのイベントを受け入れるものの、ホストがまだ送信しないことを意味します。

ジェスチャーを処理する要素上でそのジェスチャーを宣言してください。左スワイプには `gesture="swipe(left)" swipeleft=remove` を使用します。Linux は `touch-action="pan-y"` を拒否しますが、このジェスチャーは受け入れます。Linux では、`longpress` が長押しドラッグの最初のステップとして機能し（`gesture="long-press(duration=0.35); pan; sequence(0, 1)"`）、`dblclick` は `gesture="photo-transform(min-scale=0.6, max-scale=3.0); tap(taps=2); simultaneous(0, 1)"` を指定した写真上で機能します。

ジェスチャー句、デフォルト値、およびドラッグハンドルの例については、[モーションとジェスチャー](/exact-docs-ja/docs/learn/motion/#gestures)を参照してください。

### 1 回の長押しを追跡する

Web では、Exact はプライマリポインターに対してのみ `pointerdown`、`pointermove`、`pointerup` を送信します。2 本の指で押しているときに最初の指を離すと、長押しは終了します。2 本目の指が引き継ぐことはありません。Contract の `PointerEvent` には `isPrimary` フィールドがなく、どちらのタッチも `button == 0` を報告する場合があります。

Web でポインターキャプチャを行うには、3 つのハンドラーすべてを同じコントロールにバインドしてください。ポインターがコントロールの境界外に出ても、移動と離すイベントを受信し続けます。`pointerdown` で `e.pointerId` を保存し、それに一致する移動と離すイベントのみを処理してください。

長押しの解除には `pointerup` を使用し、ボタンの実行には `press` を使用してください。タップすると `pointerup` に続いて `press` が送信されます。ブラウザーがキャプチャ中のタッチを中断した場合、ボタンは `press` なしで `pointerup` を受け取ります。どちらの場合も、`pointerup` 時の `e.buttons` はゼロになります。

macOS では、マウスでも同じパターンが機能します。長押し中にウィンドウがフォーカスを失うと、ボタンは `pointerup` を 1 回受け取り、`press` は受け取りません。

```contract
component Talk:
  state held: number? = none
  state status = "Ready"
  action start(e: PointerEvent):
    if held == none:
      held = some(e.pointerId)
      status = "Holding"
  action move(e: PointerEvent):
    if held == some(e.pointerId):
      status = `Holding at x = ${e.offsetX}`
  action finish(e: PointerEvent):
    if held == some(e.pointerId):
      held = none
      status = "Ready"
  action openChat:
    status = "Chat open"
  view:
    column:
      button "Talk" pointerdown=start pointermove=move pointerup=finish press=openChat
      text status
```

## ハプティクス

`haptic(kind)` アクションは iOS で触覚フィードバック（ハプティクス）を再生します。`kind` には `"selection"`、`"success"`、`"warning"`、`"error"`、または `"impact-light"` などのインパクトを指定します。Web はこれを拒否し、他のホストは受け入れますが何も再生しません。
