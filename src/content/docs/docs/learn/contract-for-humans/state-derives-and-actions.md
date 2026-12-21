---
title: "状態（state）、派生値（derive）、アクション"
description: "アクションが実行前の状態（state）を読み取る理由、let やネストされたアクションの仕組み、永続化される設定、および評価制限について説明します。"
---
コンポーネントのデータには 3 種類の名前があります。

- `state` はコンポーネントが保持し、アクションによって変更される値です。
- `derive` は他の値から計算される値です。元の値が変化すると自動的に更新され、直接代入することはできません（`type-assign-not-state`）。
- `action` は状態（state）を変更します。押下、キー入力、タイマー、またはレスポンスによって呼び出されます。

## アクションは実行前の状態（state）を読み取ります

アクション内のすべての読み取りはアクション開始時点の状態（state）を参照し、すべての書き込みはアクション終了時に反映されます。そのため、コンパイラはアクション内で状態（state）に書き込んだ後にその状態（state）を読み取る処理を拒否します（`analyze-read-after-assign`）。後の行で読み取る値を保持するには `let` を使用してください。

```contract
component App:
  state count = 0
  state history: number[32] = []
  action add(n: number):
    if n <= 0:
      count = 0
    elif n > 100:
      count = 100
    else:
      let next = count + n
      count = next
      history = history.concat([next]).slice(-31)
  action reset:
    add(0)
  view:
    column(gap=8):
      text(`${count}`)
      button("Add one", press=add(1))
      button("Reset", press=reset)
```

- `let` は値に名前を付けます。再代入することはできず（`type-let-reassign`）、`if` の各分岐はそれぞれ独自の `let` 名を持ちます。
- アクションは `reset` が `add` を呼び出すように、別のアクションを呼び出せます。ただし、直接または他のアクションを経由して自分自身を呼び出すことはできません（`syntax-call-cycle`）。
- `if`、`elif`、`else`、`match` は実行する文を選択します。

## 起動をまたいで設定を保持する

[設定を保存するホスト](/exact-docs-ja/docs/learn/data/#save-a-small-value)でアプリ起動をまたいで値を保持するには、状態（state）に `persist` を追加します。永続化できるのはルートコンポーネントの状態（state）のみです（`type-persist-child`）。数値、文字列、真偽値、またはそれらのオプション型やリストを使用してください（`type-persist-type`）。レコードについては、[リソースとミューテーション](/exact-docs-ja/docs/learn/contract-for-humans/resources-and-mutations/)を参照してください。

```contract
component App:
  state units = "C" persist
  action use(u: string):
    units = u
  view:
    row(gap=8):
      button("Celsius", press=use("C"))
      button("Fahrenheit", press=use("F"))
      text(`Showing °${units}`)
```

## 評価の上限

1 つのアクションや 1 つの派生値（derive）の更新など、1 回の評価で実行できるリストステップは最大 65,536 回です。コンパイラは、状態（state）のリストに最大長が設定されていない場合など、派生値（derive）やアクションがこの上限内に収まることを証明できないときに警告を出します（`lower-termination-bound`）。`state items: Item[256] = []` のように状態（state）に上限付きの型を指定するか、反復処理の前に `slice` でリストを制限してください。実行時に別の派生値（derive）を読み取る派生値（derive）は 1 階層ネストし、ネストは 64 階層で停止します。
