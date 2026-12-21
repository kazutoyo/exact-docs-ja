---
title: "Forma によるデザイントークン"
description: "app.forma で色、長さ、アプリモードに名前を付け、各ホストで確認し、アプリの実行中に編集します。"
---
アプリの色や長さなどのデザイン値は、`app.contract` の隣にある `app.forma` に定義できます。ビューは値を直接書く代わりにトークン名を指定するため、`app.forma` を 1 か所変更するだけで、そのトークンを使用しているすべての要素に変更が反映されます。`contract forma check` はデザインをチェックし、`exact check <host>` はホストが拒否するスタイルを報告します。

Forma のコマンドは `contract` 実行ファイルに含まれています。チェックアウトから `cargo build --locked -p contract --bin contract` を実行すると、`target/debug/contract` が生成されます。

## デザインを記述する

最初の行にはデザイン名を書きます。その後にブロックが続きます。トークン用の `theme` と、オプションで `dials`、`axes`、`icons`、`params`、`exports` を記述できます。Contract とは異なり、Forma ブロックのヘッダーにはコロンを付けません。インデントにはスペースを使用します。

```forma
forma pulse

dials
  roundness: length = 12px  in 0px..24px  step=1

theme
  AccentColor = light-dark(#c8102e, #ff453a)
  surface.card = light-dark(#f6f1ea, #1f1b17)
  text.muted = light-dark(#6b5e52, #a89a8c)  pair=surface.card
  brand.fill = #c8102e  scheme=fixed
  ink.on-brand = #ffffff  scheme=fixed
  radius.card = roundness
  space.row = 12px
```

スタイル属性で値を指定する場所には、トークン名を指定できます。`var(--surface.card)` という記法でも指定できます。

```contract
component App:
  action dark:
    setScheme("dark")
  action system:
    setScheme("system")
  view:
    column padding=16 gap="space.row":
      column background-color="surface.card" padding=12 gap=4 border-radius="radius.card" testId="card":
        text "Tonight" font="-exact-headline"
        text "3 patterns" color="text.muted"
      row background-color="brand.fill" color="ink.on-brand" padding=12 border-radius="radius.card":
        text "Now playing"
      row gap=8:
        button press=dark testId="dark":
          text "Dark"
        button press=system testId="system":
          text "System"
      column color-scheme="dark" background-color="surface.card" padding=12:
        text "Always dark"
```

`app.id` と `app.name` を設定した `app.json` があれば、このアプリは Web、iOS、Android、macOS、Linux で `exact check` に合格します。このページのホスト一覧表はこれら 5 つのホストを対象としています（Windows はまだ `exact check` の対象外です）。

## トークン

トークンの行は、名前、`=`、値の順に記述します。名前は `surface.card` のようにドットでつないだ単語にします。トークンは別のトークン、ダイヤル、またはカラーロール（`text.muted = -exact-secondary-label`）を参照できます。Forma は値から種類を推論します。シャドウの場合は、`shadow.card: box-shadow = 0 1px 2px rgb(0 0 0 / 0.2)` のように種類を明示する必要があります。

| 種類 | 例 | ホスト |
| --- | --- | --- |
| 色 | `#c8102e`、`rgb(200 16 46)`、`light-dark(#ffffff, #000000)` | すべて |
| スキームごとに 1 つの 16 進数値に還元できない色 | `oklch(…)`、`color-mix(…)`、`color(display-p3 …)`、相対色、カラーロール | Web |
| 長さ | `12px`、`1rem` | すべて |
| 1 つの基本の長さを参照する長さ | `corner.card: length = radius.lg`、`card.inset: length = space.xs` | Web および iOS |
| 数値 | `0.6` | Web（スタイルが参照する場合） |
| ボックスシャドウ | `box-shadow` | Linux 以外すべて |
| テキストシャドウ | `text-shadow` | 拒否 |
| 継続時間とイージング | `150ms`、`ease-out`、`cubic-bezier(0.2, 0, 0, 1)` | すべて（ホストが受け付けるトランジション内） |
| タイポグラフィ（Type） | `-exact-body/1.35 system-ui` などの `font` ショートハンド | Web |
| フォントファミリー | `"Georgia", serif` などのフォントスタック | すべて |

「Web」は `exact check` が iOS、Android、macOS、Linux でそのトークンを拒否することを意味し、「拒否」は `contract forma check` ではトークンをパースできるものの、現時点ではすべてのホストがそのスタイルを拒否することを意味します。ネイティブのリリースビルドは、単一の 16 進数値、または 16 進数値の `light-dark()` ペアとしての色のみを読み取ります。継続時間とイージングのトークンは、`transition="opacity duration.fast easing.out"` のように `transition` または `animation` で使用します。これらのトークン名にはドットを含める必要があり（`forma-motion-name`）、`when` 行を持たせることはできません（`forma-motion-axis`）。

iOS では、`corner.card` が `radius.lg` を参照している場合、`border-radius="corner.card"` は `border-radius="radius.lg"` と同じスケールを使用します。アプリが `radius.lg` を定義している場合は、どちらもその定義を使用します。エイリアスには axes、`when` 行、ロールの上書きを含めないでください。`card.inset: length = calc(space.xs * 2)` のようなトークンは、引き続き `exact check ios` で失敗します。

値の後ろにスペース 2 つを空けて、次の 2 つの設定を記述できます。

- `scheme=fixed` は、ブランドカラー背景上の白文字など、ライトモードとダークモードで意図的に同じにしている色であることを示します。これがない場合、`exact check` は両方で同じ色になっていることについて警告を出します（`lower-colour-one-scheme`）。
- `pair=<token>` は、文字色が乗る背景トークンを指定します。いずれかのスキームでペアのコントラスト比が 4.5:1 未満の場合、`contract forma check` が警告を出します。

上記の `AccentColor` のように、カラーロールの名前を付けたトークンは、アプリ内のそのロールを置き換えます。目立つ（prominent）ボタンの白いラベルの下で `AccentColor` のコントラスト比が 3:1 未満の場合、`exact check` が警告を出します。

## ライトとダーク

`light-dark(light, dark)` は各スキーム用の色を指定します。アクションが `setScheme("light")`、`setScheme("dark")`、または `setScheme("system")` を呼び出すまで、アプリはシステムのスキームに従います。Web では、`setScheme` がスキーム用 Cookie の名前を決めるために `app.json` の `app.id` を必要とします。要素に `color-scheme="dark"` を指定すると、アプリのスキームに関係なく、そのサブツリーがダークモードで描画されます。iOS、macOS、Linux、Web は `setScheme` を適用します。Android はそれを受け付けますが、システムの設定に従います。

## アプリモード

アプリは、dim と black のダークテーマのように独自のモードを提供できます。`axes` で各モードの値を宣言し、最初の値がデフォルトになります。`under scheme=dark` は、軸（axis）をダークスキームに限定します。トークンの下にある `when` 行は、特定のモードにおける値を指定します。

```forma
forma modes

axes
  dark-style = black | dim  under scheme=dark

theme
  surface.page = light-dark(#ffffff, #000000)
    when dark-style=dim: light-dark(#ffffff, #15202b)
  text.primary = light-dark(#0f1419, #e7e9ea)
```

`setMode("dark-style", "dim")` はウィンドウのモードを設定します。`-exact-mode="dark-style=black"` はサブツリーを特定のモードに固定します。固定によって設定されるのはモードでありスキームではないため、常にダーク表示にするプレビューには `color-scheme="dark"` も必要です。

```contract
component App:
  action dim:
    setMode("dark-style", "dim")
  action black:
    setMode("dark-style", "black")
  view:
    column background-color="surface.page" color="text.primary" padding=16 gap=12:
      row gap=8:
        button press=dim testId="dim":
          text "Dim"
        button press=black testId="black":
          text "Black"
      column -exact-mode="dark-style=black" color-scheme="dark" background-color="surface.page" padding=12:
        text "Always Black"
```

モードは Web でのみ動作します。`exact check` は iOS、Android、macOS、Linux で `axes`、`setMode`、`-exact-mode` を拒否します。`scheme`、`contrast`、`color-scheme` はホストが設定するため、軸（axis）の名前にすることはできません。

## ダイヤル

ダイヤルを使用すると、角丸の半径やアクセントカラーなど、トークンが参照する値を調整できます。長さまたは数値のダイヤルに数値を指定する場合は、`roundness: length = 12px  in 0px..24px  step=1` のように範囲を宣言します。Forma は範囲外の値を拒否します。色のダイヤルには範囲がありません。すべてのダイヤルは、少なくとも 1 つのトークンから参照されている必要があります。

`inherit` に設定されたダイヤルは、ホスト固有の値をそのまま残します。つまり、そのダイヤルを参照する属性は出力から省略されるため、ダイヤルに値が設定されるまでネイティブコントロールはプラットフォーム標準の見た目を維持します。

```forma
forma starter

dials
  accent: color = inherit
  roundness: length = inherit

theme
  control.accent = accent
  control.radius = roundness
```

## コンポーネントパラメーター

コンポーネントは `params:` の下に、それぞれトークンをデフォルト値とするデザインパラメーターを宣言し、`param.<name>` として読み取ることができます。このコンポーネントは、上記の `pulse` デザインから 2 つのトークンを使用しています。

```contract
component App:
  view:
    PostButton(label="Post")

component PostButton:
  props:
    label: string
  params:
    fill: color = "brand.fill"  control="color"  priority=1
    radius: length = "radius.card"  range="0..40"  step=1  control="slider"
  view:
    button background-color="param.fill" border-radius="param.radius" testId="post":
      text label
```

他の要素では引き続き `radius.card` を使用しつつ、`PostButton` に 20 px の半径を設定するには、このブロックを `app.forma` に追記します。

```forma
params
  PostButton.radius = 20px
```

## デザインをチェックする

アプリディレクトリで `contract forma check .` を実行します。元の `pulse` デザインでは次のようなサマリーが出力されます。

```text
./app.forma: 7 tokens, 0 axes (1 tuple): checked
```

`text.muted` のダークモード用の値を `#333333` に変更すると、チェッカーはサマリーの前に警告を出力します。

```text
./app.forma:9:3: forma-contrast: `text.muted` on `surface.card` is 1.35:1 in dark: below 4.5:1, WCAG's ratio for text
```

拒否も同様の形式で出力され、終了ステータス 1 で終了します。ホストが拒否するスタイルを検出するために、`exact check <host>` もあわせて実行してください。

## コマンド

`<app>` には、アプリディレクトリ、`app.contract`、または `.forma` ファイルを指定します。

| コマンド | 説明 |
| --- | --- |
| `contract forma check <app>` | デザインをチェックします。 |
| `contract forma eval <app> [--mode axis=value]` | 各トークンの値を出力します（モードを指定した場合はそのモードでの値）。 |
| `contract forma ir <app> [-o file]` | デザイン（axes、dials、tokens、icons、exports）を JSON として出力します。 |
| `contract forma fmt <app> [--check]` | `app.forma` をフォーマットします。`--check` を付けると、フォーマットされていない場合に終了ステータス 1 で終了します。 |
| `contract forma gen ts\|rust\|swift\|kotlin <app> [-o dir]` | 他の言語のコード向けにトークン名を書き出します（デフォルトでは `.exact/forma/` に出力）。`exports` ブロックがある場合は、そこに列挙されたトークンのみを出力します。 |
| `contract forma export dtcg <app> [-o file]` | デザインを [Design Tokens](https://www.designtokens.org/tr/2025.10/format/) JSON として書き出します。 |
| `contract forma import css <file> [--app dir]` | スタイルシートのカスタムプロパティを、デザイン内の `// forma:import <file>` と `// forma:end` の間にコピーします。2 回目のインポートではそのブロックが書き換えられます。 |
| `contract forma import shadcn\|tailwind <file>`, `dtcg <file or dir>`, `pen <file>`, `astryx <file>` (`[--app dir] [--prefix prefix]`) | デザインに書き込むことなく、追加されるトークンを JSON として出力します。 |
| `contract forma serve --stdio <app dir>` | 標準入出力上の JSON Lines としてエディターにデザインを提供します。 |

`eval` は畳み込まれた（解決済みの）値を出力します。

```text
AccentColor = light-dark(#c8102eff, #ff453aff)
surface.card = light-dark(#f6f1eaff, #1f1b17ff)
text.muted = light-dark(#6b5e52ff, #a89a8cff)
brand.fill = #c8102eff
ink.on-brand = #ffffffff
radius.card = 12px
space.row = 12px
```

## 実行中のアプリを編集する

`exact set-style` と `exact set-token` は、実行中のアプリのソースを変更し、変更された行を出力します。[最初の例](/exact-docs-ja/docs/learn/forma/#write-a-design)のディレクトリでこれらのコマンドを実行してください。エンジンセッションでは、最初にカードの padding を編集してください。先にダイヤルを編集すると、リプレイ中にスタイル編集が `session.refused` で失敗する可能性があります。

```sh
exact open /
exact set-style card --property padding --value 16
exact set-token roundness --value 16px
```

`set-style` は、`app.contract` 内の指定したテスト ID を持つ要素のリテラルを追加または置換します。テスト ID を省略すると、現在選択されている要素（held selection）を編集します。属性を削除するには `--remove`、現在の記述をチェックするには `--expect` を使用します。トークンを変更するには `set-token` を使用してください。

`set-token` は、`app.forma` にトークンまたはダイヤルの新しい値を書き込みます。ダイヤルの値は定義された範囲内に収まる必要があります。Web では、`inherit` の数値ダイヤルに最初の値を設定する際、`--in low..high`（およびオプションの `--step`）で範囲を指定します。

どちらのコマンドも、そのホスト上のアプリを編集する場合は `web` または `ios` を指定し、セッションのエンジンを対象とする場合はホストを指定しません。アプリの複数の状態（state）にわたって一度にトークンを変更するには、[Exact Studio](/exact-docs-ja/docs/learn/studio/) を使用してください。
