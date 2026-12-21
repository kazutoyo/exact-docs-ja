---
title: "型"
description: "型エラー（未知の名前・フィールド・関数、引数の数や型の不一致、レコード、永続化スロット、タスクキー、コールバック、let バインディング、分岐間での型の不一致）を解説します。"
---
## `type-unknown-name`

```contract
component A:
  view:
    text missing
```

```text
3:10 [type-unknown-name] unknown name `missing`
```

## `type-unknown-field`

```contract
type S = {
  a: string,
}
component A:
  resource s = s() as shape S
  view:
    text s.b
```

```text
7:12 [type-unknown-field] `S` has no field `b`; available fields: `a`; did you mean `a`?
```

## `type-arity`

```contract
component A:
  view:
    text formatTime(1, 2)
```

```text
3:10 [type-arity] `formatTime` takes 3 argument(s), given 2; expected `formatTime(number, number, "short" | "2-digit")`
```

## `type-argument`

```contract
component A:
  view:
    text formatTime("no", 0, "short")
```

```text
3:21 [type-argument] argument 1 of `formatTime` expects `number`, given `string`
```

## `type-format-style`

```contract
component A:
  state kind = "medium"
  view:
    text formatDate(0, 0, kind)
```

```text
4:27 [type-format-style] argument 3 of `formatDate` is one of `"medium"`, `"month-year"`, `"month-day"`, `"iso"`, written as a string literal; given an expression
```

## `type-literal-digits`

```contract
component A:
  view:
    text (1.5).toFixed(101)
```

```text
3:24 [type-literal-digits] argument 1 of `.toFixed(…)` is a whole number from 0 to 100, written as a number literal; given `101`
```

## `type-list-item`

```contract
component A:
  state xs = [1, "two"]
  view:
    text "a"
```

```text
2:18 [type-list-item] a list's items have one type: item 2 is `string`, the items before it `number`
```

## `type-operand`

```contract
component A:
  derive x = 1 + "a"
  view:
    text "a"
```

```text
2:14 [type-operand] `+` joins two strings, given `number` and `string`: write a template, `` `Total: ${n}` `` for `"Total: " + n`
```

## `type-branches`

```contract
component A:
  state on = true
  view:
    text on ? "a" : 1
```

```text
4:10 [type-branches] branches disagree: `string` and `number`
```

## `type-cannot-infer`

```contract
component A:
  state x = none
  view:
    text "a"
```

```text
2:3 [type-cannot-infer] cannot infer the type of `x`: nothing writes a value into it
```

## `type-assign`

```contract
component A:
  state n = 1
  action bad:
    n = "one"
  view:
    text "a"
```

```text
4:5 [type-assign] `n` is `number`, cannot assign `string`
```

## `type-unknown-function`

```contract
type Router = {
  label: string,
}
component App:
  resource value = loadRouter() as shape Router
  derive invalid = open(value, "/")
  view:
    text "home"
```

```text
6:20 [type-unknown-function] declare `routes` to use `open`
```

## `type-each-list`

```contract
component A:
  state n = 1
  view:
    for x in n key=x:
      text "a"
```

```text
4:14 [type-each-list] `for` needs a list, given `number`
```

## `type-match-subject`

```contract
component A:
  state n = 1
  view:
    match n:
      some(x):
        text "a"
      none:
        text "b"
```

```text
4:11 [type-match-subject] `match` needs an option, given `number`
```

## `type-prop`

```contract
component A:
  view:
    B(label=1)
component B:
  props:
    label: string
  view:
    text label
```

```text
3:7 [type-prop] `label` expects `string`, given `number`
```

## `type-duplicate-name`

```contract
component A:
  provide:
    x = "provided"
  view:
    B(x="prop")
component B:
  props:
    x: string
  inject:
    x: string
  view:
    text x
```

```text
10:5 [type-duplicate-name] `x` is declared twice in `B` (first on line 8): its props, injects, states, derives, resources, mutations and actions share one set of names; rename one
```

## `type-provide`

```contract
component A:
  provide:
    accent = 1
  view:
    Label()
component Label:
  inject:
    accent: string
  view:
    text accent
```

```text
3:5 [type-provide] the provided `accent` is `number`, but `Label` injects `string`
```

## `type-persist-child`

```contract
component A:
  view:
    Row()
component Row:
  state open = false persist
  view:
    text "r"
```

```text
5:22 [type-persist-child] only the root's state may say `persist`: `Row` is a child, whose state lives as long as each of its instances. Keep the setting in `A` as `state open = … persist` and pass it to `Row` as a prop
```

## `type-persist-type`

```contract
type Item = {
  id: string,
}
component A:
  state items = [Item(id="a")] persist
  view:
    text "a"
```

```text
5:32 [type-persist-type] `items` is a list of records (`Item`), which is app data: keep app data in a source (a resource your data module answers and a mutation that saves it). `persist` keeps a small setting: a number, string or bool, or an option or list of those
```

## `type-derive-cycle`

```contract
component A:
  derive a = b + 1
  derive b = a + 1
  view:
    text "a"
```

```text
3:3 [type-derive-cycle] cannot infer the type of `b`: it depends on itself through other derives
```

## `type-task-gate`

```contract
component A:
  state toast = ""
  action tick:
    toast = ""
  task t when toast:
    after(60, tick)
  view:
    text "a"
```

```text
5:15 [type-task-gate] `when` takes a bool; `toast` is a string; write `toast != ""`
```

## `type-task-key`

```contract
type P = {
  x: number,
}
component A:
  state p = P(x=1)
  action tick:
    p = P(x=2)
  task t key=p:
    after(60, tick)
  view:
    text "a"
```

```text
8:14 [type-task-key] a task's `key=` is a string, number or bool, as a `for` key is; this one is P
```

## `type-now-renamed`

```contract
component A:
  state at = 0
  action stamp:
    at = now() + 7 * 86400000
  view:
    text "a"
```

```text
4:10 [type-now-renamed] `now()` is not in Contract: write `performanceNow()` for durations and timers (milliseconds since this launch of the app, restarting at 0 on every launch, the web's `performance.now()`), or `time.epochAtZero + performanceNow()` for the date, with `resource time = exactTime() as shape Clock` declared and `shape Clock` holding `epochAtZero: number`
```

## `type-condition`

```contract
component A:
  state n = 0
  action go:
    if n:
      n = 1
  view:
    text `${n}`
```

```text
4:8 [type-condition] `if` needs a bool
```

## `type-class-limit`

```contract
style A:
  opacity=0.5
component App:
  state on = false
  view:
    text "x" class=(on ? A : on ? A : on ? A : on ? A : on ? A : on ? A : on ? A : on ? A : on ? A : on ? A : on ? A : on ? A : on ? A : on ? A : on ? A : on ? A : none)
```

```text
6:21 [type-class-limit] `class=` has 17 arms. Use at most 16, including `none`
```

## `type-class-name`

```contract
component A:
  view:
    column class="Card":
      text "a"
```

```text
3:18 [type-class-name] Write a style name, `none`, or a choice such as `class=(cond ? A : other ? B : none)`
```

## `type-fn-return`

```contract
fn f(n: number) -> string = n + 1
component A:
  view:
    text f(1)
```

```text
1:29 [type-fn-return] `fn f` declares `string` but its body is `number`
```

## `type-fn-recursive`

```contract
fn f(n: number) -> number = f(n)
component A:
  view:
    text `${f(1)}`
```

```text
1:1 [type-fn-recursive] `fn f` calls itself (f → f): a fn is expanded where it is called, so it cannot recurse — a traversal is the data crate's
```

## `type-unknown`

```contract
component A:
  props:
    callback: actionfoo
  view:
    text "a"
```

```text
3:15 [type-unknown] unknown type `actionfoo`; known named types: `number`, `string`, `bool`, `unit`, `action`, `AtomEvent`, `AtomFace`, `ClipboardEvent`, `DOMRect`, `DOMRectReadOnly`, `DragDataItem`, `DragEvent`, `ExactAccount`, `ExactTime`, `Failure`, `FocusEvent`, `FrameCapture`, `FrameDownload`, `FrameNavigation`, `FrameNewWindow`, `FrameUserPrompt`, `Geometry`, `HistorySwipeEvent`, `InputEvent`, `IntersectionObserverEntry`, `KeyboardEvent`, `KeyboardGeometryEvent`, `MIDIMessageEvent`, `MarkdownSelection`, `MediaMetadata`, `MediaSessionActionDetails`, `MouseEvent`, `Picked`, `PointerEvent`, `ReorderEvent`, `ScrollDragEvent`, `ScrollEvent`, `Selection`, `TextDecorationSpan`, `TextDecorations`, `ToggleEvent`, `WheelEvent`
```

## `type-handler-payload`

```contract
component A:
  state value = 0
  action changed(next: number):
    value = next
  view:
    input change=changed
```

```text
6:11 [type-handler-payload] declare `next: string` in `changed`, and read the number with `match parseNumber(next)`: `change=` passes its captured arguments, then its payload, a `string`, which lands on `next`, declared `number`
```

## `type-shape-recursive`

```contract
type Link = {
  next: Link?,
}
component A:
  view:
    text "a"
```

```text
2:3 [type-shape-recursive] shape field `next` makes a recursive type cycle (Link -> Link); plan values are finite trees
```

## `type-source-signature`

```contract
type S = {
  a: string,
}
component A:
  resource one = same("x") as shape S
  resource two = same(1) as shape S
  view:
    text one.a
```

```text
6:3 [type-source-signature] `same` takes `number` as argument 0 here and `string` elsewhere: one source, one signature
```

## `type-haptic`

```contract
component App:
  state big = false
  action buzz:
    haptic(big ? "heavy" : "impact-light")
  view:
    button press=buzz:
      text "Buzz"
```

```text
4:18 [type-haptic] "heavy" is not a haptic kind; did you mean "impact-heavy"? `haptic(kind)` plays "selection", "impact-light", "impact-medium", "impact-heavy", "impact-soft" or "impact-rigid", or an outcome, "success", "warning" or "error"; a press plays one of the first six at touch-down, with no round trip, by `-exact-press-haptic`
```

## `type-shape-reserved`

```contract
routes nav:
  home "/"
type Entry = {
  url: string,
}
component App:
  view:
    text "home"
```

```text
3:1 [type-shape-reserved] `Entry` is declared by `routes`
```

## `type-placeholder-reads`

```contract
type S = {
  a: string,
}
component A:
  state id = "x"
  resource s = s(id) as shape S else blank(id)
  view:
    text s.a
```

```text
6:44 [type-placeholder-reads] `s`'s placeholder reads `id`: a placeholder's arguments are values, answered once at build
```

## `type-unknown-command`

```contract
component A:
  action go:
    beep("x")
  view:
    button press=go:
      text "a"
```

```text
3:5 [type-unknown-command] `beep` is not a host command; the hosts answer blur, copyText, deliveryActivate, deliveryCheck, fastSeek, focus, format, haptic, openURL, openWindow, load, requestFullscreen, exitFullscreen, requestPictureInPicture, exitPictureInPicture, reload, navigate, traverseHistory, stopLoading, captureScreenshot, openDevTools, relaunch, removeAllRanges, selectText, setSelectionRange, setRangeText, setScheme, setLocale, setRootFontSize, setPageZoom, setMode, showPicker, startTrace_EXPERIMENTAL, stopTrace_EXPERIMENTAL, showModal, showPopover, hidePopover, togglePopover, share, saveFile, showOpenFilePicker, showDirectoryPicker, showSaveFilePicker, requestPermission, scrollIntoView, scrollBy, postMessage, sendGameMessage, preventDefault, stopPropagation, observe, observeAttributes, observeError, close, setWindowOpacity, hideWindow, playSound, playSounds, stopSounds, setSounds, requestMIDIAccess, sendMIDI
```

## `type-call-arity`

```contract
component A:
  state n = 1
  action set(x: number, y: number):
    n = x + y
  action go:
    set(1)
  view:
    button press=go:
      text "a"
```

```text
6:5 [type-call-arity] `set` takes 2 argument(s), given 1
```

## `type-call-value`

```contract
component A:
  state n = 1
  action begin:
    n = 2
  action go:
    let x = begin()
    n = 3
  view:
    button press=go:
      text "a"
```

```text
6:13 [type-call-value] `begin(…)` is a call of an action: a call is a statement and returns nothing; compute values with `fn`
```

## `type-call-action-arg`

```contract
component A:
  state n = 1
  action begin:
    n = 2
  action run(what):
    n = 3
  action go:
    run(begin)
  view:
    button press=go:
      text "a"
```

```text
8:9 [type-call-action-arg] an argument of `run` is an action: a call passes values; call the action itself, or bind it where the view passes it (`go=act`)
```

## `type-share-argument`

```contract
component A:
  action go:
    share("https://example.com")
  view:
    button press=go:
      text "a"
```

```text
3:11 [type-share-argument] `share` takes named arguments: `share(title=…, text=…, url=…)`
```

## `type-file-picker-argument`

```contract
component A:
  action go:
    showSaveFilePicker("out")
  view:
    button press=go:
      text "a"
```

```text
3:5 [type-file-picker-argument] `showSaveFilePicker` takes `showSaveFilePicker(id, suggestedName)`
```

## `type-open-url-argument`

```contract
component A:
  action go:
    openURL("https://example.com", "opened", "again")
  view:
    button press=go:
      text "a"
```

```text
3:5 [type-open-url-argument] `openURL` takes the URL, then optionally the `id` of the element whose `change` hears `opened` or `failed`: `openURL(url)`, `openURL(url, "opened")`
```

## `type-permission-argument`

```contract
component A:
  action go:
    requestPermission("asked", "doc:/1/notes.md", "write")
  view:
    button press=go:
      text "a"
```

```text
3:51 [type-permission-argument] `requestPermission` takes three strings, `requestPermission("granted", path, "readwrite")`: the element whose `change` hears `granted` or `denied`, a `doc:/` path, and `"read"` or `"readwrite"`
```

## `type-save-file-argument`

```contract
component A:
  action go:
    saveFile("out", "app:/data/a.json")
  view:
    button press=go:
      text "a"
```

```text
3:5 [type-save-file-argument] `saveFile` takes three strings, `saveFile("export-file", "app:/data/export.json", "export.json")`, or the text to save, `saveFile("export-file", text=body, suggestedName="note.md")`
```

## `type-arrow-position`

```contract
component A:
  view:
    text round(x => 1).toString()
```

```text
3:16 [type-arrow-position] an arrow function is only the callback of `map`, `filter` or `sortBy`: `xs.map((item, index) => …)`, `sortBy(xs, item => key)`
```

## `type-arrow-parameters`

```contract
component A:
  resource xs = xs() as shape number[]
  view:
    text xs.map((a, a) => a).join(",")
```

```text
4:17 [type-arrow-parameters] a `map` callback takes the item and its index, two different names at most: `(item, index) => …`
```

## `type-callback-view`

```contract
component A:
  resource xs = xs() as shape string[]
  view:
    text xs.map(x => Row(label=x)).join("")
```

```text
4:22 [type-callback-view] a callback returns one value, not a view: repeat `Row` with `for x in xs key=x.id` under its parent
```

## `type-refused-idiom`

```contract
component A:
  resource xs = xs() as shape number[]
  view:
    text reduce(xs, (a, x) => a + x, 0).toString()
```

```text
4:10 [type-refused-idiom] `reduce` is refused (LLP 1017.003): a total is `sum(xs)`, or `sum(xs.map(x => …))` over a field; compute any other fold in the data source and hand the view the result
```

## `type-geometry-outside-action`

```contract
component A:
  derive h = frame("box").height
  view:
    column id="box":
      text h.toString()
```

```text
2:14 [type-geometry-outside-action] `frame` reads layout, which only an action may do: a derive, a view or a `fn` that read it would feed layout back into the tree it lays out (LLP 1051.000 D2, LLP 1039 D5)
```

## `type-data-selector`

```contract
component A:
  state count = 0
  action read:
    count = querySelectorAll("button").length
  view:
    button press=read:
      text count.toString()
```

```text
4:30 [type-data-selector] `querySelectorAll` accepts only `[data-word~="value"]` (LLP 1075.003 §9.1)
```

## `type-measure-literal-id`

```contract
component A:
  state target = "box"
  state h = 0
  action size:
    h = measure(target).height
  view:
    button press=size:
      text h.toString()
```

```text
5:17 [type-measure-literal-id] `measure`'s id is written as a string literal: the runner answers it before the action runs (LLP 1051.000 D2)
```

## `type-record-missing`

```contract
type Fields = {
  title: string,
  pinned: bool,
}
component A:
  derive f = Fields(title="a")
  view:
    text f.title
```

```text
6:14 [type-record-missing] `Fields(…)` names every field, and `pinned` is missing: a field is never defaulted; `base with { field: value }` copies the rest from `base`
```

## `type-record-unknown-field`

```contract
type Fields = {
  title: string,
}
component A:
  derive f = Fields(title="a", body="b")
  view:
    text f.title
```

```text
5:32 [type-record-unknown-field] `Fields` has no field `body`; its fields are title
```

## `type-record-duplicate`

```contract
type Fields = {
  title: string,
}
component A:
  derive f = Fields(title="a", title="b")
  view:
    text f.title
```

```text
5:32 [type-record-duplicate] `title` is given twice in `Fields(…)`
```

## `type-record-base`

```contract
type Fields = {
  title: string,
}
component A:
  state name = "a"
  derive f = name with { title: "b" }
  view:
    text f.title
```

```text
6:14 [type-record-base] `with { … }` updates a record value, given `string`
```

## `type-fn-shape-name`

```contract
type Fields = {
  title: string,
}
fn Fields(title: string) -> string = title
component A:
  view:
    text "a"
```

```text
4:1 [type-fn-shape-name] `fn Fields` has a shape's name, and `Fields(field=…)` builds that shape: pick another
```

## `type-let-shadow`

```contract
component A:
  state n = 0
  action go:
    let n = 1
  view:
    text "a"
```

```text
4:9 [type-let-shadow] `n` is already a state here: a `let` never shadows a name in scope; give the local its own name
```

## `type-let-duplicate`

```contract
component A:
  state n = 0
  action go:
    let a = 1
    let a = 2
    n = a
  view:
    text "a"
```

```text
5:9 [type-let-duplicate] `a` is already declared by the `let` on line 4: a block declares a local once; give this value its own name
```

## `type-let-reassign`

```contract
component A:
  state n = 0
  action go:
    let a = 1
    a = 2
  view:
    text "a"
```

```text
5:5 [type-let-reassign] `a` is the `let` on line 4, and a local is never reassigned: choose its value where it is bound, `let a = cond ? this : that`; or give the new value its own `let`, or make `a` a `state`
```

## `type-let-before-declaration`

```contract
component A:
  state n = 0
  action go:
    n = a
    let a = 1
  view:
    text "a"
```

```text
4:9 [type-let-before-declaration] `a` is read before the `let` on line 5 declares it: a local is visible only to the statements after it
```

## `type-set-selection-range`

```contract
component A:
  state at = 0
  action jump(k: string):
    setSelectionRange("editor", "4")
  view:
    textarea id="editor" value="text" keydown=jump
```

```text
4:5 [type-set-selection-range] `setSelectionRange("id", start, end)` or `setSelectionRange("id", start, end, "backward")`: the node's `id`, the UTF-16 offsets, and optionally `forward`, `backward` or `none`
```

## `type-sound-undeclared`

```contract
component A:
  action go:
    playSound("assets/kick.wav")
  view:
    button "go" press=go
```

```text
3:15 [type-sound-undeclared] `assets/kick.wav` is not a declared sound; declare it at the top level: `sound "assets/kick.wav"`
```

## `type-play-sound`

```contract
component A:
  action go:
    playSound(src, gain=1.5)
  state src = "assets/kick.wav"
  view:
    button "go" press=go
```

```text
3:25 [type-play-sound] `gain=1.5` is outside 0–1: a gain is a linear multiplier, 1 the file's own level
```

## `type-sequence-play`

```contract
component A:
  state on = false
  sequence s when on:
    play([])
  view:
    text "a"
```

```text
4:10 [type-sequence-play] `play` needs `bpm=` or `clock=`: `play(tracks, bpm=120, from=-4, countIn=clicks, ended=finished)`: a list of tracks, then `bpm=` (beats a minute), `from=` (the beat at the start; below 0 a count-in), `countIn=` (steps played once over `[from, 0)`), `clock=` (a MIDI input to follow instead: `bpm=` is then its tempo until enough ticks came), `clockOut=` and `ended=` by name
```

## `type-send-midi`

```contract
component A:
  action go:
    sendMIDI("out", [144, 60, 100, 62, 100])
  view:
    button "go" press=go
```

```text
3:21 [type-send-midi] byte 4 is 62, a data byte where a status byte belongs (no running status): `sendMIDI(output, [144, 60, 100], at=performanceNow() + 100)` (144 is 0x90, a note-on on channel 1): an output's `id` from `exactMIDI().outputs`, the bytes of one or more whole MIDI 1.0 messages (no running status, no SysEx), then `at=` (runner milliseconds, now if left out) by name
```

## `type-request-midi-access`

```contract
component A:
  action go:
    requestMIDIAccess(true)
  view:
    button "go" press=go
```

```text
3:5 [type-request-midi-access] `requestMIDIAccess()` takes no arguments: it asks for the MIDI ports `exactMIDI()` answers
```

## `type-child-resource`

```contract
component A:
  view:
    B()
component B:
  state on = false
  sequence s when on:
    play([], bpm=120)
  view:
    text "b"
```

```text
6:3 [type-child-resource] only the root, the root file's first component, may declare a `sequence`; `B` is a child. Move `sequence s` into the root and pass what `B` needs as props
```

## `type-prop-hides-fn`

```contract
fn pick(xs: string[], i: number) -> string = match xs.at(i) { case some(s) => s, case none => "" }
component A:
  state chosen = ""
  action go(s: string):
    chosen = s
  view:
    B(pick=go)
component B:
  props:
    pick: action
  view:
    button "b" press=pick("b")
    text pick(["a"], 0)
```

```text
10:5 [type-prop-hides-fn] rename the action prop `pick` (as in `onPick`) or `fn pick`: in `B` the call `pick(…)` at line 13 cannot be both the prop and the fn
```

## `type-handler-action`

```contract
component A:
  state v = ""
  action go(s: string):
    v = s
  view:
    B()
component B:
  view:
    button "go" press=go("x")
```

```text
9:23 [type-handler-action] `go` is an action of `A`, not in `B`'s scope: `press=` names an action of its own component or an `action` prop; pass it as one (`go: action` under `props`, `go=go` at the use) or `provide` it
```

## `type-frame-command`

```contract
component A:
  action back:
    traverseHistory("tab", "back")
  view:
    iframe "https://example.com" id="tab" partition="work"
    button "back" press=back
```

```text
3:28 [type-frame-command] `traverseHistory("frame-id", delta)`: the iframe's `id` and how far to move through its history, -1 back, 1 forward
```

## `type-resource-for-list`

```contract
type G = {
  phase: string,
}
component A:
  state url = "a"
  resource got = receive(u) for u in url as shape G
  view:
    text "a"
```

```text
6:38 [type-resource-for-list] `got`'s `for` needs a list, given `string`
```

## `type-resource-for-key`

```contract
type G = {
  phase: string,
}
type R = {
  id: number,
}
component A:
  state rows = [R(id=1)]
  resource got = receive(r.id) for r in rows as shape G
  view:
    text "a"
```

```text
9:32 [type-resource-for-key] `got`'s elements are `R`: add `key=r.<its id field>`, a string, number or bool no two elements share
```
