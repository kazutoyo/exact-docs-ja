---
title: "構文"
description: "構文解析エラー（単位付きのクォートされていない値、不正な位置の provide・slot・task 構文、重複宣言、廃止されたキーワードやメソッド構文、深すぎる式のネスト）を解説します。"
---
## `syntax-expression-depth`

```contract
component A:
  derive d = (((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((((1)))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))))
  view:
    text "a"
```

```text
2:78 [syntax-expression-depth] expressions nest more than 64 deep here: name the inner ones with `derive`
```

## `syntax-unquoted-length`

```contract
component A:
  view:
    column width=10foo:
      text "a"
```

```text
3:18 [syntax-unquoted-length] `width=10foo` needs quotes: a value with a unit is a string, `width="10foo"` (a bare number is pixels)
```

## `syntax-missing-prop`

```contract
component A:
  view:
    B()
component B:
  props:
    label: string
  view:
    text label
```

```text
3:5 [syntax-missing-prop] `B` needs `label`
```

## `syntax-writes-clause`

```contract
component A:
  state n = 1
  action bump writes n:
    n = 2
  view:
    text "a"
```

```text
3:15 [syntax-writes-clause] `bump`'s effects are inferred from its body: delete the `writes` clause
```

## `syntax-child-request-place`

```contract
type S = {
  id: string,
}
component A:
  state ks = ["a"]
  view:
    column:
      for k in ks key=k:
        Row()
component Row:
  resource s = s() as shape S
  view:
    text s.id
```

```text
9:9 [syntax-child-request-place] `Row` owns a request (a `resource` or `mutation`), and this use sits in a `for` row, an optional `match` arm or a tab panel, whose instances no root row can own yet: use `Row` outside them or under an `if` or a view `match` arm, or declare the request in the root and pass its value and the actions that send it as props
```

## `syntax-persist-derive`

```contract
component A:
  state x = 1
  derive d = x persist
  view:
    text "a"
```

```text
3:16 [syntax-persist-derive] a derive is recomputed from what it reads, so `derive d` has nothing to keep: write `persist` on the `state` it reads
```

## `syntax-task-start`

```contract
component A:
  state n = 1
  action tick:
    n = n + 1
  task t:
    after(60, tick)
  view:
    text "a"
```

```text
5:9 [syntax-task-start] `task t` starts at `mount`, or while a condition holds: `when cond`, `when cond key=expr` or `key=expr`
```

## `syntax-missing-provide`

```contract
component App:
  view:
    column:
      Label(text="a")
component Label:
  props:
    text: string
  inject:
    accent: string
  view:
    text text color=accent
```

```text
4:7 [syntax-missing-provide] `Label` injects `accent`, and no component above this use provides it: in this component or one that uses it, write a `provide` section with `accent = …` indented under it
```

## `syntax-provide-in-view`

```contract
component App:
  view:
    column:
      provide accent = "#fff":
        Label()
component Label:
  inject:
    accent: string
  view:
    text accent
```

```text
4:7 [syntax-provide-in-view] `provide` is a component section, not a view node: write `provide` beside `props` and `inject`, with `accent = …` (or `accent` alone, for the value of that name) indented under it; it reaches the component's whole view
```

## `syntax-no-slot`

```contract
component App:
  view:
    column:
      Plain():
        text "under"
component Plain:
  view:
    text "plain"
```

```text
5:9 [syntax-no-slot] `Plain` declares no `slot`, so nothing can be indented under it
```

## `syntax-children-without-slot`

```contract
component App:
  view:
    column:
      children
```

```text
4:7 [syntax-children-without-slot] `children` belongs in a component that declares `slot`
```

## `syntax-expected-step`

```contract
test "t":
  jump "a"
component A:
  view:
    text "a"
```

```text
2:3 [syntax-expected-step] expected `tap`, `type`, `pick`, `clock`, `fold`, `rotate`, `keyboard`, `await`, `resize`, `reload`, `close`, `back`, `screenshot`, `prefer`, `request`, `expect`, or a launch line (`size`, `stored`, `epoch`, `time-zone`, `locale`, `seed`, `fresh`, `before data`), found `jump`
```

## `syntax-empty-block`

```contract
component A:
  view:
    if true:
    text "always"
```

```text
3:5 [syntax-empty-block] `if` needs a non-empty indented body
```

## `syntax-duplicate-declaration`

```contract
component A:
  props:
    a: string
  props:
    b: string
  view:
    text "a"
```

```text
4:3 [syntax-duplicate-declaration] component section `props` is declared twice; first declared at 2:3
```

## `syntax-contract-block`

```contract
component A:
  contract:
    has text "first"
  view:
    text "a"
```

```text
2:3 [syntax-contract-block] a component's `contract` section is not part of Contract: write the assertions as `test` blocks in `app.test.contract` (LLP 1017 P7)
```

## `syntax-continuation-indent`

```contract
component A:
  view:
    column gap=8:
      text "a"
    width=40
```

```text
5:5 [syntax-continuation-indent] `width=` continues an element's attributes only on a line indented deeper than the element's; a child begins with a tag or component name
```

## `syntax-named-argument`

```contract
component App:
  view:
    canvas surface=world(seed: 7)
```

```text
3:30 [syntax-named-argument] named arguments use `seed=value`, not `seed: value`
```

## `syntax-call-cycle`

```contract
component A:
  state n = 1
  action go:
    n = 2
    go()
  view:
    button press=go:
      text "a"
```

```text
5:5 [syntax-call-cycle] calling `go` comes back to an action already on the way: go → go; an action never calls itself, directly or through others
```

## `syntax-call-target`

```contract
component App:
  state n = 1
  view:
    Child(cb=n + 1)
component Child:
  props:
    cb: action
  state m = 0
  action go:
    cb()
  view:
    button press=go:
      text "a"
```

```text
4:14 [syntax-call-target] `cb` is called by an action, so it must name an action, as `cb=act` or `cb=act(args)` does
```

## `syntax-keyframe-selector`

```contract
keyframes grow:
  halfway opacity=1
component A:
  view:
    text "a"
```

```text
2:3 [syntax-keyframe-selector] a keyframe starts with `from`, `to` or a percentage (`50%`), found `halfway`
```

## `syntax-method-call`

```contract
component A:
  resource xs = xs() as shape number[]
  view:
    text xs.reduce(x => x * 2).toString()
```

```text
4:13 [syntax-method-call] `.reduce(…)` is a method call: `reduce` is refused (LLP 1017.003): a total is `sum(xs)`, or `sum(xs.map(x => …))` over a field; compute any other fold in the data source and hand the view the result
```

## `syntax-method-form`

```contract
component A:
  state s = " a "
  view:
    text trim(s)
```

```text
4:10 [syntax-method-form] write `s.trim()`: `trim` is called on its value, as the web's method is
```

## `syntax-method-shadowed`

```contract
fn trim(s: string) -> string = "x"
component A:
  state s = " a "
  view:
    text s.trim()
```

```text
5:12 [syntax-method-shadowed] rename this file's `trim`: `.trim(…)` is the built-in method, as in TypeScript, where a function named `trim` never replaces it
```

## `syntax-list-type`

```contract
type S = {
  xs: list<number>,
}
component A:
  view:
    text "a"
```

```text
2:7 [syntax-list-type] write `number[]`: a list type is `T[]`, as in TypeScript
```

## `syntax-map-view`

```contract
component A:
  resource xs = xs() as shape string[]
  view:
    column:
      map(xs, x => text x)
```

```text
5:7 [syntax-map-view] `map` makes a value, not view nodes: repeat children with `for x in xs key=x.id` (LLP 1017.003)
```

## `syntax-view-keyword`

```contract
component A:
  state n = 0
  view:
    when n > 0:
      text "a"
```

```text
4:5 [syntax-view-keyword] a view chooses with `if`: write `if <condition>:`, and `elif` for `else when`
```

## `syntax-match-default`

```contract
component A:
  state name = "b"
  derive label = match name { case "a" => "first", else => "other" }
  view:
    text label
```

```text
3:52 [syntax-match-default] write `case _ =>` for the default match arm
```

## `syntax-else-keyword`

```contract
component A:
  state n = 0
  action a:
    if n > 0:
      n = 1
    else when n < 0:
      n = 2
  view:
    text "a" press=a
```

```text
6:10 [syntax-else-keyword] write `elif`
```

## `syntax-callback-view`

```contract
component A:
  resource xs = xs() as shape string[]
  view:
    text xs.map(x => text x).join("")
```

```text
4:22 [syntax-callback-view] a callback returns one value, not a view node: repeat children with `for x in xs key=x.id` under their parent
```

## `syntax-expected-statement`

```contract
component A:
  state on = false
  action play:
    on = true
  action toggle:
    play
  view:
    button "t" press=toggle
```

```text
6:5 [syntax-expected-statement] write `play()` to call the action or command `play`; a name alone is not a statement (`play = expr` assigns a state)
```

## `syntax-resource-for-with`

```contract
type G = {
  phase: string,
}
component A:
  state urls = ["a"]
  resource got = receive(u) for u in urls with "x" as shape G
  view:
    text "a"
```

```text
6:43 [syntax-resource-for-with] a resource over a list takes no `with`: write the context among the call's arguments
```

## `syntax-resource-for-else`

```contract
type G = {
  phase: string,
}
component A:
  state urls = ["a"]
  resource got = receive(u) for u in urls as shape G else empty()
  view:
    text "a"
```

```text
6:54 [syntax-resource-for-else] a resource over a list takes no `else`: each element shows its shape's zero until its answer
```
