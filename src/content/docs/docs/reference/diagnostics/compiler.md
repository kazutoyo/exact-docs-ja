---
title: "コンパイラ"
description: "Contract コンパイラの検出項目（代入後の読み取り、アクセシブルネームのないコントロール、非コントロールへの press、リストステップ制限、継承された Forma ダイヤル）を解説します。"
---
## `analyze-read-after-assign`

スナップショット依存先への代入の後に読み取りが続いています。種別は finding、レベルは error、出力元は analyze です。

```text
An action reads the state before it. A read after an effective assignment to
that name is refused, directly or through transitive derives and called
actions in statement order. A conditional write counts on every path it can
reach. An unchanged copied field, an identity assignment and arms proved
exclusive by an unchanged discriminator are exempt (LLP 1172.013 Q9).
Bind the intended value before assigning and read the binding: for the new
value, ``let next = count + 1; count = next; label = `n=${next}` ``; for the old
value, ``let was = count; count = count + 1; label = `n=${was}` ``.
Intent is ambiguous, so no edit is machine-applicable. Related locations name
the write and each call; the message names the derive dependency path.
Snapshot execution, the Lean semantics and proofs retain their meaning.

Failing input:
  --- app.contract
  component App:
    state count = 0
    state label = ""
    action go:
      count = count + 1
      label = `n=${count}`
    view:
      text label

Its record:
  error[analyze-read-after-assign] finding: A read follows an assignment to its snapshot dependency
    `count` is read after its assignment at line 5. Reads see the state before the action; writes publish together. Bind the intended value before assigning and read the binding: for the new value, ``let next = count + 1; count = next; label = `n=${next}` ``; for the old value, ``let was = count; count = count + 1; label = `n=${was}` ``.
    at        app.contract:6:18 (bytes 102..107)
    expected  An explicit binding for the intended old or new value.
    actual    The action reads count after assigning it.
    lost      No plan is emitted.
    related   app.contract:5:5: `count` is assigned here
    fix       For the new value, bind let next = count + 1 before assigning and read next.: exact explain analyze-read-after-assign [a step to complete]
    fix       For the old value, bind let was = count before assigning and read was.: exact explain analyze-read-after-assign [a step to complete]
    doc       diag/REFERENCE.md#analyze-read-after-assign

It has no machine-applicable fix: its fixes are steps to complete.
```

## `lower-control-unnamed`

コントロールにアクセシブルな名前がありません。種別は finding、レベルは error、出力元は lower です。

```text
A control (a button, link, text field, checkbox or switch, radio button,
slider, date or time picker, file picker, picker and its rows, or any element
with a written widget role) has a name, or the program does not compile
(LLP 1172.024 V11). Its name is a non-empty `aria-labelledby` or `aria-label`,
or, for a button, a link, an option and a role named from its content, a text
inside it that is not the empty string or an image inside it with `alt`. A
`placeholder` is no name. A name bound to state is accepted; whether it is
empty at run time is `exact verify`'s to read. A control hidden by
`aria-hidden` needs none. The name says what the control does or sets, so
no edit is machine-applicable.

Failing input:
  --- app.contract
  component App:
    state email = ""
    view:
      column:
        text "Email"
        input value=email

Its record:
  error[lower-control-unnamed] finding: A control has no accessible name
    this text field has no name: nothing labels it, so VoiceOver reads just "text field" and a person on a screen reader cannot tell what it sets. Give it `aria-label="…"` saying what it sets (`aria-label="Email"`), or `aria-labelledby` with the `id` of the `text` that labels it
    at        app.contract:6:7 (bytes 76..81)
    expected  A non-empty name: text inside a button, link or option, or `aria-label` or `aria-labelledby` on any control.
    actual    The control has no text, `aria-label` or `aria-labelledby`.
    lost      No plan is emitted.
    fix       Name it by what it does: aria-label="…" on the control, or text inside a button.: exact explain lower-control-unnamed [a step to complete]
    doc       diag/REFERENCE.md#lower-control-unnamed

It has no machine-applicable fix: its fixes are steps to complete.
```

## `lower-control-image-unnamed`

コントロールが名前のない画像のみを表示しています。種別は finding、レベルは error、出力元は lower です。

```text
A control whose only content is an image with no `alt` (a symbol, an `svg`
with no text) is drawn and has no name: the web reads it by its role alone
and VoiceOver by the symbol's own name, not by what it does (LLP 1172.024
V11). Write `aria-label` on the control, beside its image, saying what it
does.

Failing input:
  --- app.contract
  component App:
    state count = 0
    action add:
      count = count + 1
    view:
      row:
        text `${count}`
        button press=add:
          image "symbol:add"

Its record:
  error[lower-control-image-unnamed] finding: A control shows only an image with no name
    this button shows only an image with no name: the web reads it as just "button", and VoiceOver by the symbol's own name, not what it does. Name it: `aria-label="Add"` on it, beside its `image`
    at        app.contract:8:7 (bytes 110..116)
    expected  A non-empty `aria-label` on the control, or `alt` on its image.
    actual    The control shows an image with no `alt` and has no other name.
    lost      No plan is emitted.
    fix       Name it by what it does: aria-label="…" on the control, beside its image.: exact explain lower-control-image-unnamed [a step to complete]
    doc       diag/REFERENCE.md#lower-control-image-unnamed

It has no machine-applicable fix: its fixes are steps to complete.
```

## `lower-press-not-control`

コントロールではない要素に対して `press` が指定されています。種別は finding、レベルは error、出力元は lower です。

```text
`press` belongs to a control: a `button`, a `link`, a form control, or an
element with a written widget role (`role="button"`, `"tab"`, `"menuitem"`,
…). On a box or a text it makes something a person can press that a screen
reader does not announce as pressable (LLP 1172.024 V11). Make it a `button`
holding the same content, or write `role="button"` on it; either is then a
control, and named as one.
SVG elements and hidden inputs cannot take that widget role: move their
`press` to a named `button` around the content.

Failing input:
  --- app.contract
  component App:
    state count = 0
    action add:
      count = count + 1
    view:
      column press=add:
        text "Add one"
        text `${count}`

Its record:
  error[lower-press-not-control] finding: `press` on an element that is no control
    `press` on a `column`, which is no control: a screen reader is not told it can be pressed. Make it a `button` holding this content, with text inside it or an `aria-label` for its name
    at        app.contract:6:5 (bytes 78..84)
    expected  `press` on a control: a `button`, or an element with a widget role such as `role="button"`.
    actual    The element writes `press` and is no control.
    lost      No plan is emitted.
    fix       Make it a button holding the same content.: exact explain lower-press-not-control [a step to complete]
    doc       diag/REFERENCE.md#lower-press-not-control

It has no machine-applicable fix: its fixes are steps to complete.
```

## `lower-termination-bound`

評価がリストステップ上限を超える可能性があります。種別は finding、レベルは warning、出力元は lower です。

```text
An action, derive or render evaluation with work that may exceed 65,536 list
steps gets a warning (LLP 1172.024 V4). The warning identifies the site and
the inputs whose sizes have no established bound, the upper bound computed
from the plan, or the analysis limit that prevented a bound. Apply the named
caps together when an evaluation combines several kinds of work. The plan is
still emitted.

Failing input:
  --- app.contract
  type Entry = {
    id: number,
  }
  
  source count() -> Entry[]:
    url "https://bounds.example/entries"
  
  component Bounds:
    resource size = count() as shape Entry[] else empty()
    state result = 0
    action compute:
      result = range(size.length).map(x => range(size.length).map(y => x + y).length).length
    view:
      column:
        text `${result}` testId="result"
        button press=compute testId="compute":
          text "Compute"

Its record:
  warning[lower-termination-bound] finding: An evaluation may exceed the list-step limit
    The reply to `size` can change the list-step work in action `compute`. The compiler cannot establish that it stays within 65,536 steps. Apply these caps together. Cap a range count with `range(min(count, 1))`. Cap each list before iterating, for example `items.slice(0, 1)`.
    at        app.contract:10:3 (bytes 192..198)
    expected  At most 65,536 list steps in one evaluation.
    actual    The number of steps depends on the length of the reply to size.
    lost      The compiler cannot establish a bound on this evaluation.
    fix       Apply the caps named for this evaluation: exact explain lower-termination-bound [a step to complete]
    doc       diag/REFERENCE.md#lower-termination-bound

It has no machine-applicable fix: its fixes are steps to complete.
```

## `forma.inherit-computed`

継承されたダイヤル（dial）から計算に使う値が供給されていません。種別は finding、レベルは error、出力元は forma です。

```text
An inherited dial leaves presentation unsaid. An expression cannot compute with a platform-owned value: author the dial, or use it directly (LLP 1172.020 E3).

Failing input:
  --- app.forma
  forma inherited
  
  dials
    accent: color = inherit
  
  theme
    paint = color-mix(in srgb, accent, white)

Its record:
  error[forma.inherit-computed] finding: An inherited dial supplies no value to compute with
    `accent` inherits the platform's value, which cannot be computed from: author the dial, or use it directly
    at        app.forma:7:11 (bytes 66..99)
    expected  An authored literal dial value or a direct token read.
    actual    An expression computes from an inherited dial.
    lost      No plan is emitted.
    fix       Author the dial, or use it directly: exact explain forma.inherit-computed [a step to complete]
    doc       diag/REFERENCE.md#forma.inherit-computed

It has no machine-applicable fix: its fixes are steps to complete.
```
