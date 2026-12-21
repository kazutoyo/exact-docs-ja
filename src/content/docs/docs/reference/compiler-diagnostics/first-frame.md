---
title: "ファーストフレーム"
description: "ファーストフレームのベイク時のエラー（exactViewport、exactPage、exactTransport、または MIDI ポートが応答しない宣言済みフィールド）を解説します。"
---
`exact check` はコンパイル中に不明なページフィールドを検出します。viewport、transport、MIDI の各例はそのチェックを通過し、`contract::bake` が最初のフレームを準備するときに失敗します。

## `bake-viewport-field`

```contract
type Viewport = {
  depth: number,
}
component A:
  resource viewport = exactViewport() as shape Viewport
  view:
    text `${viewport.depth}`
```

```text
[bake-viewport-field] `viewport` declares `depth`, which exactViewport does not answer; it answers width, height, devicePixelRatio, safeAreaTop, safeAreaRight, safeAreaBottom, safeAreaLeft, segments, keyboardHeight, screenReader, prefersReducedMotion, prefersReducedTransparency, prefersContrast, prefersColorScheme, colorGamut, dynamicRange, displayMode, arrangementAvailable, devicePosture, horizontalViewportSegments, verticalViewportSegments, pointer, hover, gpuTier, accessibilityTextSize, update
```

## `bake-page-field`

```contract
type Page = {
  focused: bool,
}
component A:
  resource page = exactPage() as shape Page
  view:
    text (page.focused ? "yes" : "no")
```

```text
5:3 [bake-page-field] exactPage() has no field `focused`. Choose from platform, visibilityState, frozen, onLine, canShare, canShareFiles, canSharePictures, canOpenFiles, hasFocus, navigationType, persisted, restores, iframePartition, name.
```

## `bake-transport-field`

```contract
type T = {
  state: string,
  beat: number,
}
component A:
  resource t = exactTransport() as shape T
  view:
    text t.state
```

```text
[bake-transport-field] `t` declares `beat`, which exactTransport does not answer; it answers state, reason, bpm, anchorAt, anchorBeat, clock
```

## `bake-midi-field`

```contract
type Port = {
  id: string,
  channel: number,
}
type M = {
  state: string,
  outputs: Port[],
}
component A:
  resource m = exactMIDI() as shape M
  view:
    text m.state
```

```text
[bake-midi-field] `Port` declares `channel`, which a MIDI port does not answer; it answers id, name, manufacturer, state
```
