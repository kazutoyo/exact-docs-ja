---
title: "インポートとブロック"
description: "Contract ではないファイルや専用パスが必要なファイルのインポート、および task・sequence・style ブロックの本体に関するエラーを解説します。"
---
## `contract-no-imports`

```contract
use theme from "./theme.ts"
component A:
  view:
    text "a"
```

```text
1:1 [contract-no-imports] `use … from "./theme.ts"` is not admitted: only a `.contract` file may be used — data comes from the app's Rust data source and formatting from the stdlib roster (LLP 1004 D4)
```

## `contract-task-body`

```contract
component A:
  state n = 1
  action tick:
    n = n + 1
  task t mount:
    later(60, tick)
  view:
    text "a"
```

```text
6:10 [contract-task-body] a task body is `every(ms, action)`, `every(frame, action)`, `after(ms, action)` or `change(action)` with `key=`
```

## `contract-style-literal`

```contract
style Card:
  padding=16 gap=n
component A:
  view:
    text "a"
```

```text
2:14 [contract-style-literal] `gap` in `style Card` must be a literal: a style is constant, and a node's own attribute may compute
```

## `contract-use-unresolved`

この例では、ファイルパスを指定せずにソーステキストを `contract::compile` に渡しています。ファイルをビルドする場合、コンパイラはそのファイルを基準にインポートを解決します。

```contract
use Row from "./row.contract"
component A:
  view:
    text "a"
```

```text
1:1 [contract-use-unresolved] `use Row from "./row.contract"` needs this file's own path to resolve: compile it with `contract build <file>` (`compile_path`)
```

## `contract-sequence-body`

```contract
component A:
  state on = false
  action go:
    on = true
  sequence s when on:
    every(100, go)
  view:
    text "a"
```

```text
6:5 [contract-sequence-body] `every(…)` is not `play`: a sequence body is one `play(tracks, bpm=…)`: the tracks, then `bpm=` (or `clock=`), `from=`, `countIn=`, `clockOut=` and `ended=` by name
```
