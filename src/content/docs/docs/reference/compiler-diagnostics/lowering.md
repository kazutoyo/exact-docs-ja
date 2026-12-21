---
title: "ロワーリング（Lowering）"
description: "ロワーリング（Lowering）エラー（未知のタグ・属性・クラス、属性の値と型、タイマー、スタイルとキーフレーム、ルートの配置、iframe、テーブル、リソースオプション）を解説します。"
---
## `lower-unknown-tag`

```contract
component A:
  view:
    widget "a"
```

```text
3:5 [lower-unknown-tag] unknown tag `widget`
```

## `lower-unknown-attr`

```contract
component A:
  view:
    text "a" resizeMode="cover"
```

```text
3:14 [lower-unknown-attr] `text` has no attribute `resizeMode`; `resizeMode` is spelled `object-fit` here, the web's name (LLP 1017 §8.1)
```

## `lower-attr-tag`

```contract
component A:
  view:
    image src="picture.png"
```

```text
3:11 [lower-attr-tag] write the source as the image's first argument, `image url`: an `image` takes no `src`
```

## `lower-one-root`

```contract
component A:
  view:
    text "a"
    text "b"
```

```text
4:5 [lower-one-root] wrap the view's 2 top-level nodes (`text`, `text`) in one `column` to stack them, or one `row` to put them side by side, each node unchanged under it: the root view is exactly one node
```

## `lower-timer-literal`

```contract
component A:
  state n = 1
  action tick:
    n = n + 1
  task t mount:
    every(n, tick)
  view:
    text "a"
```

```text
6:11 [lower-timer-literal] `every` needs a literal interval such as `every(1000, …)`. For a delay that changes between attempts, use `after(delay, action)` on a task keyed by the attempt.
```

## `lower-timer-computed`

```contract
component App:
  state delay = 250
  action retry:
    delay = delay * 2
  task backoff mount:
    after(delay, retry)
  view:
    text delay.toString()
```

```text
6:11 [lower-timer-computed] Give `task backoff` a `when` or `key=` to read the delay when it arms. For a mount task, write a literal such as `after(1000, …)`.
```

## `lower-timer-interval`

```contract
component A:
  state n = 1
  action tick:
    n = n + 1
  task t mount:
    every(0, tick)
  view:
    text "a"
```

```text
6:5 [lower-timer-interval] `every` needs a whole number of milliseconds, at least 1; given 0: a tick each display frame is `every(frame, …)`
```

## `lower-leaf-children`

```contract
component A:
  state q = ""
  action set(v):
    q = v
  view:
    input value=q change=set:
      text "inside an input"
```

```text
7:7 [lower-leaf-children] `input` cannot hold children
```

## `lower-css-shorthand`

```contract
component A:
  view:
    text:
      image "app:/a.png" vertical-align="top"
```

```text
4:41 [lower-css-shorthand] `vertical-align: top` is not implemented; an image in text takes `baseline`, `middle`, `text-top`, `text-bottom` or a length
```

## `lower-native-attr`

この例は、`app.json` の `modules` に `ghostty-terminal` が記載されていることを前提としています。この宣言がない場合、ビルドは先に `bake-unknown-module` を報告します。

```contract
component A:
  view:
    ghostty-terminal testId="term" width=320 height=200 appearance="dark"
```

```text
3:57 [lower-native-attr] `appearance` on `ghostty-terminal` is a form control's row, which a native module's box never uses; a known attribute binds to the box, not the module (LLP 1024 D1), so give the module prop another name
```

## `lower-attr-value`

```contract
component A:
  view:
    column width=true:
      text "a"
```

```text
3:12 [lower-attr-value] `width=true` — a style value is a number or a string, not a bool
```

## `lower-attr-type`

```contract
component A:
  view:
    text true
```

```text
3:10 [lower-attr-type] `text` takes a string; this expression is `bool`: interpolate it in a template, `${…}`, or write `x.toString()`
```

## `lower-root-region`

```contract
component A:
  state on = true
  view:
    if on:
      text "a"
    else:
      text "b"
```

```text
4:5 [lower-root-region] the root of a view is a node; an `if`, `for`, or `match` cannot be the root (LLP 1010 §1: a keyed root could not reorder) — put it inside a `column` or a `main`
```

## `lower-scroll-unbounded`

```contract
component A:
  view:
    column:
      scroll:
        text "a"
```

```text
4:7 [lower-scroll-unbounded] `scroll` has no `height`, `max-height`, or `flex`, and its parent stacks it top to bottom, so it will grow with its content and never scroll
```

## `lower-zero-size`

```contract
component A:
  state n = 0
  action go:
    n = 1
  view:
    column:
      button press=go testId="go"
```

```text
7:7 [lower-zero-size] `button` has no children and no size, so it has zero area and nothing to press: give it children or a size
```

## `lower-unknown-class`

```contract
component A:
  view:
    column class=Card:
      text "a"
```

```text
3:18 [lower-unknown-class] `class=Card`: no `style Card` in this file
```

## `lower-style-attr`

```contract
style Card:
  padding=16 testId="card"
component A:
  view:
    column class=Card:
      text "a"
```

```text
2:14 [lower-style-attr] `testId` cannot be in `style Card`: a style holds style rows and styleable props (`backgroundMaterial`, `glassGroup`, `buttonStyle`, a list's `listStyle`) only — no `testId`, no handlers, no other props
```

## `lower-style-duplicate`

```contract
style Card:
  padding=16
style Card:
  padding=8
component A:
  view:
    column class=Card:
      text "a"
```

```text
3:1 [lower-style-duplicate] `style Card` is declared twice
```

## `lower-scheme-color`

```contract
type M = {
  prefersColorScheme: string,
}
component A:
  resource m = exactViewport() as shape M
  view:
    text "a" color=(m.prefersColorScheme == "dark" ? "#ffffff" : "#000000")
```

```text
7:23 [lower-scheme-color] `color` is chosen by `prefersColorScheme`, which costs a recommit on every appearance change and ignores the app's `setScheme`; write `color="light-dark(#000000, #ffffff)"`, which the host resolves (LLP 1034 D3)
```

## `lower-navigate-root`

```contract
component A:
  state location = ""
  action follow(url: string):
    location = url
  view:
    main navigationKey="home" navigationBack="back":
      column navigate=follow navigationKey="home":
        text "Home"
```

```text
7:7 [lower-navigate-root] `navigate` belongs to the navigation root (the first root, with navigationKey)
```

## `lower-route-place`

```contract
routes nav:
  home "/"
component A:
  action back:
    nav = back(nav)
  view:
    main navigationKey=`${top(nav).id}` navigationBack="back":
      column align-items="center":
        for e in stack(nav) key=e.id:
          column navigationKey=`${e.id}`:
            text e.url
```

```text
1:1 [lower-route-place] this `column` has a `navigationKey` but sits at `main > column > column`; the hosts find a route only as a child of the navigation root (the app view's first element, carrying `navigationKey`) or of a linked `role="tabpanel"` in it, so this one is never shown. Put the route directly in the root or a linked panel; move any wrapper's layout onto the route or inside it (docs/contract-for-agents.md, "Tabs and stacks")
```

## `lower-route-scroll`

```contract
routes nav:
  home "/"
component A:
  action back:
    nav = back(nav)
  view:
    main navigationKey=`${top(nav).id}` navigationBack="back":
      for e in stack(nav) key=e.id:
        column navigationKey=`${e.id}` navigationScroll="list" position="absolute" inset=0:
          scroll id="feed" height=400:
            text e.url
```

```text
9:40 [lower-route-scroll] this route's `navigationScroll="list"` names no element: nothing in the route has `id="list"`, so no host finds its content scroller (on iOS the large title stays still and nothing scrolls under the bar). Give the route's scroller, a `scroll` or `list` right after its `header`, `id="list"`, or remove `navigationScroll` (docs/contract-for-agents.md, "Routes and web documents")
```

## `lower-route-field`

```contract
routes nav:
  tab home "/" render=static
component A:
  view:
    text "a"
```

```text
2:16 [lower-route-field] `render` is a word: client, build, cached or request (route `home`)
```

## `lower-share-picture`

```contract
component A:
  action go:
    share(files=["#card"])
  view:
    button press=go:
      text "a"
```

```text
3:18 [lower-share-picture] `files=["#card"]` names no element: nothing in the view has `id="card"`, so there is no element to draw. Give the element to share `id="card"`
```

## `lower-animation-name`

```contract
component A:
  view:
    text "a" animation="pulse 1s infinite"
```

```text
3:24 [lower-animation-name] `animation` names `pulse`, and no `keyframes pulse` is declared
```

## `lower-exit-endless`

```contract
keyframes leave:
  to opacity=0
component A:
  view:
    text "a" -exact-exit-animation="leave 1s infinite"
```

```text
5:36 [lower-exit-endless] an `-exact-exit-animation` must end: its node is removed when it does, so it cannot be `infinite` or `paused`
```

## `lower-timeline-row`

```contract
keyframes ring:
  to r=40
component A:
  view:
    box animation="ring 1s linear both" animation-timeline="--pull" animation-range="0px 100px"
```

```text
5:19 [lower-timeline-row] `keyframes ring` animates `r`, and this `animation` follows an `animation-timeline`: a timeline drives paint rows only (opacity, translate, scale, rotate, the colours, box-shadow), never layout or geometry (LLP 1057.003 Q1)
```

## `lower-timeline-endless`

```contract
keyframes fade:
  to opacity=0
component A:
  view:
    box animation="fade 1s infinite" animation-timeline="--pull" animation-range="0px 100px"
```

```text
5:19 [lower-timeline-endless] `fade` repeats forever, and this `animation` follows an `animation-timeline`: a timeline spans an animation's whole length, so it must end (LLP 1057.003)
```

## `lower-keyframe-property`

```contract
keyframes grow:
  from width=10
component A:
  view:
    text "a"
```

```text
2:8 [lower-keyframe-property] `width` cannot animate: keyframes take opacity, translate, scale, rotate, stroke-dashoffset, r, cx, cy, x, y, rx, ry, color, background-color, border-color and its sides, -exact-tint-color, box-shadow, fill, stroke, font-weight, font-stretch, font-variation-settings and animation-timing-function (LLP 1055.000 D6, D15; LLP 1062 D9; LLP 1019 §13 D10)
```

## `lower-reorder-collection`

```contract
component A:
  state moved = ""
  resource rows = rows() as shape string[]
  action drop(item: string, before: string?):
    moved = item
  view:
    list id="cities" reorderdrop=drop height=300:
      for city in rows key=city:
        row:
          box reorderFor="cities" width=24 height=24
          text city
```

```text
7:22 [lower-reorder-collection] `reorderdrop` reorders a virtualized list's rows, and every host drags only those: write `list virtualized=true` with one `for`, and give each row a handle with `reorderFor` naming the list's `id`; on a list that is not virtualized it would never fire
```

## `lower-media-session`

```contract
component A:
  state seek = 0
  action skip:
    seek = seek + 30
  view:
    audio "assets/a.mp3" seekforward=skip
```

```text
6:26 [lower-media-session] `seekforward=` belongs to a media session: give this `audio` a `metadata=`
```

## `lower-iframe-partition-sandbox`

```contract
component A:
  view:
    iframe "https://example.com" partition="persist:work" sandbox="allow-scripts"
```

```text
3:59 [lower-iframe-partition-sandbox] an `iframe` with a `partition` takes no `sandbox`: its guest is a top-level page, which WebKit cannot sandbox; drop one of the two
```

## `lower-iframe-partition-message`

```contract
component A:
  action got(data: string):
    let x = data
  view:
    iframe "https://example.com" partition="persist:work" message=got
```

```text
5:59 [lower-iframe-partition-message] an `iframe` with a `partition` has no `message`: a partitioned guest has no way to the app that a browser tab lacks
```

## `lower-iframe-partition-src`

```contract
component A:
  view:
    iframe "/deck/index.html" partition="persist:work"
```

```text
3:12 [lower-iframe-partition-src] an `iframe` with a `partition` shows web pages: "/deck/index.html" is not an http, https or about:blank URL (a bundled or `app:/` page is the app's own; frame it without `partition`)
```

## `lower-frame-command`

```contract
component A:
  action back:
    traverseHistory("tab", -1)
  view:
    iframe "https://example.com" id="page" partition="work"
    button "back" press=back
```

```text
3:21 [lower-frame-command] `traverseHistory("tab", …)` names no iframe: nothing in the view is an `iframe` with `id="tab"`
```

## `lower-frame-capture-path`

```contract
component A:
  action snap:
    captureScreenshot("tab", "/tmp/shot.png")
  view:
    column:
      iframe "https://example.com" id="tab"
      button "snap" press=snap
```

```text
3:30 [lower-frame-capture-path] `captureScreenshot` writes the app's own files: an `app:/data/…`, `app:/cache/…` or `app:/tmp/…` path, not "/tmp/shot.png"
```

## `lower-timer-wait`

```contract
component App:
  state count = 0
  action tick:
    count = count + 1
  task t mount:
    after(1, tick, wait=bogus)
  view:
    text "timer"
```

```text
6:20 [lower-timer-wait] Use one `wait=frame|update|scrollend|idle` with optional `max=1..4294967295` for scrollend or idle, or `tolerance=0..4294967295`. Values must be literal whole milliseconds; specify each option once
```

## `lower-table-content`

```contract
component App:
  view:
    table:
      td:
        text "a"
```

```text
4:7 [lower-table-content] `td` belongs in a `tr`
```

## `lower-dl-content`

```contract
component App:
  view:
    column:
      dd:
        text "a"
```

```text
4:7 [lower-dl-content] `dd` belongs in a `dl`
```

## `lower-resource-for-source`

```contract
type T = {
  epochAtZero: number,
}
component A:
  state zones = ["a"]
  resource time = exactTime() for z in zones as shape T
  view:
    text "a"
```

```text
6:3 [lower-resource-for-source] `exactTime` is the runner's, one answer for the app: a resource over a list asks a data source for each element
```

## `lower-resource-keep-identity`

```contract
type Note = {
  title: string,
}
source oneNote(id: string) -> Note:
  url "https://notes.example/notes/{id}"
component A:
  state draft = "1"
  resource note = oneNote(draft) as shape Note else empty() keep
  view:
    text "a"
```

```text
8:3 [lower-resource-keep-identity] `note` cannot say `keep`: its request reads the state `draft`, which is not the router. A kept answer is shown at the next launch only for the request that launch sends, which it computes before any answer lands
```

## `lower-resource-keep-secret`

```contract
type Note = {
  title: string,
}
source mine() -> Note[]:
  url "https://notes.example/mine"
  header "Authorization" "Bearer {secret:token}"
component A:
  resource notes = mine() as shape Note[] else empty() keep
  view:
    text "a"
```

```text
8:3 [lower-resource-keep-secret] `notes` cannot say `keep`: its request names the secret `token`. This slice keeps only answers any launch of this app may see; an answer fetched with a secret needs account keying (LLP 1172.009 step 3). Remove `keep`
```
