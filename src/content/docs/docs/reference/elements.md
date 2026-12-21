---
title: "Web における Contract 要素とスタイル"
description: "Web コンパイラが受け付ける要素、属性、スタイルを確認します。"
---
アプリを公開する方法については、[ウェブサイトガイド](/exact-docs-ja/docs/start-site/)を参照してください。以下の各行では、記述された要素またはスタイルに対する Web 投影（web projection）を示します。

レイアウトサイズを保持したままボックス全体をクリップするには、`clip-path="inset(50%)"` を使用します。`clip-path=(clipped ? "inset(50%)" : "none")` のようなバインディングは、ポインター入力を受け取れる位置を変更します。ボタンのアクセシブルネーム（accessible name）とキーボードフォーカスの動作は維持されます。

`text` 段落内にインラインリンクを配置するには、`text` 要素（ラン）に `href` を指定します。

```contract
text:
  text("See ")
  text("details", href="https://example.org/details")
  text(" here.")
```

<!-- Generated admission table -->

| Contract 要素 | Web 投影 |
|---|---|
| `card`, `container` | Contract の表記 — ボックスは `view`（または `column`、`row`）であり、このファイル内で宣言された `style` によってスタイル設定されます。 |
| `divider` | Contract の表記 — 区切り線は `hr` です。 |
| `div` | Contract の表記 — フレックスコンテナは `column` または `row`、プレーンなボックスは `view` です。 |
| `grid` | Contract の表記 — グリッドは `grid-template-columns` を指定した `view display="grid"`、または `row` を並べた `column` です。 |
| `heading` | Contract の表記 — 見出しは `h1`（レベルに応じて `h6` まで）です。 |
| `flex`, `hstack`, `stack`, `vstack` | Contract の表記 — 水平スタックは `row`、垂直スタックは `column` です。 |
| `label` | Contract の表記 — ラベルはフィールドの横にある `text` であり、フィールドには `aria-label`（またはテキストの `id` を指定した `aria-labelledby`）で名前を付けます。 |
| `br` | Contract の表記 — 改行は新しい `text`、または `white-space="pre-line"` を指定した文字列内の `\n` です。 |
| `a` | Contract の表記 — リンクは `link` です。 |
| `meta`, `title` | Contract の表記 — ページのタイトルと説明は `head title=… description=…` です。 |
| `spacer` | Contract の表記 — スペーサーは `row` または `column` 内の `view flex=1` です。 |
| `icon` | Contract の表記 — アイコンは `image "symbol:<role>"` または `svg` です。 |
| `img`, `picture` | Contract の表記 — 画像は `image` です。 |
| `code`, `paragraph`, `pre`, `small`, `subtitle` | Contract の表記 — テキストは `text` であり、属性（`font-size`、`font-family`、`white-space`）によってスタイル設定されます。 |
| `b`, `i`, `span` | Contract の表記 — テキストは `text` です。 |
| `details`, `summary` | Contract の表記 — `details` は存在しません。状態（state）に `open` を保持し、`if open` で本文を表示して、`button` から切り替えます。 |
| `form` | Contract の表記 — `form` は存在しません。フィールドでの Enter はその `submit`（`input … submit=save`）であり、`button` の `press` がアクションを実行します。 |
| `head` | ドキュメントメタデータ |
| `canvas` | 描画専用です。描画サーフェスには独自のレンダラーとライフサイクルが必要なため、それ以外の用途では拒否されます。 |
| `article`, `aside`, `audio`, `button`, `caption`, `dialog`, `em`, `footer`, `h1`, `h2`, `h3`, `h4` | 同名の HTML 要素 |
| `h5`, `h6`, `header`, `hr`, `iframe`, `input`, `li`, `main`, `nav`, `ol`, `option`, `progress` | 同名の HTML 要素 |
| `section`, `select`, `strong`, `table`, `tbody`, `td`, `textarea`, `tfoot`, `th`, `thead`, `time`, `tr` | 同名の HTML 要素 |
| `ul`, `video` | 同名の HTML 要素 |
| `feBlend`, `feColorMatrix`, `feComponentTransfer`, `feComposite`, `feConvolveMatrix`, `feDiffuseLighting`, `feDisplacementMap`, `feDistantLight`, `feDropShadow`, `feFlood`, `feFuncA`, `feFuncB` | 拒否されます。SvgFe 投影：フィルタープリミティブには対応する `fe` タグとライティング用子要素の分岐が必要です。 |

| `feFuncG`, `feFuncR`, `feGaussianBlur`, `feMergeNode`, `feMerge`, `feMorphology`, `feOffset`, `fePointLight`, `feSpecularLighting`, `feSpotLight`, `feTile`, `feTurbulence` | 拒否されます。SvgFe 投影：フィルタープリミティブには対応する `fe` タグとライティング用子要素の分岐が必要です。 |
| `input type="radio"` | 拒否されます。control Radio 投影：ラジオボタンには制御されたグループ選択が必要なため、`select` を使用してください。 |
| `dd` | 拒否されます。セマンティック要素 `dd` には Web 用の分岐が必要です。 |
| `dl` | 拒否されます。セマンティック要素 `dl` には Web 用の分岐が必要です。 |
| `dt` | 拒否されます。セマンティック要素 `dt` には Web 用の分岐が必要です。 |
| `circle`, `clipPath`, `defs`, `ellipse`, `filter`, `foreignObject`, `g`, `line`, `linearGradient`, `marker`, `mask`, `path` | 同名の SVG 要素 |
| `pattern`, `polygon`, `polyline`, `radialGradient`, `rect`, `stop`, `svg`, `symbol`, `tspan`, `use` | 同名の SVG 要素 |
| `link` | `<a>` |
| `blockquote`, `box`, `column`, `list`, `p`, `row`, `scroll`, `text`, `view`, `widget-surface` | `<div>` |
| `remote-surface` | `<exact-slot>` |
| `image` | `<img>` |
| `input type="checkbox"`, `input type="date"`, `input type="datetime-local"`, `input type="file"`, `input type="range"`, `input type="time"` | `<input>` |

| Contract スタイル | Web 投影 |
|---|---|
| `--exact-safe-area-inset-bottom`, `--exact-safe-area-inset-left`, `--exact-safe-area-inset-right`, `--exact-safe-area-inset-top`, `-webkit-font-smoothing`, `-webkit-text-stroke-color`, `-webkit-text-stroke-width`, `accent-color`, `align-content`, `align-items`, `align-self`, `animation` | 同名の CSS プロパティ |
| `appearance`, `aspect-ratio`, `backdrop-filter`, `backface-visibility`, `background-attachment`, `background-clip`, `background-color`, `background-image`, `border-bottom-color`, `border-bottom-left-radius`, `border-bottom-right-radius`, `border-bottom-style` | 同名の CSS プロパティ |
| `border-bottom-width`, `border-left-color`, `border-left-style`, `border-left-width`, `border-right-color`, `border-right-style`, `border-right-width`, `border-spacing`, `border-top-color`, `border-top-left-radius`, `border-top-right-radius`, `border-top-style` | 同名の CSS プロパティ |
| `border-top-width`, `bottom`, `box-shadow`, `box-sizing`, `break-after`, `break-before`, `break-inside`, `caret-color`, `clip-path`, `clip-rule`, `color-interpolation-filters`, `color-scheme` | 同名の CSS プロパティ |
| `color`, `column-count`, `column-fill`, `column-gap`, `column-rule-color`, `column-rule-style`, `column-rule-width`, `column-width`, `contain-intrinsic-height`, `content-visibility`, `corner-shape`, `cursor` | 同名の CSS プロパティ |
| `cx`, `cy`, `direction`, `display`, `dominant-baseline`, `dynamic-range-limit`, `field-sizing`, `fill-opacity`, `fill-rule`, `fill`, `filter`, `flex-basis` | 同名の CSS プロパティ |
| `flex-direction`, `flex-grow`, `flex-shrink`, `flex-wrap`, `flood-color`, `flood-opacity`, `font-family`, `font-feature-settings`, `font-optical-sizing`, `font-size`, `font-stretch`, `font-style` | 同名の CSS プロパティ |
| `font-variant-ligatures`, `font-variant-numeric`, `font-variation-settings`, `font-weight`, `grid-auto-flow`, `grid-column`, `grid-row`, `grid-template-columns`, `grid-template-rows`, `height`, `hyphens`, `image-rendering` | 同名の CSS プロパティ |
| `inset-block-end`, `inset-block-start`, `inset-inline-end`, `inset-inline-start`, `interpolate-size`, `isolation`, `justify-content`, `justify-items`, `left`, `letter-spacing`, `lighting-color`, `line-height` | 同名の CSS プロパティ |
| `margin-bottom`, `margin-left`, `margin-right`, `margin-top`, `marker-end`, `marker-mid`, `marker-start`, `mask-image`, `mask-type`, `mask`, `max-height`, `max-width` | 同名の CSS プロパティ |
| `min-height`, `min-width`, `mix-blend-mode`, `object-fit`, `opacity`, `order`, `orphans`, `outline-color`, `outline-offset`, `outline-style`, `outline-width`, `overflow-wrap` | 同名の CSS プロパティ |

| `overflow-x`, `overflow-y`, `overscroll-behavior-x`, `overscroll-behavior-y`, `padding-bottom`, `padding-left`, `padding-right`, `padding-top`, `paint-order`, `perspective-origin`, `perspective`, `pointer-events` | 同名の CSS プロパティ |
| `position-area`, `position-try-fallbacks`, `position`, `r`, `resize`, `right`, `rotate`, `row-gap`, `rx`, `ry`, `scale`, `scroll-behavior` | 同名の CSS プロパティ |
| `scroll-margin-bottom`, `scroll-margin-left`, `scroll-margin-right`, `scroll-margin-top`, `scroll-padding-bottom`, `scroll-padding-left`, `scroll-padding-right`, `scroll-padding-top`, `scroll-snap-align`, `scroll-snap-stop`, `scroll-snap-type`, `scroll-timeline-axis` | 同名の CSS プロパティ |
| `scrollbar-width`, `shape-margin`, `stop-color`, `stop-opacity`, `stroke-dasharray`, `stroke-dashoffset`, `stroke-linecap`, `stroke-linejoin`, `stroke-miterlimit`, `stroke-opacity`, `stroke-width`, `stroke` | 同名の CSS プロパティ |
| `text-align`, `text-anchor`, `text-box-edge`, `text-box-trim`, `text-decoration-line`, `text-indent`, `text-overflow`, `text-shadow`, `text-transform`, `text-wrap-style`, `top`, `touch-action` | 同名の CSS プロパティ |
| `transform-box`, `transform-origin`, `transform`, `transition`, `user-select`, `vector-effect`, `view-timeline-axis`, `visibility`, `white-space`, `widows`, `width`, `x` | 同名の CSS プロパティ |
| `y`, `z-index` | 同名の CSS プロパティ |
| `-webkit-text-stroke`, `border-bottom`, `border-color`, `border-left`, `border-radius`, `border-right`, `border-style`, `border-top`, `border-width`, `border`, `column-rule`, `columns` | CSS の個別プロパティ（longhand）に展開 |
| `flex`, `font`, `gap`, `inset`, `margin-block`, `margin-inline`, `margin`, `marker`, `overflow`, `overscroll-behavior`, `padding-block`, `padding-inline` | CSS の個別プロパティ（longhand）に展開 |
| `padding`, `scroll-margin`, `scroll-padding`, `text-box` | CSS の個別プロパティ（longhand）に展開 |
| `-exact-mode` | Forma モードの選択 |
| `-exact-hit-slop-bottom`, `-exact-hit-slop-left`, `-exact-hit-slop-right`, `-exact-hit-slop-top`, `-exact-hit-slop`, `::placeholder color` | コントロールの CSS 状態（state）またはパーツに対するリテラルカラー |
| `press_background_color`, `press_color`, `press_cursor`, `press_scale` | 直接対応するスタイル属性なし |
| `-exact-content-transition`, `-exact-control-size`, `-exact-corner-style`, `-exact-glass-tint`, `-exact-hover-effect`, `-exact-safe-area-ignore`, `-exact-safe-area`, `-exact-scroll-edge-effect-hidden`, `-exact-scroll-edge-effect-style`, `-exact-scroll-edge-effect`, `-exact-smart-invert`, `-exact-symbol-effect` | CSS プロジェクタにより拒否（ネイティブホストの挙動であり、対応する CSS プロパティなし） |

| `-exact-symbol-palette`, `-exact-symbol-rendering`, `-exact-symbol-value`, `-exact-tint-adjustment` | CSS プロジェクタにより拒否（ネイティブホストの挙動であり、対応する CSS プロパティなし） |
| `-exact-press-opacity-to`, `-exact-press-opacity` | CSS プロジェクタにより拒否（押下中にホストが適用する押下時の見た目） |
| `shape-outside` | CSS プロジェクタにより拒否（専用の CSS プリンタとブラウザケースを必要とする構造化値） |
| `wrap-flow` | CSS プロジェクタにより拒否（絶対配置の排他領域にはレイアウト統合が必要であり、Chrome は wrap-flow を実装していないため） |
| `vertical-align` | CSS プロジェクタにより拒否（インライン画像およびアトムペイント行には段落アトムプロジェクションが必要なため） |
| `-exact-drag-timeline`, `-exact-exit-animation`, `-exact-layout-transition`, `-exact-translate-velocity` | CSS プロジェクタにより拒否（エンジンが実行するモーションであり、静的ページには含まれないため） |
| `translate` | CSS プロジェクタにより拒否（平面移動のみ静的プリンタを持つため）、`translate` |
| `-exact-fit` | CSS プロジェクタにより拒否（テキスト縮小には実測ベースのフォントスケーリングが必要であり、CSS に同等のプロパティがないため） |
| `-exact-animation-trigger`, `animation-range`, `animation-timeline`, `scroll-timeline-name`, `timeline-scope`, `view-timeline-inset`, `view-timeline-name` | CSS プロジェクタにより拒否（タイムライン値にはアニメーション対象とスクロール駆動のブラウザケースが必要なため） |
| `scroll-timeline` | CSS プロジェクタにより拒否（タイムライン値にはアニメーション対象とスクロール駆動のブラウザケースが必要なため）、`scroll-timeline-axis` |
| `view-timeline` | CSS プロジェクタにより拒否（タイムライン値にはアニメーション対象とスクロール駆動のブラウザケースが必要なため）、`view-timeline-axis` |
| `zoom` | CSS プロジェクタにより拒否（zoom には Web プレビューサイズと zoom プロジェクションが必要なため） |
| `-exact-press-haptic` | ブラウザが対応している場合、有効なコントロールでのプライマリ pointer-down 時にバイブレーションを要求 |
| `line-clamp` | `-webkit-line-clamp` |
| `animation-delay`, `animation-direction`, `animation-duration`, `animation-fill-mode`, `animation-iteration-count`, `animation-name`, `animation-play-state`, `animation-timing-function` | `animation` |
| `-exact-tint-color` | `color` |
| `outline` | `outline-style` |
| `text-decoration` | `text-decoration-line` |
| `text-wrap` | `text-wrap-style` |
