---
title: "時刻とローカライズ"
description: "タイマーの実行、exactTime による日時の取得、日付や数値のフォーマット、コンパイラを使った翻訳のチェックを説明します。"
---
## タイマー

`task` が唯一のタイマーであり、宣言できるのはルートコンポーネント（`app.contract` の最初のコンポーネント）のみです（`type-child-resource`）。`every(ms, action)` はアクションを繰り返し呼び出し、`after(ms, action)` は 1 回だけ呼び出します。`mount` を指定したタスクはアプリの起動時に開始します。`when cond` は条件が true の間だけタスクを実行するため、状態（state）を使ってタスクを開始・停止できます。

```contract
component App:
  state now = 0
  state saved = false
  task tick mount:
    every(1000, step)
  task hide when saved:
    after(2000, clear)
  action step:
    now = performanceNow()
  action save:
    saved = true
  action clear:
    saved = false
  view:
    column(gap=8):
      text(`Seconds since launch: ${floor(now / 1000)}`)
      button("Save", press=save)
      if saved:
        text("Saved", role="status")
```

`performanceNow()` はアプリが起動してからの経過時間（ミリ秒）を返すため、タイマーでこれを状態（state）に保存すると、その状態（state）を読み取る派生値（derive）がティックごとに更新されます。`wait=idle` などのタイマーオプションについては `contract vocab timers` を実行してください。

## 日付

`exactTime()` は起動時に設定される組み込みのホスト情報です。`epochAtZero` は 1970 年からの起動時刻（ミリ秒）、`utcOffset` はユーザーのタイムゾーンのオフセット（分）です。組み込みかつ同期的に取得されるため、`resource time = exactTime()` は `as shape` なしで型を推論し、`match` なしで `time.epochAtZero` と `time.utcOffset` を直接読み取れます。現在時刻は `epochAtZero + performanceNow()` です。

```contract
component App:
  state now = 0
  resource time = exactTime()
  derive shown = time.epochAtZero + now
  task tick mount:
    every(60000, step)
  action step:
    now = performanceNow()
  view:
    column(gap=4):
      text(formatDate(shown, time.utcOffset, "medium"))
      text(formatDay(shown, shown, time.utcOffset, "day"))
      text(formatDate(shown, time.utcOffset, "iso"))
```

中央の行は `formatDay` が `shown` を自分自身と比較するため「Today」と表示されます。最後の行は同じ日付を ISO 形式の日付キーとして返します。

| 関数 | 結果 |
| --- | --- |
| `formatDate(ms, offset, style)` | 日付。スタイル: `"medium"`、`"month-year"`、`"month-day"`、`"iso"`（`2026-03-14`、その日のキー）。 |
| `formatDay(then, now, offset, style)` | 「Today」、「Yesterday」、「Tomorrow」、または日付。スタイル: `"day"`、`"day-time"`、`"list"`、`"section"`。 |
| `formatTime(ms, offset, style)` | 時刻。スタイル: `"short"`、`"2-digit"`。 |
| `formatNumber(n, style, ...)` | `formatNumber(n, "decimal", 1)`、`formatNumber(n, "percent")`、`formatNumber(n, "compact")`、または `formatNumber(n, "currency", "USD")`。 |

## 翻訳テキスト

コンパイラは翻訳テキストをチェックしますが、まだどのホストでも実行されません。`exact check` はすべてのホストに対して `t` と `setLocale` を拒否します。

`app.contract` と同じ場所に、各言語の文字列テーブルを `strings/<locale>.json` として配置します。各テーブルはキーとテキストのフラットなオブジェクトであり、テキスト内の `{name}` はプレースホルダーです。`t("key", name=value)` はアプリのロケールに応じたテキストを表示します。

```json strings/en.json
{
  "greeting": "Hello, {name}",
  "switch": "Deutsch"
}
```

```json strings/de.json
{
  "greeting": "Hallo, {name}"
}
```

```contract
component App:
  state name = "Guest"
  action german:
    setLocale("de")
  view:
    column(gap=8):
      text(t("greeting", name=name))
      button(t("switch"), press=german)
```

- ベースとなるテーブルは、`app.json` で `"strings": { "base": "de" }` のように別の言語を指定しない限り `en` です。別のテーブルにキーが存在しない場合は、ベーステーブルのテキストが表示されます。
- コンパイラはすべての `t` 呼び出しをベーステーブルと照合し、ベーステーブルにないキーやプレースホルダーが他のテーブルに含まれている場合は拒否します（`strings-unknown-key`、`strings-placeholder`）。
- `setLocale("de")` は言語を切り替え、`setLocale("")` はホストの言語に戻します。
