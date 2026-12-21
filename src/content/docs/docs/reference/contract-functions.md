---
title: "Contract 関数のルール"
description: "各標準 Contract 関数の戻り値と使用例、およびコレクションを読み書きする構文を参照します。"
---
## 標準関数と組み込み関数

現在の `stdlib` の全名前一覧は以下のとおりです。`T` と `U` は型チェッカーによって強制されるジェネリックな関係を表しており、ユーザーが宣言できる型パラメーターではありません。シグネチャは記述時の形式であり、ローカライズの内部的なローワリング後のシグネチャは異なります。これらのいずれかの名前を持つアプリの `fn` は、グローバル変数の上に宣言された JavaScript 関数と同様に、すべての自由呼び出し（`indexOf(xs, x)`）でそれをシャドウします。そのため、後から名前一覧に追加された名前が、先にそれを宣言していたアプリを壊すことはありません。メソッド呼び出し（`xs.indexOf(x)`、`s.length`）は常に組み込みの実装になるため、同じ名前の `fn`、`shape`、またはアクションを宣言しつつメソッドとしても呼び出すファイルは拒否されます（`syntax-method-shadowed`）。そうしないと、TypeScript のメソッドでは起こらない「アプリ側の関数への到達」が発生してしまうためです。

`contract vocab <name>` は、これらの表から 1 つの関数のエントリ（その行と例）を一覧のシグネチャと並べて出力します。したがって、ここの行に書かれていることがそのまま `vocab` の出力内容になります。一覧のすべての関数には行と例があり、`` `call` is `value` `` の形式で書かれた各例は実際に成り立ちます（Contract のテストがそれらを評価します）。`x.f(…)` と書かれた行は、Web のメソッドと同様に第 1 引数に対して呼び出され、それ以外は関数として呼び出されます。

| 呼び出し | 結果 / 制限 | 例 |
| --- | --- | --- |
| `performanceNow()` | アプリの今回の起動からのランナーのクロック上のミリ秒です（起動ごとに 0 から再開します。エージェント配下では 0 から始まるドライバーのクロックです）。これは Web の `performance.now()` に相当し、`Date.now()` ではありません。日時は `resource time = exactTime() as shape T` を宣言した上で `time.epochAtZero + performanceNow()` となり、保存または送信する値にはこの合計を使用します（[Exact 2 タイマーレシピ](https://exact.expo.dev/docs/exact2/recipes/timer-that-survives-relaunch)）。`now()` は両方の修正候補とともに拒否されます（`type-now-renamed`）。読み取りはレンダーをスケジュールせず、これを読み取る派生値（derive）も時間経過だけでは再評価されません（いつ再評価されるかはホストのクロックに依存します）。そのため、クロックに追従する値はタイマーから取得し、`task … every` アクションが書き込む状態（state）に時刻を保持してください。 | タイマーのアクション内における `performanceNow() - startedAt` は、`startedAt` からの経過ミリ秒数になります |
| `formatTime(ms, offsetMinutes, "short" or "2-digit")` | 文字列です。[フォーマットロケール](/exact-docs-ja/docs/reference/contract-functions/#formatting-by-locale)で、UTC より東への固定オフセットを使用します（`exactTime().utcOffset` が現在のタイムゾーンのオフセットであり、変更されると再応答されます）。`"short"` は `Intl.DateTimeFormat` の `{ timeStyle: "short" }`、`"2-digit"` は `{ hour: "2-digit", minute: "2-digit" }` であり、各ロケール固有のパターンになります（en-US では `01:02 AM`、zh-TW では `凌晨01:02`）。 | `formatTime(1790000000000, 0, "short")` は `"2:13 PM"`、`formatTime(3720000, 0, "2-digit")` は `"01:02 AM"` になります |
| `formatDate(msOrDayKey, offsetMinutes, "medium" or "month-year" or "month-day" or "iso")` | 文字列です。フォーマットはリテラルの選択肢であり、`or` を含む式ではありません。`"medium"` は `Intl.DateTimeFormat` の `{ dateStyle: "medium" }`、`"month-year"` は `{ month: "long", year: "numeric" }`、`"month-day"` は `{ month: "short", day: "numeric" }` です（en-US では `Sep 21`、de では `21. Sept.`）。数値の場合はオフセットでシフトされたエポックミリ秒であり、`"iso"` はそのウォールタイムにおける日付（整数分オフセットでの `toISOString` の日付部分。端数オフセットのサブミリ秒のウォールタイムは再度切り捨てられません）になります。文字列の場合は ASCII 数字の厳密な `YYYY-MM-DD` 形式かつ 0001〜9999 年の実在するグレゴリオ暦の日付でなければならず、オフセットに関係なくその暦日を保持します。無効な入力、1〜9999 年の範囲外の年、非有限のオフセット、または ±1080 分の範囲外のオフセットの場合、どのスタイルでも `""` を出力します（[Exact 2 日付レシピ](https://exact.expo.dev/docs/exact2/recipes/dates-and-days)）。 | `formatDate("2026-10-16", 0, "medium")` は en-US で `"Oct 16, 2026"` になります |

| `formatDay(then, now, offsetMinutes, "day" or "day-time" or "list" or "section")` | 文字列です。[フォーマットロケール](/exact-docs-ja/docs/reference/contract-functions/#formatting-by-locale)で、`now` の日から見た `then` の日を同じオフセット上で名前付けします（暦日ベースのため、その間の DST 変更は適用されません）。en-US では、`"day"` は `Today`、`Yesterday`、`Tomorrow`、それ以外は `formatDate` の `"medium"` になります。`"day-time"` はそれに ` at ` と `formatTime` の時刻を追加します（`Today at 4:42 PM`、`Oct 11, 2026 at 4:42 PM`）。`"list"` は Mail や Notes の一覧ラベルで、今日なら時刻、昨日なら `Yesterday`、2〜6 日前なら曜日、それ以外は `10/11/26`（未来の日付も同様）になります。`"section"` はチャットの日付セパレーターで、`Today`、`Yesterday`、`Tomorrow`、前後 2〜6 日なら曜日、それ以外は `Thu, Oct 15`（`now` の年と異なる場合は年を付けて `Sun, May 4, 2025`）になります。純粋関数であり、`now` はアプリが刻むクロックです（[Exact 2 日付レシピ](https://exact.expo.dev/docs/exact2/recipes/dates-and-days)）。いずれかの時刻が 1〜9999 年の範囲外の場合は `""` になります。 | `formatDay(1790000000000, 1790000000000 + 86400000, 0, "day")` は `"Yesterday"` になります |
| `formatNumber(n, "compact")` | 文字列です。許可された決定論的なコンパクト形式です（`1.2K`）。 | `formatNumber(1249, "compact")` は `"1.2K"` になります |
| `formatNumber(n, "decimal")`, `formatNumber(n, "decimal", digits)`, `formatNumber(n, "percent")`, `formatNumber(n, "currency", "USD")` | 文字列です。[フォーマットロケール](/exact-docs-ja/docs/reference/contract-functions/#formatting-by-locale)における `Intl.NumberFormat` の決定論的フォーマットです。en-US では、`"decimal"` は桁区切り付きで小数点以下最大 3 桁（`1,234.567`）となり、0〜100 の整数リテラル `digits` を指定すると厳密にその桁数になります（`minimumFractionDigits` と `maximumFractionDigits` の両方が `digits`：`formatNumber(1, "decimal", 1)` は `1.0`、de では `1,0`）。`"percent"` は 100 倍して小数桁なしになります（`0.256` は `26%`）。`"currency"` は ISO 4217 コードリテラルを受け取り、その記号と小数桁で出力します（`$1,481.47`、`-$5.00`、`¥1,235`、`CHF 5.00`。対象コードは USD、EUR、GBP、JPY、CNY、INR、CAD、AUD、NZD、HKD、SGD、CHF、SEK、NOK、DKK、PLN、MXN、BRL、KRW、ZAR、TWD、ILS、PHP、VND です）。いずれも `Intl` と同様に値の最短 10 進桁をゼロから離れる方向に四捨五入し（`toFixed` が `1.00` とするところで `1.005` は `$1.01`）、負のゼロ（`-0`）には符号を付けます。`NaN` および無限大は `""` を出力します。通貨コードは `"currency"` とともにのみ指定できます（`type-format-style`）。 | `formatNumber(1481.47, "currency", "USD")` は `"$1,481.47"` になります |

| `n.toFixed(digits)` | 文字列です。JavaScript の `Number.prototype.toFixed` と同様で、2 進浮動小数点値を丸めます（`(1.005).toFixed(2)` は `"1.00"`）。境界値はゼロから離れる方向に丸め、`-0.001` の 2 桁丸めは `"-0.00"`、`1e21` 以上は `toString` と同じ出力になります。1 点だけ宣言された違いがあり、`NaN` と無限大は `""` を出力します。`digits` は 0〜100 の整数リテラルです。 | `(3.14159).toFixed(2)` は `"3.14"` になります |
| `formatDecimal(units, digits)` | 文字列です。最小単位の整数カウントを正確な 10 進数として出力します。`formatDecimal(1234, 2)` は `"12.34"`、`formatDecimal(-5, 2)` は `"-0.05"`、`-0` は `"0.00"` になります。整数でないカウントや有限でない値は `""` になります。そのため、金額はセント単位の整数カウントにするか、1 兆未満で小数第 2 位までの価格に対して `formatDecimal(round(price * 100), 2)` を使います。`digits` は 0〜20 の整数リテラルです。 | `formatDecimal(1234, 2)` は `"12.34"` になります |
| `value.length` | 数値です。リストの要素数、または文字列の UTF-16 コード単位数です。 | `[4, 5, 6].length` は `3` になります |
| `value.isEmpty()` | 真偽値です。空の文字列またはリストで `true` になります。 | `"".isEmpty()` は `true` になります |
| `value.toString()` | 文字列です。数値、真偽値、または文字列からの変換です。 | `(42).toString()` は `"42"` になります |
| `floor(n)` | 数値です。 | `floor(2.7)` は `2` になります |
| `ceil(n)` | 数値です（`Math.ceil`）。 | `ceil(2.1)` は `3` になります |
| `round(n)` | 数値です。JavaScript の `Math.round` と同様で、0.5 は上（正の無限大方向）に丸められます（`round(2.5)` は 3、`round(-2.5)` は -2）。ゼロから離れる方向の丸めではありません。小数第 2 位までの丸めは `round(v * 100) / 100` です。 | `round(2.5)` は `3` になります |
| `parseNumber(text)` | `option<number>` です。`trim` と同様に前後空白を除去したテキスト中の 10 進数値に対して `some` を返します（任意の符号、整数部と任意の小数部または小数部のみ、任意の指数部。例：`" 12.5 "`、`"-3"`、`".5"`、`"1e3"`）。`Number()` の読み取りに従う最も近い倍精度浮動小数点数になります。それ以外（`""`、`"12px"`、`"0x1F"`、`"1_000"`、`"Infinity"`）、最大有限値を超える場合、またはゼロに丸められる非ゼロ数値の場合は `none` になります。 | `parseNumber(" 12.5 ")` は `some(12.5)` になります |
| `calendarDiff(from, to, "years" or "months")` | `option<number>` です。ある `YYYY-MM-DD` 日付から別の日付までの満年数または満月数を年齢と同じ数え方で返します。`to` の月と日が `from` に達した時点で 1 期間が完了します（月の場合は日を比較します）。したがって、2 月 29 日開始の場合は平年の 3 月 1 日に満 1 年、1 月 31 日開始の場合は 3 月 1 日に満 1 か月となり、Temporal の `PlainDate.until` を `largestUnit` `"years"` または `"months"` で数えた場合と同じです。`to` の方が前の日付の場合は負の数を返し、いずれかが実在する日付でない場合は `none` になります。 | `calendarDiff("1990-05-10", "2026-05-09", "years")` は `some(35)` になります |
| `max(a, b)` | 数値です。 | `max(3, 7)` は `7` になります |
| `min(a, b)` | 数値です。 | `min(3, 7)` は `3` になります |
| `sin(rad)` | 数値です。`Math.sin` および CSS の `sin()` に相当します。ネイティブランナーの `libm` はすべてのターゲットで同じビット列を返しますが、Web の `Math.sin` は最下位ビットが異なる場合があります。 | `sin(0)` は `0` になります |

| `cos(rad)` | 数値です。`Math.cos` および CSS の `cos()` に相当し、`sin` と同様に計算されます（円周上の点は `cx + r * cos(a)`、`cy + r * sin(a)` になります）。 | `cos(0)` は `1` になります |
| `sum(xs)` | 数値です。数値のリストを `xs.reduce((a, x) => a + x, 0)` のように左から右へ 0 から加算します（`sum([])` は `0`）。リストの各要素が 1 ステップになり、`sum(xs.map(x => …))` でフィールドの合計を求められます。 | `sum([1, 2, 3])` は `6` になります |
| `range(n)` | `number[]` です。Web ではなく Exact 独自の関数で、0 から `n - 1` までの整数を順番に並べたリストを返します（`range(0)` は `[]`）。リストの各要素が 1 ステップになります。`n` は 0 以上の整数でなければならず、それ以外のリテラルは拒否され、計算値が条件を満たさない場合はトラップ（`RangeCount`）してそのコミットを拒否します。`range(a, b)` は拒否されます。`a` からの数値列は `range(b).slice(a)`、範囲指定は `range(n).slice(a, b)` を使ってください。 | `range(4)` は `[0, 1, 2, 3]` になります |
| `text.includes(substring)` | 真偽値です。大文字・小文字を区別するリテラル部分文字列の検索です。 | `"grocery".includes("roc")` は `true` になります |
| `xs.includes(item)` | 真偽値です。`T` は文字列、数値、または真偽値で、SameValueZero で比較されます（`NaN` は一致し、`-0` は `0` とみなされます）。 | `["a", "b"].includes("b")` は `true` になります |
| `text.startsWith(prefix)` | 真偽値です。大文字・小文字を区別します。 | `"/settings".startsWith("/")` は `true` になります |
| `text.endsWith(suffix)` | 真偽値です。大文字・小文字を区別します。 | `"photo.png".endsWith(".png")` は `true` になります |
| `text.trim()` | 文字列です。JavaScript の空白文字および行終端文字をトリムします。 | `"  milk ".trim()` は `"milk"` になります |
| `text.slice(start, end?)` | 文字列です。UTF-16 コード単位に対する JavaScript の `slice` です。小数は切り捨てられ、`NaN` は 0 扱い、負のインデックスは末尾から数え、`end` を省略すると末尾までになります。分断されたサロゲート片は U+FFFD になります。 | `"Tuesday".slice(0, 3)` は `"Tue"` になります |
| `xs.slice(start, end?)` | `T[]` です。切り出された要素のリストで、インデックスは文字列と同様にクランプされます。 | `[1, 2, 3, 4].slice(1)` は `[2, 3, 4]` になります |
| `xs.concat(T[])` | `T[]` です。両方のリストの要素を順番に結合します（`[...xs, x]` は `xs.concat([x])` です）。 | `[1, 2].concat([3])` は `[1, 2, 3]` になります |
| `xs.flat()` | `T[]` です。Web の `flat()` と同様に、リストのリストの要素を 1 階層だけ順番に平坦化します。深さ引数は取れません（`flat(2)` は拒否されます）。2 階層は `xs.flat().flat()` と書き、Web の `flatMap` に相当する処理は、コールバックがリストを返す場合は `xs.map(x => …).flat()`、単一の値を返す場合は `xs.map(x => …)` を使います。 | `[[1], [2, 3]].flat()` は `[1, 2, 3]` になります |
| `text.indexOf(substring)` | 数値です。最初の一致位置を UTF-16 コード単位で返します。見つからない場合は `-1`、`""` の場合は `0` になります。 | `"a,b".indexOf(",")` は `1` になります |
| `xs.indexOf(item)` | 数値です。`T` は文字列、数値、または真偽値で、`===` で比較されます（`NaN` は一致せず、`-0` は `0` とみなされます）。見つからない場合は `-1` になります。 | `["a", "b"].indexOf("c")` は `-1` になります |
| `text.split(separator)` | `string[]` です。セパレーターの一致箇所の間の部分を左から右へ返します。`""` を指定すると UTF-16 コード単位に分割され（分断されたサロゲート片は U+FFFD）、`"".split("")` は `[]` になります。 | `"a,b,c".split(",")` は `["a", "b", "c"]` になります |

| `text.replaceAll(find, with)` | 文字列です。文字列 `find` のすべての一致箇所を左から右へ置換します。`with` 内では `$$`、`$&`、`` $` ``、`$'` が解釈されます（`$1` はリテラル扱い）。空の `find` はすべてのコード単位境界に挿入します。正規表現は使えません。 | `"a-b-c".replaceAll("-", " ")` は `"a b c"` になります |
| `escapeHtml(text)` | HTML テキストまたはクォートされた属性値用の文字列です。`&`、`<`、`>`、`"`、`'` を `&amp;`、`&lt;`、`&gt;`、`&quot;`、`&#39;` にエスケープします。その他の文字はそのまま通過します。結果は UTF-8 バイト数で式の文字列長上限に収まる必要があります。 | `escapeHtml("A&B")` は `"A&amp;B"` になります |
| `text.toLowerCase()` | 文字列です。Unicode のデフォルト小文字変換で、語末シグマを保持し、ロケールには依存しません（Web コアは使用状況に応じて大文字・小文字変換テーブルをリンクします）。 | `"Milk".toLowerCase()` は `"milk"` になります |
| `text.toUpperCase()` | 文字列です。同じテーブルを通じた Unicode のデフォルト大文字変換で、完全マッピングが含まれます（`"ß"` は `"SS"`）。ロケールには依存しません。画面上のテキストの大文字化には、各プラットフォームが描画時に適用する `text-transform="uppercase"` を使います。`toUpperCase` はネイティブビューの引数、`share`、保存または送信する値など、外部へ渡す文字列向けです。 | `"Straße".toUpperCase()` は `"STRASSE"` になります |
| `first(T[])` | `option<T>` です。 | `first([4, 5])` は `some(4)` になります |
| `xs.at(index)` | `option<T>` です。インデックスはゼロ方向に切り捨てられ、負の値は末尾から数えます。 | `[4, 5, 6].at(-1)` は `some(6)` になります |
| `xs.map(callback)` | `U[]` です。コールバックは 1 つの値を返します。 | `[1, 2].map(x => x * 10)` は `[10, 20]` になります |
| `xs.filter(callback)` | `T[]` です。コールバックは真偽値を返します。 | `[1, 2, 3].filter(x => x > 1)` は `[2, 3]` になります |
| `xs.join(separator)` | 文字列です。`xs` は文字列、数値、または真偽値のリストで、各要素が出力されます。 | `["a", "b"].join(", ")` は `"a, b"` になります |
| `sortBy(xs, x => key)`, `sortBy(xs, x => key, "desc")` | `T[]` です。要素ごとに 1 度計算される数値または文字列の 1 つのキーに基づく安定ソートされた要素リストを返します（コールバックは `map` と同じく要素とインデックスを受け取ります）。数値は `NaN` を `0` として扱い（そのため `NaN`、`-0`、`0` は同順）、`<` の昇順になります。文字列はロケールに依存せず、`<` による UTF-16 コード単位順になります。`"desc"`（デフォルトの `"asc"` と同様のリテラル）はキーの順序を反転させますが、同順の順序は反転させません。同順のキーはどちらの方向でも入力順を保持するため、第 2 キーは先にソートします（`sortBy(sortBy(xs, x => x.created), x => x.bpm)` は bpm 順で、同値は作成日時が古い順になります）。これは比較関数が拒否される TypeScript の `toSorted` ではなく Exact 独自の関数です。ロケールの照合順序、保存された順序、ビューがまだ読み込んでいない行はデータモジュール側の責務です。 | `sortBy([3, 1, 2], x => x)` は `[1, 2, 3]` になります |
| `encodeURIComponent(text)` | 文字列です。 | `encodeURIComponent("a b&c")` は `"a%20b%26c"` になります |
| `encodeRouteSegment(text)` | 文字列です。ルーティング用の検証済みセグメントエンコーディングです。 | `encodeRouteSegment("a b")` は `"a%20b"` になります |
| `open(router, location)` | ルーターです。 | `top(open(nav, "/item/7")).name` は `"item"` になります |

| `push(router, location)` | ルーターです。先頭 URL が同じ場合は visit を追加しません。 | `depth(push(nav, "/item/7"))` は `2` になります |
| `replace(router, location)` | ルーターです。先頭の visit が新しいロケーションを受け取り、その id を保持します。スタックの最初の visit はその初期ルート（root route）を維持するため、別のルートに一致するロケーションは拒否され、ルーターは変更されません（初回起動画面については [Exact 2 初回起動レシピ](https://exact.expo.dev/docs/exact2/recipes/first-launch) を参照してください）。 | `top(replace(push(nav, "/item/7"), "/item/8")).url` は `"/item/8"` になります |
| `reset(router, location)` | ルーターです。アクティブなスタック全体を `location` に対応する正規チェーンで置き換えます。 | `depth(reset(push(nav, "/item/7"), "/"))` は `1` になります |
| `back(router)` | ルーターです。 | `depth(back(push(nav, "/item/7")))` は `1` になります |
| `select(router, tabName)` | ルーターです。 | アクション内の `nav = select(nav, "search")` は `search` タブを表示します |
| `go(router, location)` | ルーターです。現在の先頭、選択中スタックでのその位置までのポップ、先頭がそのロケーションである別タブへの切り替え、または（どのタブで宣言されたルートであっても）選択中スタックへのプッシュのいずれかを行います（ルートが宣言されたタブへ移動するには `open` を使います）。 | `top(go(nav, "/item/7")).name` は `"item"` になります |
| `stack(router)` | `Entry[]` です。 | `stack(push(nav, "/item/7")).length` は `2` になります |
| `top(router)` | `Entry` です。 | `top(nav).name` は `"home"` になります |
| `depth(router)` | 数値です。 | `depth(nav)` は `1` になります |
| `params(router, parameterName)` | `string[]` です。選択中スタック全体におけるそのパラメーターの空でない値を、下から順に重複を保持して返します（1 つのエントリ自身の値は `entry.params.<name>` で、ルートがそれをバインドしていない場合は `""` になります。名前はいずれかのルートのパラメーターである必要があります）。 | `params(push(nav, "/item/7"), "id")` は `["7"]` になります |
| `searchParam(entry, name)` | 文字列です。 | `searchParam(top(push(nav, "/item/7?tab=notes")), "tab")` は `"notes"` になります |
| `fragment(entry)` | 文字列です。エントリのロケーションの `#` 以降の部分を、ブラウザの `hash` と同様にフラグメントエンコードして返します（ない場合は `""`）。これは画面の一部ではありません。`/item/7#moves` は `/item/7` への visit であり、フラグメントのみを変更する `push`、`replace`、`go` はその visit 上のフラグメントを変更します。`path("item", id) + "#moves"`、または表示中の画面への `link` 上の `href="#moves"` として記述します。ルートのコンテンツが到着すると、各ホストはブラウザがフラグメントへスクロールするのと同様に、エントリのルート内でその `id` を持つ要素へスクロールします（`top`、または該当要素がない場合はルートの先頭）。 | `fragment(top(push(nav, "/item/7#moves")))` は `"moves"` になります |
| `sharedFiles(entry, name)` | `SharedFiles` です。エントリの `name` パラメーターにあるトークンによって、受信した共有（share）に含まれていたファイル `{files: Picked[], dropped, pending}` を返します。`pending` はコピー中のファイル数を示し、今回の起動でホストが設定していないトークンの場合はファイルを返しません。 | `sharedFiles(top(nav), "files").files.length` は到着した共有ファイル数になります |

| `t("key", name=value, …)` | ローカライズされた文字列です。テーブルおよびプレースホルダーを検証します。 | `t("greeting", name=user.name)` は、アプリのロケールの `greeting` 文字列の `{name}` を埋めたものになります |
| `frame(id)` | アクション専用の `Geometry` です。ビューアーに表示されている最後のレイアウトを、`getBoundingClientRect` と同様に返します（ビューポート内で、すべてのスクロールオフセットおよび transform 適用済み）。 | アクション内の `frame("card").height` は描画されたカードの高さになります |
| `rangeFrame(id, start, end)` | アクション専用の `Geometry` です。Web ホストは `textarea` などのテキストコントロール内の `start` と `end` を UTF-16 オフセットとして読み取り、その範囲のバウンディング矩形を返します。オフセットが等しい場合はキャレットの矩形になります。コントロールが見つからない場合、または範囲がテキストを超えている場合は `unavailable` を設定します。`createValueRange` がないブラウザでは一時的なテキストノードで計測し、`provisional` を設定します。 | アクション内の `rangeFrame("composer", caret, caret)` はメンションポップオーバーを表示する位置になります |
| `measure("id")` | アクション専用の `Geometry` です。リテラル id を受け取り、他のスタイル（padding、border、`min-height`、`max-height`、insets）を保持したまま `height` を `auto` にした場合のボーダーボックスを返します。子がすべて絶対配置されている空のボックス（ナビゲーションルートなど）では 0 になります。一方、`frame` はレイアウト済みのボックスを返します。 | アクション内の `measure("note").height` はノートの自然な高さになります |
| `elementFromPoint(x, y)` | アクション専用の `option<string>` です。ビューポート座標にある `frame` のボックスのうち最前面にあるもの、またはその直近の祖先のうち `id` を持つものの `id` を返します（DOM の `elementFromPoint(x, y)?.closest("[id]")?.id` 相当）。ボックスの判定範囲は `-exact-hit-slop` まで広がり、祖先の overflow クリップが適用され、`pointer-events: none` および非表示ボックスは通過します。最前面モーダルのホストが報告するバックドロップも、後続のトップレイヤーコンテンツの背後の入力を受け付ける領域でヒットします。 | ポインターアクション内の `elementFromPoint(x, y)` は、そのカード上では `some("card-3")` になります |
| `elementsFromPoint(x, y)` | アクション専用の `string[]` です。ヒットしたすべてのボックス（ヒットした祖先を含む）自身の id を前面から背面へ返します。id のないボックスはスキップされ、`elementFromPoint` と同じクリップ、transform、スキップ規則が適用されます。最前面モーダルのホストが報告するバックドロップは、後続のトップレイヤーコンテンツの背後の入力を受け付ける領域で自身の id を 1 回含みます。 | `elementsFromPoint(e.clientX, e.clientY)` は Inspect オーバーレイを透過して要素を取得します |
| `querySelectorAll(selector)` | アクション専用の `string[]` です。宣言済みの `data-*` ワードに対する `[data-word~="value"]` のみをサポートし、マウントされ、表示されており、inert でない一致要素自身の id をツリー順に返します（覆われたルートおよび未選択のタブは除外）。その他の動的セレクタはすべて `[]` を返します。 | `querySelectorAll("[data-paint~=\"accent\"]")` は accent ノードを一覧表示します |

Apple、Linux、Windows では、インライン `text` ランの `frame` は、そのラン自身のフォントの ascent と descent を使用し、ソフトラップ位置の折りたたみ可能な空白を除外した、行フラグメントのビューポート空間における和集合を返します。保持された空白およびタブは、ソフトラップ位置を含め矩形内に残ります。空のランは、挿入位置に幅 0、高さがそのフォントの高さの矩形を持ちます。スクロールはこの矩形を移動させますが、クリッピングは矩形を切り詰めません。Linux と Windows は確認済みの段落（マルチカラム配置およびアフィン変換を含む）を読み取りますが、透視投影された段落は利用できません。これらのリーダーは、ランをまたぐ合字の送り幅を先頭文字のランに割り当て、後続のランはその末尾に幅 0 の矩形を持ちます（Chrome と同様です）。Windows は Linux のプレゼンターを共有しており、実行時検証は Linux 上で行われました。Android およびターミナルにはインラインランのリーダーはありません。

`elementsFromPoint` では、名前付き祖先の自身のボックス外での id のない要素へのヒットは、下位レイヤーの前にその祖先を 1 回含めます。これにより、最初のエントリが `elementFromPoint` の直近 id の回答と一致するようになります（これは Chrome の生のフィルタ済みリストとは稀に異なる点です）。
そのボックス内部での id のない要素へのヒットは、名前付きの兄弟要素を覆っている場合でもスキップされます。
どちらのポイント読み取りも、覆われたナビゲーションルート、inert なサブツリー、および閉じたダイアログやポップオーバーをスキップします。開いて描画されているトップレイヤーのコンテンツは提示されたフレームを使用し、記述上の祖先によるクリップを受けません。`NSAlert` シートとして投影された macOS アラートや iOS UIKit の確認ダイアログには、記述上のヒットボックスはありません。
最前面モーダルのホストが報告するバックドロップは、後続のポップオーバーの下で入力を受け付ける領域において、そのダイアログまたは提示されたルートを名指しします。そのヒット領域はコンテンツのクリップやポインターイベントとは独立しています。記述上のコンテンツ外のネイティブシートクロームはバックドロップの一部ではなく、どちらの読み取りもページや下位のモーダルを公開しません。
`querySelectorAll` では、閉じたポップオーバーやダイアログはプレゼンターによって非表示にされ、開いているものは一致すれば含まれます。ワイドスプリットリストは、ホストがそれを提示している環境（Web 上）でのみ含まれ、ネイティブホストでは未選択のルートは非表示になります。

ルーター関数（`open` から `sharedFiles` まで）および `encodeRouteSegment` は、`routes` 宣言を持つアプリにのみ存在します。

`<`、`<=`、`>`、`>=` は 2 つの数値または 2 つの文字列を受け取ります。2 つの文字列は JavaScript と同様に、ロケールを使わず UTF-16 コード単位の順で比較され、真接頭辞（proper prefix）が先になります（`"09:30" < "10:00"`、`"Z" < "a"`）。`slice` と `replaceAll` も JavaScript と同様にコード単位で動作し、結果全体を一度整形式（well-formed）にします。ネイティブランナーは Unicode スカラー値を保持するため、対にならないサロゲート片は U+FFFD になります。結果がランナーの文字列上限（UTF-8 で 64 MiB）を超えると、すべての実行環境（executor）でトラップが発生します。`padStart` は Contract にはなく、拒否時のメッセージに代わりに書くべき内容が示されます。`indexOf` と `split` のどちらも Web 版の第 2 引数（開始位置や上限数）は取らず、`split` は正規表現を受け取りません。

リストに対する `concat`、`split`、`sum`、`range`、`flat`、`slice`、`includes`、`indexOf` は、`map` や `join` と同様に評価バジェット上のリストステップを消費します。`concat`、`slice`、`split`、`range`、`flat` は生成する各要素につき 1 ステップ（さらに `flat` は読み取る各リストにつき 1 ステップ）をリスト構築前に消費し、`sum` は加算する各要素につき 1 ステップ、`includes` と `indexOf` は一致箇所まで走査する各要素につき 1 ステップを消費します。これらが構築するリストは、他の構築値と同様に上限の制約を受けます。`sortBy` はキー計算時に要素あたり 1 ステップを消費しますが、比較自体にはステップを消費しません。安定マージソートは最大 n·⌈log₂ n⌉ 回の比較を行いますが、このコストはバジェットには計上されません。したがって、5,000 行をフィルタしてからソートすると 65,536 ステップのうち 10,000 ステップを消費し、30,000 行のソートではそれを読み取る評価ごとに約 450,000 回の比較が発生します。ただし `derive` を使えば、読み取る対象が変化したときに 1 回だけ実行されます。

コンパイラの組み込み関数および特殊形式には、さらに以下が含まれます：

| 形式 | 意味 | 例 |
| --- | --- | --- |
| `pending(subject)` | 真偽値です。リソースまたはミューテーションのリクエストが処理中である、コレクションが開きつつある、または名前付き書き込みに受理済みで未完了の編集がある場合に真になります。 | `pending(saved)` は `send saved = …` から応答があるまで `true` になります |
| `current(resourceOrCollection)` | 真偽値です。リソースが現在の呼び出し引数に対する応答を表示している場合に真になります。プレースホルダーや、引数の変更やアイドル状態（`when`）をまたいで保持されている応答は `false` のままです。同じ引数の再読み込みや、`with` の値の変更では `true` のままになります。コレクションは、現在の要求に対して使用可能な実行結果がある場合に真になります。 | `if not current(detail)` は、新しく選択された項目に対して「loading」を表示し、再読み込み後には表示しません |
| `failed(subject)` | 真偽値です。`subject` にはリソース、ミューテーション、コレクション、または名前付き書き込みを指定します。リソースの場合、現在のリクエストが応答なしに失敗したときに真になります。 | `failed(weather)` は、天気のリクエストが失敗すると `true` になります |
| `failure(subject)` | リソース、ミューテーション、コレクション、または名前付き書き込みに対する `option<Failure>` です。失敗するまでは `none` であり、失敗すると `some({ code, message, reason })` になります。リソースの場合、応答なしで失敗した現在のリクエストのみが失敗情報を提供します。`code` は、空でないソースの `reason` が渡された場合はその値になり、それ以外の場合は下記のインフラストラクチャ語彙（全ホスト共通）になります。`message` は `state.failed` に表示される詳細情報で、ホストによって異なる場合があります。`reason` は全ホスト共通で、ソースエラーの文字列 `reason`（`SLOT_FULL` や `E_RULE` などのサーバー拒否コード）があればその値、なければ `""` です。 | `match failure(weather)` と `case some(f)` で `f.code` を読み取り、未接続時は `"offline"` になります |
| `path("route", args…)` | 検証済みのエンコード済みルート位置です | `path("item", "7")` は `"/item/7"` になります |
| `empty(field=value, …)` | 上書き付きの、リソースプレースホルダーのゼロ値レコードです | `resource days = loadDays() as shape Days else empty()` は、応答が返るまで `Days` のゼロ値を表示します |
| `some(expr)` | オプション値を構築します | `some(3)` は 3 を保持する `option<number>` です |
| `DeclaredShape(field=value, …)` | レコードを構築します | `Day(key="mon", ml=0)` は `Day` です |
| `base with { field: value, … }` | レコードを更新します | `d with { ml: d.ml + 250 }` は `d` の `ml` を変更した値です |

`failure(x).code` は、ソースエラーに含まれる空でない文字列の `reason` を保持します。宣言された HTTP ソースでは、200〜299 以外の失敗ステータスに対して JSON ボディのトップレベルから `reason` を読み取ります。成功時の `pointer` とシェイプは適用されません。ドメインコードがない場合、`failure(x).code` は以下の 6 つの[インフラストラクチャコード](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/data/seam/src/failure.rs)のいずれかを使用します。

| コード | 発生条件 |
| --- | --- |
| `offline` | ソースが発行したリクエストがサーバーに到達しなかった（未接続、DNS、TLS、リセット、ドライバーの `fail fetch`）場合に、ソースがその拒否（rejection）をそのまま通過させたとき |
| `timeout` | リクエストのデッドライン（`exactTimeout`）が過ぎ、そのまま通過したとき |
| `refused` | アプリのグラント（grant）または上限（アドミッションやサイズ上限を超えるレスポンス）を超えたリクエストをホストが拒否し、そのまま通過したとき |
| `shape` | 応答がリソースの宣言されたシェイプに一致しないとき |
| `storage` | ストレージ呼び出しが失敗し（`denied`、`full`、`EBUSY` などのコード付きストレージ拒否、ファイルシステムエラー、この環境でのストレージ利用不可）、そのまま通過したとき |
| `error` | その他すべて：ソース自身のエラー（TypeScript の `throw` や rejection、Rust ソースの `Err`）、中断されたリクエスト、それを実行できないホスト、時間バジェットを超過したモジュール |

「そのまま通過した（let through）」とは、TypeScript モジュールが `fetch` やストレージの拒否（rejection）を再送出したか、キャッチしなかったことを意味します。`fetch` を呼び出すモジュールは HTTP 500 でもレスポンスを受け取ります。`reason` なしで送出した場合、コードは `error` になります。Rust ソース自身のエラーはすべてのホストで `error` になります。呼び出し元が中断したリクエストは `error` です。サイズ上限（`exactIndependentHttp.maxResponseBytes`、未指定時はホストの 64 MiB、ストリームでは上限を超えるイベントまたはメッセージ）を超えたレスポンスは、すべてのホストで `refused` になります。サーバーは応答しており、ホストはアプリが宣言した量以上を受け取らないため、再度問い合わせても同じ結果になります（`offline` ではそのような意味になりません）。新しいコードの追加は破壊的変更となるため、デフォルト分岐を用意して分岐してください。

`failure(x).reason` も同様にドメイン文字列を保持し、指定されなかった場合は空文字列になります。ミューテーションでは、失敗は最新の送信に紐づきます。新しい送信、成功した応答、または明示的な代入によってクリアされます。`parallel` ミューテーションの失敗は最後に完了した送信に紐づきます。後の送信がすでに応答済みまたは失敗済みでない限りその送信の失敗が表示され、先の送信の成功は（その時点ではスロットに着地しないため）後の送信の失敗をそのまま残します。失敗したリクエストは以前の値を保持し、リトライせず、`then` も実行しません。送信アクションを拒否する同期的な例外は引き続きそのアクションをロールバックします。受理されたリクエストの失敗のみが永続します。

ミューテーションは、省略可能な `then` 句の後に `on failed(e):` で終えることができます。ハンドラーのアクションはその下にインデントして記述します。ハンドラーはミューテーションが受け取った各失敗につき 1 回実行され、`e` にはその送信の `Failure` が束縛されます。キャンセルまたは置き換えられた送信に対する遅延応答や、破棄済みコンポーネントへの応答ではハンドラーは実行されません。呼び出したアクションを経由する場合を含め、ハンドラー内から同じミューテーションを送信することはできません。

静的 Web 公開（static web publication）では `on failed(e):` は拒否されます。`saved` という名前のミューテーションでは、ビュー内で `if failed(saved):` を使って再試行ボタンを表示してください。

有限個の文字列パラメータは `enum<"draft", "published">` のように記述します。メンバーは引用符で囲まれた重複のない文字列で、少なくとも 1 つ必要です。リテラルの呼び出し引数はメンバーのいずれかでなければならず、動的な引数は互換性のある宣言済み enum 型を持つ必要があります。シェイプでも enum を使用でき、宣言された語彙に含まれないソース応答はシェイプチェックに失敗します。生成される TypeScript では対応する文字列リテラルユニオンが使用されます。enum のプレースホルダーは最初のメンバーです。enum はデータ境界（data seam）では通常の文字列値を使用します。

`Router`、`Tab`、`Entry`、`Params`、`SharedFiles` はルートによって導入されます。また、コンパイラは `Geometry`（ジオメトリ読み取り）、`Failure`（`failure(x)` の `{ code: string, message: string, reason: string }`）、`MarkdownSelection`（`select` ペイロード）、`Picked`（ファイル入力の `change` ペイロード）を宣言します。これらはいずれも構築（construct）できません。実際の定義元は [`format.json`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/plan/tables/format.json)、[`engine/stdlib`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/engine/stdlib/src/lib.rs)、[`engine/core-eval`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/engine/core-eval/src/calls.rs)、およびコンパイラの型／ローワリング（lowering）モジュールです。JavaScript、CSS、Swift、またはデータモジュールで利用可能な関数であっても、自動的に Contract 関数になるわけではありません。

### Exact 3 でのランタイムサポート

Contract コンパイラは上記の表にあるすべての関数を受理しますが、個々の Exact 3 ランタイムはまだそのすべてを実行できるわけではありません：

- **ネイティブコア評価器（`engine/core-eval/` および `engine/core-plan/`）：**
  `t`、`rangeFrame`、`elementFromPoint`、`elementsFromPoint`、`querySelectorAll`、`sharedFiles` はまだコア評価器に接続されていません。ジオメトリフックは現在 `frame` と `measure` のみを実装しており、`formatTime`、`formatDate`、`formatNumber`、`formatDay` は現在デフォルトの `en-US` ロケールのみを受け付けます。
- **静的 Web コンパイラ（`web/`）** — ブラウザーで実行される式について、コンパイラは `sin`、`cos`、`depth`、`params`、`formatDecimal`、`calendarDiff`、`t`、`elementFromPoint`、`elementsFromPoint`、`sharedFiles` を拒否します。
  動的な `formatNumber` 呼び出しは、桁数指定なしの `formatNumber(n, "decimal")` のみをサポートします。この形式では、`formatTime`、`formatDate`、`formatDay` と同様にデフォルトの `en-US` 書式ロケールが必要です。

### ロケールごとの書式設定

`formatTime`、`formatDate`、`formatDay`、`formatNumber` は、アプリが表示している文字列テーブルのロケール（`exactTime().resolvedLocale` のため `setLocale` に追従します）で、`Intl`（ICU 78.1、CLDR 48）がそのロケールを書式化するのと同様に書式化します。たとえば `de` テーブルがある場合は `26.09.2026`、`September 2026`、`13:02`、`1.234,5`、`26 %`、`1.234,50 €`、`1,2 Mio.`、`Heute, 13:02` となります。テーブルがないアプリ、または `en` と `en-US` テーブルのみを持つアプリでは、上記の en-US 形式で出力されます。コンパイラが各テーブルのデータをプランに埋め込むため、ホスト側ではデータを保持しません。

- **テーブルのタグが CLDR のロケールを決定します**。CLDR に記載された最長一致プレフィックス（`de-AT-x` の場合は `de-AT`）が選ばれ、CLDR に一致するプレフィックスがないタグは `en` として書式化されます。地域はテーブルに従い、`en-GB` は `26 Sep 2026` と `13:02`、`de-CH` は `1'234.5` を出力します。特定の地域の書式を使用したいアプリはその地域のテーブルを同梱します（中身は `{}` でもよく、ベーステーブルを読み込みます）。
- **閲覧者の 12 時間／24 時間表記の選択が適用されます**：`exactTime().formatLocale` の `-u-hc-h12` または `-u-hc-h23` であり、ユーザーが設定している場合は Apple のホストから通知されます。それ以外の点では、閲覧者の地域設定によって書式が変更されることはありません。
- **数字は各ロケール固有のものが使われます**（`Intl` と Apple の選択に従い、`ar-EG` と `fa` は現地数字、`ar` はラテン数字を出力します）。**日付はすべてのロケールでグレゴリオ暦です**（`Intl` の `-u-ca-gregory`）。プラットフォームのデフォルトが別の暦法であっても、`th`、`fa`、`ar-SA` はグレゴリオ暦の年を出力します。
- **`formatDay` の語句**は、CLDR の相対日名（`Heute`、`Gestern`、`Morgen`）の先頭文字を大文字にしたもので、中形式の日付と短形式の時刻における日付の位置に配置されます（`Heute, 13:02`、en-US では `Today at 1:02 PM`）。`"section"` ラベルは行の先頭と同様に先頭文字が大文字になり、そのロケールの最初の文字が大文字化されます（`Mercredi`、`Jeu. 15 oct.`、`Dim. 4 mai 2025`）。その日付には CLDR の `MMMEd` と `yMMMEd` が使用されます。
- **`"iso"`** はすべてのロケールで `YYYY-MM-DD` です。

## Origin コレクション形式

| 形式 | ルール |
| --- | --- |
| `collection name: Shape key field origin` | `string` 型のキーフィールドを持つ 1 つのシェイプの行を宣言します。この宣言では、`collection name: Shape` の後のインデントされた行に `key field` を記述することもできます。 |
| 行フィールド | シェイプの各フィールドは `string`、`number`、`bool`、または文字列の `enum` もしくはそれとして扱われる `Id` でなければなりません。それ以外のフィールドは宣言箇所で拒否されます（`type-collection-field`）。 |
| `order (field)`, `order (field asc)`, `order (field desc)` | 必須の `string` または `number` フィールド 1 つで origin を並べ替えます。方向を省略すると昇順になります。同値の場合は主キーの昇順が使われます。句を省略すると主キーの昇順が使われます。 |
| `write name.add(Shape(…))` | アクション内で、生成されるキー以外のすべてのフィールドを指定します。 |
| `write name.put(Shape(…))` | アクション内で、キーを含むすべてのフィールドを指定します。 |
| `write name.set(key, field=value, …)` | アクション内で、行の文字列キーと、その他のフィールドを 1 つ以上指定します。指定したフィールドが変更され、他のフィールドは維持されます。存在しない行は *missing* として拒否されます。キーは変更できないため、変更する場合は行を削除してから再度書き込んでください。キーと値は、記述した順序にかかわらず、レコードリテラルと同様にシェイプのフィールド順で評価されます。 |
| `write name.remove(key)` | アクション内で、文字列キーを 1 つ指定します。 |
| `write result = name.put(Shape(…))` | この書き込みに一意の名前を束縛します。`pending(result)`、`failed(result)`、または `failure(result)` で読み取ります。同じプレフィックスで `add`、`set`、`remove` の結果にも名前を付けられます。 |
| `for row in name` | リテラル値の `height` と `estimated-item-height` を持つ `list virtualized=true` の直下で、コレクションを 1 回だけ読み取ります。繰り返し処理では宣言されたキーが使用されます。 |
| ターゲットの受け入れ | ターゲットはコレクションポートを提供している必要があります。それを持たないターゲットでは宣言時に拒否されます。 |
| アクションパス | 1 つのアクションは 1 ターンに最大 8 回の書き込みに到達できます。分岐では大きい方の分岐が計上され、アクション呼び出しでは呼び出し先の上限が計上されます。それ以上必要な場合はターンを分割してください。 |
| 書き込みステータス | `pending(result)` は完了するまで継続します。`failed(result)` は最新の試行が拒否されたかどうかを判定し、`failure(result)` はその理由を提供します。コレクション自体には `current` を使用します。 |
| 書き込みの継続処理 | コレクション書き込みの結果を表示するには、名前付きの結果とそのステータス読み取りを使用します。 |

## 記述されたテスト

`app.test.contract` では、`exact test` と `exact verify` のどちらも空でない URL プレフィックスによって送信 HTTP リクエストを照合します。省略可能な `method` により、照合対象を `GET`、`POST`、`PUT`、`PATCH`、または `DELETE` に限定できます。照合はテストの初回起動時に開始され、リロードをまたいで継続します。処理中のリクエスト、アプリがキャンセルしたリクエスト、フィクスチャが応答または失敗させたリクエストも対象に含まれます。

- `expect fetch "<prefix>" [method METHOD] times == N` はすべての一致数をカウントします。`N` は 0 から 4294967295 までの整数です。
- `expect fetch "<prefix>" [method METHOD] has header "<name>"` は少なくとも 1 件の一致を必要とします。応答順序にかかわらず、アプリが最後に送出した一致リクエストを検査します。フィールド名は ASCII の大文字・小文字を区別しません（[RFC 9110 §5.1](https://www.rfc-editor.org/rfc/rfc9110#section-5.1)）。このチェックが確認するのは、アプリがリクエストを送出した時点で指定されたフィールドが存在するかどうかのみです。値の比較や出力はできません。
