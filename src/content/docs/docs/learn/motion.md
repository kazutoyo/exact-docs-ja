---
title: "モーションとジェスチャー"
description: "トランジションやキーフレームで変化をアニメーション化し、「視差効果を減らす」設定を尊重しつつ、ドラッグ、スワイプ、フォトジェスチャーを追加します。"
---
スタイル値が目標値を表し、モーションはその値へビューがどう到達するかを定義します。`transition` はある値から次の値への変化をアニメーション化し、`keyframes` は一連の値を順番に再生し、`gesture` は指でビューを直接動かせるようにします。

ホスト対応表（Windows を除く、`exact check` が実行される 5 つのホストを対象としています）において、「対応」はホストがそれを再生することを、「拒否」は `exact check` がそれを拒否することを、「未実装」は `exact check` が受け付けるもののホストがまだ再生しないことを意味します。[Web における Contract 要素とスタイル](/exact-docs-ja/docs/reference/elements/)には、各スタイルに対して Web が出力する内容がまとめられています。

## `transition` で変化をアニメーション化する

`transition` は CSS の一括指定構文（プロパティ、所要時間、イージング、および任意の遅延時間）を受け取り、複数項目はカンマで区切ります。`picked` が変化すると、ボックスは 200 ms かけてフェードしながら新しい値へと拡大します。

```contract
component Card:
  state picked = false
  action toggle:
    picked = !picked
  view:
    column padding=16 gap=12:
      button "Pick" press=toggle
      box width=80 height=80 border-radius=12 background-color="AccentColor"
        opacity=(picked ? 1 : 0.4)
        scale=(picked ? 1.2 : 1)
        transition="opacity 200ms ease, scale 200ms ease"
```

- **プロパティ:** `translate`、`scale`、`rotate`、`opacity`、`color`、`background-color`、`border-color` と各辺の境界色、`-exact-tint-color`、`box-shadow`、数値の `height`、および SVG プロパティの `fill`、`stroke`、`stroke-dashoffset`、`r`、`cx`、`cy`、`x`、`y`、`rx`、`ry`、`d`。`width`、`margin`、`gap` などのレイアウトプロパティは `lower-attr-value` で拒否されるため、これらには `-exact-layout-transition` を使用してください。
- **イージング:** `linear`、`ease`、`ease-in`、`ease-out`、`ease-in-out`、`step-start`、`step-end`、`cubic-bezier()`、`steps()`、`linear()`、および `-exact-spring()`。
- 1 つのノードには最大 8 個のトランジションを指定でき、それぞれ独自の所要時間、イージング、遅延時間を持てます。中断や反転の挙動は CSS Transitions のルールに従います。
- `transition=(still ? "none" : "opacity 200ms ease")` のようなバインド値を使うと、トランジションのオン・オフを切り替えられます。Android はこれを拒否します（`style-binding.computed`）。
- ここと `animation` では、所要時間とイージングの代わりに `app.forma` の duration トークンおよび easing トークンを使用できます（[Forma によるデザイントークン](/exact-docs-ja/docs/learn/forma/)を参照）。

| トランジション | Web | iOS | macOS | Android | Linux |
| --- | --- | --- | --- | --- | --- |
| `scale` | 対応 | 対応 | 対応 | 対応 | 拒否 |
| `opacity`、`background-color` | 対応 | 対応 | 対応 | 未実装 | 拒否 |
| `translate` | 拒否 | 対応 | 対応 | 未実装 | 拒否 |
| `height` | 対応 | 対応 | 拒否 | 未実装 | 拒否 |
| バインドされた `rotate` | 対応 | 対応 | 拒否 | 拒否 | 拒否 |
| `color`、`box-shadow` | 対応 | 拒否 | 拒否 | 未実装 | 拒否 |
| `steps()` または `linear()` イージング | 対応 | 拒否 | 拒否 | 未実装 | 拒否 |

- Web は、バインドされたスタイルが `opacity`、`background-color`、または `color` のみであるノードを拒否し（`web.static-required`）、このカードのように `scale` も同時にバインドされている場合に受け付けます。macOS はボックスのサイズが変わらない場合にのみ `scale` をアニメーション化します。
- Android は `scale` 以外のすべてのプロパティで新しい値へ即座に切り替わります。再生できないプロパティやイージングを含む項目があるとそこでリストが打ち切られ、それ以降の項目は失われます。Linux が再生できるトランジションは 1 つだけで、[シート](/exact-docs-ja/docs/learn/motion/#resize-a-sheet)に対するリテラル `height` トランジションです。

## スプリング（Springs）

`-exact-spring(stiffness, damping, mass)` は `transition="scale -exact-spring(180, 12, 1)"` のように `transition` で使用するイージングです。引数を省略すると `100, 10, 1` が使われます。指定する場合は 3 つすべてを指定し、stiffness と mass は 0 より大きく、damping は 0 以上にする必要があります。

- スプリングには所要時間を指定しません。変位と速度の両方が 0.001 未満になるか、10 秒が経過するまで、stiffness、damping、mass によって再生時間が決まります。`scale 300ms -exact-spring()` は `lower-attr-value` で拒否されます。スプリングを遅延させるには、`opacity 0s -exact-spring() 200ms` のように `0s` に続けて遅延時間を記述してください。
- `animation` はスプリングを拒否します（`lower-attr-value`）が、`-exact-layout-transition` はスプリングを受け付けます。
- Web はスプリングを CSS の `linear()` ストップに変換し、8,192 セグメントを超えるカーブは拒否します。iOS と macOS は `CASpringAnimation` を実行します。Android は `scale` とレイアウトトランジションでスプリングを実行します。Linux はスプリングを拒否します。

## `keyframes` でシーケンスを再生する

`keyframes` ブロックでは、`from`、`to`、パーセンテージ、または `0%, 100%` のようなリストとしてステップを並べ、それぞれの後ろにスタイルと任意の `animation-timing-function` を続けます。`animation` は `pulse 1.6s ease-in-out 200ms 3 alternate both` のような CSS の一括指定構文でそれを再生します。`"none"` を含むバインドされた選択肢を使うと、再生を開始・停止できます。

```contract
keyframes breathe:
  0%, 100% opacity=1
  50% opacity=0.4

component Save:
  state saving = true
  action toggle:
    saving = !saving
  view:
    column padding=16 gap=12:
      button "Save" press=toggle
      text "Saving" animation=(saving ? "breathe 1.6s ease-in-out infinite" : "none")
```

- 1 つのノードには最大 8 個のアニメーション、1 つのルールには最大 32 個のキーフレームを指定できます。行のインデックスから計算した遅延時間などの算出値は、Web、iOS、macOS、および Linux では拒否されます。
- Android は `exact check android` でこれらを受け付けるものの、キーフレーム、終了アニメーション、`:active` の押下フィードバックをまだ再生しません。
- Web はブラウザーが実行する CSS `@keyframes` を出力するため、定数アニメーションのみのページでは JavaScript を配信せずに済みます。iOS は `opacity`、`translate`、`scale`、`rotate`、`background-color` のトラックをアニメーション化します。macOS は `opacity`、`translate`、および平面 `rotate` のトラックを再生します。Linux は `keyframes` を 1 つでも宣言しているアプリを拒否します。

## 終了アニメーションとレイアウトアニメーション

`-exact-exit-animation` は、`if` 分岐または `for` 行が削除されたときに再生する `keyframes` ルールを指定します。要素は即座にレイアウトから外れ、それ以上入力を受け付けなくなります。アニメーションは終了する必要があり、`infinite` や `paused` は `lower-exit-endless` で拒否されます。`-exact-layout-transition` は所要時間とイージング、またはスプリングを受け取ります。状態（state）の変化によってボックスが移動したりサイズが変わったりすると、ボックスは新しい位置とサイズへアニメーションで移行し、その子要素は即座に最終レイアウトを取ります。

```contract
keyframes leave:
  to opacity=0

component Banner:
  state shown = true
  action toggle:
    shown = !shown
  view:
    column padding=16 gap=8:
      button "Toggle" press=toggle
      if shown:
        text "Update ready" -exact-exit-animation="leave 200ms ease-in both"
      box width=48 height=48 background-color="AccentColor"
        margin-left=(shown ? 0 : 100)
        -exact-layout-transition="320ms ease"
```

| スタイル | Web | iOS | macOS | Android | Linux |
| --- | --- | --- | --- | --- | --- |
| `-exact-exit-animation` | 拒否 | 対応 | 対応 | 未実装 | 拒否 |
| `-exact-layout-transition` | 拒否 | 対応 | 対応 | 対応 | 拒否 |

- macOS は開始時と終了時で同じトラックをサポートします。iOS では「視差効果を減らす（Reduce Motion）」が有効な場合、ビューがウィンドウ内にない場合、および要素が閉じようとしている画面内やアラートの下にある場合、終了アニメーションをスキップします。
- Android は上記の `box` のような子要素を持たない要素に対してのみレイアウトトランジションを再生し、それ以外では `value.style.layout_transition` で拒否します。`sharedElement` は iOS、macOS、および Android で `exact check` を通過しますが、まだどのホストもアニメーション化しません。

## 押下フィードバック

`scale` を含む `:active` ブロックと `transition` を組み合わせると、ボタンが押されている間だけボタンが縮小します。`-exact-press-haptic` は押下開始時に `selection`、`impact-light`、`impact-medium`、`impact-heavy`、`impact-soft`、または `impact-rigid` を再生します（iOS ではタッチダウン時、Web では `navigator.vibrate` を使用）。このボタンには、素のボックスである `appearance="none"` を使用します（[コントロール](/exact-docs-ja/docs/reference/controls/)を参照）。ネイティブボタンに対する `:hover` ブロックは `lower-state-target` で拒否されます。

```contract
component Counter:
  state n = 0
  action add:
    n = n + 1
  view:
    button appearance="none" press=add -exact-press-haptic="impact-light":
      transition="scale 120ms ease-out"
      :active:
        scale=0.97
      text `Added ${n}`
```

| フィードバック | Web | iOS | macOS | Android | Linux |
| --- | --- | --- | --- | --- | --- |
| `scale` を伴う `:active` | 拒否 | 対応 | 拒否 | 未実装 | 拒否 |
| `-exact-press-haptic` | 対応 | 対応 | 拒否 | 拒否 | 拒否 |
| `scale` を伴う `:hover` または `:focus-visible` | 対応 | 拒否 | 拒否 | 拒否 | 拒否 |

## 視差効果を減らす設定への配慮

`exactViewport()` リソースからユーザーの設定を読み取り、それに応じて値を選択します。このビューは、ユーザーがモーションを減らすよう設定している場合、開始アニメーションをスキップします。

```contract
keyframes rise:
  from opacity=0

type Media = {
  prefersReducedMotion: bool,
}

component Welcome:
  resource media = exactViewport() as shape Media
  derive still = media.prefersReducedMotion
  view:
    column padding=16 gap=8 animation=(still ? "none" : "rise 320ms ease-out both"):
      text "Welcome"
```

- **Web** は設定値を報告します。トランジションとアニメーションはそのままのタイミングで再生されるため、リソースを使って切り替えてください。ジェスチャーのスプリングはこの設定を無視します。`style` ブロック内の `when env.reducedMotion:` も Web では動作しますが、他のホストでは `resources.transient` で拒否されます。
- **iOS** は「視差効果を減らす」設定を報告します。これがオンの場合、トランジションは終了状態へ即座に飛び、キーフレームと終了アニメーションはスキップされ、押下フィードバックは即時反映されます。ジェスチャーのスプリングは引き続き再生されます。
- **macOS** は `exactViewport()` から常に `false` を返します。「視差効果を減らす」がオンの場合、トランジションは終了状態へ即座に飛び、ホストはキーフレームと終了アニメーションの再生をスキップします。`forwards` または `both` の fill を持つ有限アニメーションは最終値を維持します。
- **Android** は常に `false` を返します。「アニメーションを削除」がオンの場合、`scale` とレイアウトトランジションは終了状態へ即座に飛びます。
- **Linux** は常に `false` を返し、この例では `keyframes` を使用しているため拒否されます。GTK アニメーションがオフの場合、シートは収束アニメーションをスキップします。

## ジェスチャー

`gesture="..."` は指で要素を動かす方法を宣言します。値は `;` で区切られた節のリテラル文字列で、コンビネータは 0 から数えたインデックスによって 2 つの節を結合します。子要素を持つ要素では、[シート](/exact-docs-ja/docs/learn/motion/#resize-a-sheet)の例のように、そのブロック内のインデントされた行として `gesture` とそのハンドラーを記述します。ジェスチャーアクションが受け取る値はすべて `number` です。別の型のパラメーターは `analyze-handler-type` で拒否されます。

```contract
component Photo:
  state x = 0
  state y = 0
  state zoom = 1
  action place(nx: number, ny: number, scale: number, vx: number, vy: number, vscale: number):
    x = nx
    y = ny
    zoom = scale
  action reset:
    zoom = 1
  view:
    column padding=16 overflow="hidden":
      box width=200 height=120 background-color="AccentColor"
        gesture="photo-transform(min-scale=1, max-scale=4); tap(taps=2); simultaneous(0, 1)"
        transformrelease=place
        dblclick=reset
        translate=`${x}px ${y}px`
        scale=zoom
```

| 節とデフォルト値（時間は秒単位） | ハンドラー | アクションが受け取る値 |
| --- | --- | --- |
| `swipe(right\|left\|both, knee=64, resistance=0.2, commit=…, scroll=directional)` | `swiperight`、`swipeleft` | なし |
| `detents(translate, d0, d1, ..., resistance=0.2, scroll=directional)` | `detentrelease` | ターゲット位置、速度 |
| `detents(height, d0, d1, ...)`、`height-drag(min=0, max=600, detents=a b c, scroll=block)` | `heightrelease` | 高さ、速度 |
| `photo-transform(min-scale=1, max-scale=4, cx=0, cy=0, scroll=block)` | `transformrelease` | x、y、scale、およびそれぞれの速度（計 3 つ） |
| `tap(taps=1, slop=4, max-duration=0.35, gap=0.30)` | `dblclick`（`taps` が 2〜5 の場合） | なし |
| `long-press(duration=0.4, slop=10, scroll=block)` | `longpress` | なし |
| `pan(x\|y\|any, slop=4, pointers=1)` | `panrelease` | 水平速度、垂直速度 |
| `pinch(min-delta=0.05)`、`rotate(min-deg=5)` | まだありません | |

- **コンビネータ:** `simultaneous(i, j)`、`exclusive(i, j)`、`sequence(i, j)`（または `sequence(i, j, gap=0.25)`）、および `require-failure(i, j)`。`gap` を省略した場合、`sequence(i, j)` は `i` が開始するとすぐに `j` のロックを解除するため、`long-press(duration=0.35); pan; sequence(0, 1)` は指を離さずに長押ししてからドラッグする操作になります。`gap` を指定すると、`i` の終了後に `j` がロック解除され、`gap` 秒以内に開始する必要があります。
- **スクロール:** `scroll=` は `yield`、`block`、`simultaneous`、`directional`、または `handoff` を取り、ジェスチャーが外側のスクロールビューとタッチをどのように共有するかを設定します。
- **制限:** 1 つの節につき最大 16 個のディテント、同時タッチ数は最大 16、また `sequence` と `require-failure` のチェーンは最大 8 段階までです。指を離すと、ホストは独自のスプリング（stiffness、damping、mass）で要素を落ち着かせます（iOS は 300, 32, 1、Android は 320, 34, 1、Web は 280, 30, 1）。

Web は WebAssembly ランタイムである `motion.wasm` 上でジェスチャーを実行します。リリースには `web-motion` パートを含めることができます。チェックアウト環境では、`exact check web` と Web ビルドが互換性のあるランタイムを再利用するか、Cargo を使って `wasm32-unknown-unknown` 向けにオフラインでビルドします。一致する `exact_web_motion.wasm` へ `EXACT_WEB_MOTION_WASM` を設定することもできます。[ジェスチャーの公開](/exact-docs-ja/docs/start-site/#publish-gestures)を参照してください。

iOS では、ジェスチャーを利用するにはスタンドアロンアプリのビルドが必要です。共有の Simulator ホストでは省略されます。Android はすべての節をシステムのタッチスロップ（touch slop）で実行します。macOS はジェスチャーを受け付けますが、まだ配信しません。

Linux はコンテナー上で次の 5 つのリテラル形式のみを受け付け、それ以外は "Linux needs a supported literal gesture on each target" エラーで拒否します：`photo-transform(...); tap(taps=2); simultaneous(0, 1)`、`long-press(...); pan; sequence(0, 1)`、単一の `swipe(...)`、ブロックスクロール付きの `height-drag(...)`、および `detents(translate, ..., scroll=handoff)`。

## ドラッグハンドル

### シートのサイズを変更する

ハンドルとは、先祖要素（ターゲット）をドラッグする要素であり、ターゲットにはハンドルが参照するリテラルの `id` が付いています。シートの場合、ターゲットには状態（state）にバインドされた数値の `height` と `box-sizing="border-box"` を設定します。ハンドルには `heightDragFor` と `heightrelease` を設定し、そのアクションが高さとその速度を受け取ります。

```contract
component Sheet:
  state sheetPx = 200
  action release(height: number, velocity: number):
    sheetPx = height
  view:
    column padding=16:
      column id="sheet" height=sheetPx box-sizing="border-box" background-color="AccentColor":
        transition="height 250ms ease-out"
        column heightDragFor="sheet" heightrelease=release touch-action="none" aria-label="Resize the sheet":
          text "Drag to resize"
```

- **Web:** 主に垂直方向へ 4 px を超えて移動するとドラッグが開始され、キャンセルされたドラッグはリリースイベントを送信しません。高さは、ターゲット自身の時間指定またはスプリングの `transition` に従って収束します。
- **iOS:** リスト内から開始した下向きのドラッグは、リストが最上部に達するとシートのサイズを変更します。`detents(..., scroll=handoff)` は 1 つのタッチをリストとシートの間で引き継ぎます。
- **Android** はドラッグ中のスクロールをブロックします。**macOS** は `height` トランジションを拒否し（`value.style.transition`）、ドラッグもまだ配信しません。**Linux** では、ハンドルに `touch-action="none"` が必要であり、シートにはリテラルの `height` トランジションを最大 1 つまで指定でき、リリース時に再生されます。

### 写真を移動・拡大縮小する

移動する要素をクリッピング用のボックス内に配置し、`transformDragFor` を持つハンドルをその移動する要素内に配置します。クリッピング側の親要素と移動対象のターゲット要素は、どちらもパディングとボーダーが 0 のプレーンなビュー（`column` または `box`）である必要があります。クリッピング側の親には `overflow="hidden"` を設定し、ターゲットには `width="100%"`、`height="100%"`、および `box-sizing="border-box"` を設定してください（これらが 1 つでも欠けていると `lower-transform-drag-ineligible` 警告が出ます）。ハンドルには 2 つのアクションが必要です。`transformgeometry` はマウント時とリサイズ時にクリップ領域と写真の幅および高さを受け取り、`transformrelease` は x、y、scale とそれぞれの速度（計 3 つ）を受け取ります。両方が揃っていない場合、`lower-transform-drag-handlers` で拒否されます。

```contract
component PhotoZoom:
  state x = 0
  state y = 0
  state zoom = 1
  state clipW = 0
  action measure(cw: number, ch: number, pw: number, ph: number):
    clipW = cw
  action place(nx: number, ny: number, scale: number, vx: number, vy: number, vscale: number):
    x = nx
    y = ny
    zoom = scale
  view:
    column width="100%" height=240 overflow="hidden" padding=0 border-width=0:
      column id="photo" width="100%" height="100%" box-sizing="border-box" padding=0 border-width=0:
        translate=`${x}px ${y}px`
        scale=zoom
        column transformDragFor="photo" transformgeometry=measure transformrelease=place touch-action="none" aria-label="Drag photo":
          box width="100%" height="100%" background-color="AccentColor"
```

リリース時の挙動のみを利用する場合は、[ジェスチャー](/exact-docs-ja/docs/learn/motion/#gestures)にあるように移動する要素へ `gesture="photo-transform(...)"` を設定します。Web、iOS、および Android はこのドラッグを配信しますが、macOS はまだ配信せず、Linux は拒否します。

`touch-action` の扱いはホストによって異なります。Web はすべての CSS 値を出力し、ジェスチャー要素やドラッグハンドルに対して独自の値を設定します。iOS は、外側のスクロールビューが受け取れるパン操作を選択するための `auto`、`none`、`pan-x`、`pan-y` を受け付け、`manipulation` と `pinch-zoom` は `host.ios.node.N.style.touch_action` で拒否します。Android では、`none`、`pan-x`、`pan-y` が外側のスクロールビューの受け付ける軸を絞り込みます。macOS は `pan=` のマウスドラッグの軸を選ぶためにこれを使用します。Linux は `none` のみを受け付け、かつ `heightDragFor` または `reorderFor` ハンドルでのみ使用できます。

## iOS での触覚パターン

iOS では、`app.json` の `apple.haptics` によってキュー（cue）を `haptics/` 配下の AHAP ファイルである Core Haptics パターンにバインドします。このパターンは、`haptic` アクション、押下時の触覚フィードバック、ジェスチャー、ゲームなど、そのキューが再生されるあらゆる場所で再生されます。他のホストは `apple.haptics` を無視します。

```json
{
  "name": "snap",
  "app": { "id": "org.example.snap", "name": "snap" },
  "apple": { "haptics": { "impact-rigid": "haptics/snap.ahap" } }
}
```

iOS ではジェスチャーに応じてキューが再生されます。スワイプがしきい値（knee）を超えると `impact-rigid`、ドラッグが各デテント（detent）に達すると `selection`、長押しが始まると `impact-medium` が再生されます。そのため、このバインディングでは `swipe(...)` ジェスチャーがしきい値を超えるたびに `snap.ahap` が再生されます。Android ではこれらのタイミングで独自のシステム触覚フィードバックが再生され、Web では再生されません。

キューのキーは `selection`、`impact`、`impact-light`、`impact-medium`、`impact-heavy`、`impact-soft`、`impact-rigid`、`success`、`warning`、`error` です。`impact` は `impact-medium` を意味するため、どちらか一方のみをバインドしてください。`exact check ios` は、`apple.haptics` 配下で次の問題を報告します。キューではないキー、`haptics/` 配下の相対 `.ahap` パスではないパスまたはシンボリックリンク、キューを再生するための触覚アクション・プレス触覚・ジェスチャー・ゲームを持たないアプリ、および不正な形式のパターンです。

パターンは `Version` 1.0 で、少なくとも 1 つのイベントを含みます。イベントタイプは `HapticTransient`、`HapticContinuous`、`AudioContinuous`、`AudioCustom` です。`HapticContinuous` イベントの継続時間は 0 秒より大きく 30 秒以下であり、`ParameterCurve` のポイントは時系列順に並びます。末尾のカンマも許可されます。Simulator 上、触覚非対応のハードウェア上、再生に失敗した場合、およびすでに 32 個のキューが待機している場合、iOS はパターンの代わりに UIKit のフィードバックを再生します。シーンが非アクティブになるとパターンは停止します。

## 拒否

| Id | ホスト | 条件 |
| --- | --- | --- |
| `lower-attr-value` | すべて | `transition` がレイアウトプロパティを指定している、8 個を超えるエントリを持つ、スプリングに duration を指定している、または `animation` がスプリングを使用している。 |
| `lower-gesture-spec` | すべて | `gesture` 文字列をパースできない。 |
| `lower-gesture-handler` | すべて | `swipe(left)` に対する `swiperight` のように一致する句がジェスチャーハンドラーにない、または `pan=` と `detents(...)` が並んでいる。 |
| `web.static-required` | Web | 終了アニメーション、レイアウトトランジション、`:active` スケール、`translate` トランジション、またはバインドされたスタイルが `opacity`、`background-color`、`color` のみのノード。 |
| `value.style.transition` | iOS, macOS | ホストがアニメーションしないトランジションプロパティまたはイージング。 |
| `value.style.layout_transition` | Android | 子要素を持つ要素上のレイアウトトランジション。 |
| `value.style.press_haptic` | macOS, Android, Linux | `-exact-press-haptic`。 |
| `style-binding.computed` | iOS, Android, Linux | iOS 上の計算された `animation` 値、または Android および Linux 上のバインドされた `transition`。 |
| `resources.transient` | iOS, macOS, Android, Linux | `style` ブロック内の `when env.reducedMotion:`。 |
| `table.looks` | iOS, macOS, Android, Linux | `:hover` または `:focus-visible` スタイル。 |
| `host.macos.keyframe-animations` | macOS | 開始または終了アニメーションで、`scale` や `background-color` などの未サポートのトラックを使用している。 |

ID は検出結果のメッセージまたは `actual` フィールドに表示されます。Linux では、"unsupported Linux style Transition" のように、一部の拒否がプレーンなメッセージとして報告されます。
