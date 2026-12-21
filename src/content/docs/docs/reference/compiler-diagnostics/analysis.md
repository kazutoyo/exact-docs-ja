---
title: "解析"
description: "解析エラー（未知のアクション、ハンドラーとアクションのアリティ不一致、ルートコンポーネント外での props や routes、クロックを読み取るタスクゲートやシーケンス）を解説します。"
---
## `analyze-unknown-action`

```contract
component A:
  state n = 1
  view:
    button press=n:
      text "a"
```

```text
4:12 [analyze-unknown-action] `n` is not an action
```

## `analyze-handler-arity`

```contract
component A:
  state n = 1
  action set(v: number):
    n = v
  view:
    button press=set:
      text "a"
```

```text
6:12 [analyze-handler-arity] `press=set` calls `set` with nothing; declare `action set`, or `action set(event: MouseEvent)` for its `MouseEvent`
```

## `analyze-root-props`

```contract
component A:
  props:
    x: number
  view:
    text "a"
```

```text
1:1 [analyze-root-props] the root component (the first in the file) takes no props
```

## `analyze-task-delay-clock`

```contract
component App:
  state count = 0
  action retry:
    count = count + 1
  task backoff key=count:
    after(performanceNow(), retry)
  view:
    text count.toString()
```

```text
6:11 [analyze-task-delay-clock] `task backoff`'s computed `after` delay reads `performanceNow()`. Use a duration from state such as `after(backoffMs, …)`. The timer measures from the commit that arms it.
```

## `analyze-task-gate-clock`

```contract
component A:
  state n = 1
  action tick:
    n = n + 1
  task t when performanceNow() < 1000:
    every(60, tick)
  view:
    text "a"
```

```text
5:15 [analyze-task-gate-clock] `task t`'s gate reads `performanceNow()`. A gate is read at commits, not as the clock moves, so an `after` gated on `performanceNow()` cannot be dropped before it fires, and an `every` stops up to an interval late. Gate on state (`toast != ""`) and let `after(5000, …)` measure the time
```

## `analyze-action-arity`

```contract
component A:
  state n = ""
  action pick(id: string):
    n = id
  provide:
    press = pick
  view:
    Row()
component Row:
  inject:
    press: action
  view:
    button press=press testId="r":
      text "r"
```

```text
13:18 [analyze-action-arity] `Row.press` requires 0 (or 1, the last its `MouseEvent`) action parameter(s), but this binding to `pick` supplies 0 of its 1
  11:5: action interface declared here
  6:5: bound to `pick` here; 1 parameter(s) remain
```

## `analyze-routes-not-root`

```contract
routes nav:
  home "/"
type Shared = {
  label: string,
}
```

```text
1:1 [analyze-routes-not-root] `routes` belongs to the app's root file
```

## `analyze-sequence-clock`

```contract
component A:
  state on = false
  sequence s when on:
    play([], bpm=60 + performanceNow())
  view:
    text "a"
```

```text
4:18 [analyze-sequence-clock] `sequence s`'s `bpm` reads `performanceNow()`. `play`'s arguments are re-read at commits, not as the clock moves; the runner times each step from the beat, so say where in the pattern a step falls (`beat=`), not when
```
