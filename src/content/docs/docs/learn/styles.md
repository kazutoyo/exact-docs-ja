---
title: "スタイル、フォント、アイコン"
description: "スタイル、スタイル状態（style state）、パーツ（part）の再利用、フォントのバンドル、シンボルの描画、セーフエリアや折りたたみ画面に配慮したレイアウトを行います。"
---
`padding=16` のような属性は 1 つの要素のスタイルを設定します。名前付きスタイルを使うと、複数のカード間で同じ padding を共有したり、ホバー時や押下時の見た目を変更したりできます。表には、各ホストが描画するスタイルと `exact check <host>` が拒否するスタイルが示されています。名前付きの色と長さについては、[Forma によるデザイントークン](/exact-docs-ja/docs/learn/forma/)を参照してください。トランジションとアニメーションについては、[モーションとジェスチャー](/exact-docs-ja/docs/learn/motion/)を参照してください。

## 再利用可能なスタイル

`style` ブロックは、要素に記述するのと同じ形式で書かれた属性行のセットに名前を付けます。1 行に複数の属性を含めることができます。`class=Name` で要素にスタイルを適用します。

- `style Raised = Card with:` は `Card` の行をベースにして独自の行を追加します。
- `style Badge(urgent: bool):` はパラメーターを受け取り、各行はその値を使って計算できます。
- `style=[Card, Badge(true)]` は複数のスタイルを適用し、パラメーター付きスタイルには引数を渡します。後ろに書いたスタイルが前のスタイルより優先され、要素自身の属性はすべてのスタイルより優先されます。
- `use Card from "./styles.contract"` は別のファイルで宣言されたスタイルを取り込みます。
- `with style(...)` は、内部の要素に対して子要素に継承される属性（`color`、`font-size`、`font-weight`、`font-family`、`font-style`、`line-height`、`letter-spacing`、`text-align`、`color-scheme`、`direction`、`accent-color`）を設定します。

```contract
style Card:
  padding=16  border-radius=12  gap=8
  background-color="light-dark(#f1f3f5, #1c1f24)"

style Raised = Card with:
  border-width=1  border-style="solid"  border-color="light-dark(#d4dbe2, #2e4052)"

style Badge(urgent: bool):
  padding=4  border-radius=6
  background-color=(urgent ? "light-dark(#fee2e2, #7f1d1d)" : "light-dark(#dbeafe, #1e3a8a)")

component App:
  view:
    column gap=12 padding=16:
      column class=Raised padding=24:
        text "A raised card with its own padding"
      text "New" style=[Card, Badge(true)]
      with style(color="-exact-secondary-label", font-size=13):
        text "Updated today"
```

このアプリは Web、iOS、Android、macOS、Linux で `exact check` に合格します。

`exact check` は、ファイルやそのインポート内に存在しないスタイルを指定した `class=`（`lower-unknown-class`）、引数なしのパラメーター付きスタイルや括弧付きの通常スタイル（`syntax-style-args`）、パラメーターのないスタイル内の計算行（`contract-style-literal`）、`padding: 8` のような CSS 形式の記述（`syntax-expected-attr`）、`light-dark()` の代わりに使われた `@media (prefers-color-scheme: dark)`（`syntax-media-unsupported`）、および `with style(...)` 内の子要素に継承されない属性（`syntax-with-style-non-inherited`）を拒否します。

### 状態（state）に応じてスタイルを選択する

2 つのスタイルから選択するには、`class=(selected ? Selected : Plain)` を使用します。さらに多くの選択肢が必要な場合は、どちらかの分岐内で条件をネストします。各分岐ではスタイル名を指定するか、`none` を使用して要素をスタイル未適用にします。要素自身の属性は引き続き適用されます。

```contract
text "Label" class=(size == "sm" ? Small : size == "md" ? Medium : none)
```

1 つの分岐には、重複する名前や `none` を含めて最大 16 個の分岐を指定できます。ビルド時にリテラル prop によって選択が決まる場合でも、コンパイラはすべてのスタイル名をチェックします。あるスタイルで `buttonStyle` などの prop を設定する場合は、可能性のあるすべてのスタイルで設定するか、要素自体に直接設定してください。

パラメータ化されたスタイルに状態（state）を渡すには、`style=[Badge(urgent)]` を使用します。iOS、Android、macOS、および Linux はどちらの形式も受け付けます。Web では、`exact check web` を実行して、どの行が状態（state）に応じて変化できるかを確認してください。

## 状態（state）

状態（state）ブロックは、要素がその状態（state）にある間のスタイルを再設定します。スタイル内または要素配下に、単独の行として `:hover:` と記述し、その下の行にインデントしてプロパティ行を並べます。

| 状態（state） | 条件 | 使用可能な行 |
| --- | --- | --- |
| `:hover`、`:focus-visible` | ポインターが要素上にある、またはキーボードフォーカスがあるとき。 | `background-color`、`color`、`border-color`、`opacity`、`box-shadow`、`scale`、`outline` およびその個別指定プロパティ |
| `:active` | 要素が押されているとき。 | `background-color`、`color`、`cursor`、`opacity`、`scale` |
| `:disabled`、`:checked` | `disabled` が true、または `checked`、`aria-checked`、`aria-selected`、`aria-pressed` のいずれかが true のとき。 | `background-color`、`color`、`border-color`、`opacity`、`box-shadow`、`-exact-tint-color` |

`:hover` および `:focus-visible` の行はリテラル値である必要があります。`:focus`、`:hover:active` のような複合状態（state）、および同じ状態（state）に対する 2 つ目のブロックは拒否されます（`syntax-state`）。

```contract
style Tool:
  padding=8  border-radius=8  background-color="light-dark(#f1f3f5, #1c1f24)"
  :hover:
    background-color="light-dark(#e5e7eb, #2a2f36)"
  :focus-visible:
    outline="2px solid AccentColor"
  :active:
    background-color="light-dark(#d1d5db, #374151)"

component App:
  state count = 0
  action cut:
    count = count + 1
  view:
    button class=Tool press=cut:
      text "Cut"
```

このアプリは `exact check web` を通過します。iOS、Android、macOS、および Linux では `:hover`、`:focus-visible`、または `outline` を描画しないため拒否され、macOS では `:active` も拒否されます。

| 状態（state） | Web | iOS | macOS | Android | Linux |
| --- | --- | --- | --- | --- | --- |
| `:hover`、`:focus-visible` | 対応 | 拒否 | 拒否 | 拒否 | 拒否 |
| `background-color` を伴う `:active` | 対応 | 対応 | 拒否 | 未実装 | 拒否 |
| `opacity` または `scale` を伴う `:active` | 拒否 | 対応 | 拒否 | 未実装 | 拒否 |
| `color` または `cursor` を伴う `:active` | 対応 | 拒否 | 拒否 | 拒否 | 拒否 |
| `disabled=true` などのリテラルに対する `:disabled`、`:checked` | 対応 | 対応 | 対応 | 対応 | 対応 |
| `aria-pressed=bold` などの状態（state）に対する `:disabled`、`:checked` | 拒否 | 対応 | 対応 | 対応 | 対応 |

「未実装」は、`exact check android` が `:active` を受け付けるものの、Android がまだそれを描画しないことを意味します。独自の背景、枠線、角丸を持たないネイティブボタンは、プラットフォーム固有の状態（state）を維持します。つまり `:active` のみを受け付け、それ以外の状態（state）を指定すると `lower-state-target` で拒否されます。`input type="checkbox"` に対する `:checked` も同様です。どのような場合にボタンがネイティブになるかについては、[コントロールリファレンス](/exact-docs-ja/docs/reference/controls/)を参照してください。

## パーツ（Parts）

パーツブロックは、独立した要素を持たない要素内の一部にスタイルを適用します。状態（state）ブロックと同様に、コロン 2 つを付けて `::placeholder:` のように記述します。

| パーツ | 対象 | 使用可能な行 |
| --- | --- | --- |
| `::placeholder` | テキストフィールド | `color` |
| `::selection` | テキスト | `color`、`background-color` |
| `::slider-track`、`::slider-fill` | `input type="range"` | `background-color`、およびトラックの `height` |
| `::slider-thumb` | `input type="range"` | `width`、`background-color`、`box-shadow`、および `box-shadow` の `transition`。`:hover::slider-thumb` と `:active::slider-thumb` は `box-shadow` を受け付けます。 |
| `::backdrop` | `dialog` | `background-color`、`backdrop-filter` |
| `::color-swatch` | `input type="color"` | `border-width`、`border-radius` |

スライダーパーツおよび `::backdrop` では、`background-color` はリテラルの `#RRGGBB` または `#RRGGBBAA` である必要があります。幅、高さ、角丸の半径は整数ピクセル値、`backdrop-filter` は 0px から 64px までの `blur()` を指定します。`::before` と `::after` は拒否されます（`syntax-part`）。

```contract
component App:
  state query = ""
  action search(v: string):
    query = v
  view:
    column gap=12 padding=16:
      input value=query input=search placeholder="Search" aria-label="Search":
        ::placeholder:
          color="light-dark(#6b7280, #9ca3af)"
      text "Select this text":
        ::selection:
          background-color="light-dark(#bfdbfe, #1e3a8a)"
```

このアプリは Web、iOS、Android、および macOS で `exact check` を通過します。Linux は `::selection` を拒否します。

| パーツ | Web | iOS | macOS | Android | Linux |
| --- | --- | --- | --- | --- | --- |
| `::placeholder` | 対応 | 対応 | 対応 | 対応 | 対応 |
| `::selection`、`::slider-*`、`::backdrop` | 対応 | 未実装 | 未実装 | 未実装 | 拒否 |
| `::color-swatch` | 対応 | 未実装 | 拒否 | 未実装 | 拒否 |

「未実装」は、`exact check` がパーツを受け付けるものの、ホストがまだ描画しないことを意味します。macOS は `input type="color"` 自体を拒否します。

## バンドルフォント

コンポーネントの外側に記述する `font` 宣言は、フォントファイルをアプリにバンドルします。スタイル内または要素上で `font-family` にフォントファミリー名を指定し、その後に `system-ui`、`ui-sans-serif`、`sans-serif`、`ui-serif`、`serif`、`ui-monospace`、`monospace`、`ui-rounded` などの総称ファミリーをフォールバックとして記述します。

```contract
font "Inter" = "assets/fonts/InterVariable.ttf"

style Body:
  font-family="Inter, system-ui"  font-size=16

component App:
  view:
    column gap=8 padding=16:
      text "Chapter one" font-family="Inter, system-ui" font-weight=700
      text "The text of the chapter, in Inter." class=Body
```

このアプリは Web、iOS、Android、macOS、Linux で `exact check` に合格します。

- 1 行形式では、バリアブルフォントの `wght` 軸からウェイトを読み取ります。その軸を持たないフォントはウェイト 400 になります。
- `font "Inter":` のブロック形式では、ウェイトまたはウェイト範囲ごとに行を分けて 1 つのファイルを指定し、イタリック体には `italic` を付けます（例：`400 = "assets/fonts/Inter-Regular.ttf"`、`700 italic = "assets/fonts/Inter-BoldItalic.ttf"`、`100 900 = "assets/fonts/InterVariable.ttf"`）。
- `app.json` への記述は不要です。Forma の `family` トークンでもバンドルされたファミリーを指定できます（例：`family.text = "Inter", system-ui`）。

`exact check` は、絶対パス・`..` を含むパス・`assets/` 外のパス（`lower-font-path`）、WOFF2 など TTF や OTF 以外のファイル（`lower-font-format`）、存在しないファイル（`lower-font-unreadable`）、総称ファミリーや宣言済みファミリーと重複するファミリー名（`lower-font-duplicate`）、1〜1000 の範囲外のウェイトや逆順のウェイト範囲（`syntax-font-weight`）を拒否します。

Web では各書体を `@font-face` と `font-display: swap` で読み込みます。iOS と macOS では Core Text にファイルを登録します。macOS（`ATSApplicationFontsPath`）と Android がバンドルできるよう、フォントファイルは `assets/fonts/` に配置してください。Android は 1 書体あたり最大 8 MiB、合計最大 24 MiB まで対応しています。Linux は宣言を受け付けますが、バンドルされたフォントファイルの読み込みにはまだ対応していません。

## アイコンとシンボル

`image "symbol:<name>"` はアイコンを描画します。`color` で色を指定し、`font` で本来のサイズを指定します（`font="-exact-title1"` は読者のテキストサイズに追従します）。`width` と `height` でボックスのサイズを設定します。シンボルは次の 3 つのソースのいずれかから取得されます。

- `symbol:<role>` は、`add`、`search`、`heart-fill` のように各ホストが独自のセットから描画するアイコンを指定します。全一覧は `contract vocab symbol` を実行して確認してください。未知のロールは `lower-attr-value` で拒否され、`gearshape` のような別名を指定すると `lower-symbol-alias` で警告が出ます。
- `symbol:sf/<name>` は SF Symbol を指定します。名前が Forma アイコンまたはロールに一致する場合、コンパイラはそのアイコンまたはロールを使用し、`lower-symbol-alias` で警告を出します。たとえば `symbol:sf/gearshape` は `symbol:settings` になります。その他の SF Symbol については、`app.json` の `host` 配下に列挙されたホストのうち画像を空白のままにするホストについて、`exact check` が `lower-symbol-platform` で警告を出します。
- `symbol:icon.<name>` は、`app.forma` の `icons` ブロックで定義されたアイコントークンです（[Forma によるデザイントークン](/exact-docs-ja/docs/learn/forma/)を参照）。例：`icon.split = icon(sf "rectangle.split.2x1", svg "icons/split.svg")`。`sf` には SF Symbol を、`svg` には `assets/` 配下のファイルパスを指定します。

```contract
component App:
  view:
    row gap=16 padding=16 align-items="center":
      image "symbol:add" aria-label="Add"
      image "symbol:icon.split" aria-label="Split view" font="-exact-title1"
      image "symbol:icon.split" aria-label="Split view" width=24 height=24 color="AccentColor"
```

このトークンを `app.forma` に記述し、テンプレート SVG を `assets/icons/split.svg` に配置すると、このアプリは Web、iOS、Android、macOS、および Linux で `exact check` を通過します。テンプレート SVG には、`<svg>` の `viewBox` 内に単一の不透明色で塗りつぶされた `<path>` 要素のみを含め、すべて同一の `fill-rule`（`nonzero` または `evenodd`）を使用する必要があります。ストローク、変形（transform）、不透明度（opacity）、およびその他の要素は含められません。ファイルサイズは最大 64 KiB です。`app.json` の `host` にホストが列挙されている場合、`exact check` はいずれかのホストが描画できないアイコンを拒否します（`forma-icon-missing`）。`sf` のみを持つアイコンには、Web、Android、および Linux 向けの `svg` が必要です。

| ソース | Web | iOS | macOS | Android | Linux |
| --- | --- | --- | --- | --- | --- |
| `symbol:<role>` | 対応 | 対応 | 対応 | 対応 | 対応 |
| `svg` を持つ `symbol:icon.<name>` | 対応 | 対応 | 対応 | 対応 | 対応 |
| 一致するアイコンやロールがない `symbol:sf/<name>` | 拒否 | 対応 | 対応 | 未実装 | 拒否 |

## セーフエリアとレイアウト領域

`env()` はホストが報告するインセットを読み取ります。単独で使用するか、`calc()` または `max()` の内部で使用します。`<edge>` には `top`、`right`、`bottom`、または `left` を指定します。

| 名前 | インセット |
| --- | --- |
| `safe-area-inset-<edge>` | セーフエリア。 |
| `-exact-layout-margins-inset-<edge>` | プラットフォームのレイアウトマージン（少なくともセーフエリア以上）。 |
| `-exact-readable-content-inset-<edge>` | マージンの内側にある、読みやすい幅の領域。 |
| `-exact-safe-area-corners-inset-<edge>`、`-exact-layout-margins-corners-inset-<edge>`、`-exact-readable-content-corners-inset-<edge>` | ディスプレイやウィンドウの角も避けた同じ領域。 |
| `titlebar-area-x`、`-y`、`-width`、`-height` | ウィンドウのコントロール横にあるタイトルバー領域。 |

未知の名前は `lower-attr-value` で拒否され、有効な名前の一覧が表示されます。`env(keyboard-inset-height)` は存在しません。`exactViewport()` がキーボードの高さを `keyboardHeight` として、セーフエリアを `safeAreaTop`、`safeAreaRight`、`safeAreaBottom`、`safeAreaLeft` として報告します。

```contract
type Viewport = {
  keyboardHeight: number,
}

style Screen:
  padding-top="env(-exact-safe-area-corners-inset-top)"
  padding-bottom="calc(env(safe-area-inset-bottom) + 16px)"
  padding-left="max(env(safe-area-inset-left), env(-exact-readable-content-inset-left))"
  padding-right="max(env(safe-area-inset-right), env(-exact-readable-content-inset-right))"

component App:
  resource viewport = exactViewport() as shape Viewport
  view:
    column class=Screen gap=8:
      text "Each line keeps to a width that is comfortable to read."
      column padding-bottom=viewport.keyboardHeight:
        text "Above the keyboard"
```

このアプリは Web、iOS、Android、macOS、および Linux で `exact check` を通過します。iOS 26 以降では各領域が個別に報告されます（それ以前の iOS バージョンではセーフエリアにフォールバックします）。Android はウィンドウのインセットをセーフエリアとして報告します。領域を報告しないホストでは、すべての領域がセーフエリアになります。

## 折りたたみ端末（Foldables）

`exactViewport()` は折りたたみ端末の保持状態（state）を報告します。`devicePosture` は `"folded"` または `"continuous"` となり、`horizontalViewportSegments` と `verticalViewportSegments` は各軸上の画面セグメント数を返します。`env(viewport-segment-<side> x y)` は 0 から数えて列 `x`・行 `y` にあるセグメントの端を読み取ります。`<side>` には `top`、`right`、`bottom`、`left`、`width`、または `height` を指定します。このアプリは横に並んだ 2 つのセグメントの 2 番目にペインを配置します。

```contract
type Viewport = {
  devicePosture: string,
  horizontalViewportSegments: number,
}

component App:
  resource viewport = exactViewport() as shape Viewport
  derive book = viewport.horizontalViewportSegments == 2
  view:
    main width="100%" height="100%" position="relative":
      column position="absolute" top=0 bottom=0 padding=16:
        left=(book ? "env(viewport-segment-left 1 0)" : "0px")
        width=(book ? "env(viewport-segment-width 1 0)" : "100%")
        text `Posture: ${viewport.devicePosture}`
```

このアプリは Web、iOS、Android、macOS、および Linux で `exact check` を通過します。iOS と Android は折りたたみを報告し、Web ではブラウザーがそれを報告します。macOS と Linux は 1 つのセグメントと `continuous` の姿勢（posture）を報告します。
