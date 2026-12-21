---
title: "Studio ボード"
description: "Studio ボードの拒否（不明または重複したシナリオ、ホスト用ランチャーの不在、ライブ上限、再現しない選択、拒否されたトークン編集）を解説します。"
---
## `studio.unknown`

ボードの不明（unknown）による拒否です。種別は finding、レベルは error、出力元は studio です。

```text
The Studio interface refuses this operation by name and states its fix. Read the board and repair the named scenario, carrier, bound or token before retrying.

Failing input:
  --- code
  unknown
  $ exact studio select absent

Its record:
  error[studio.unknown] finding: Board unknown refusal
    no scenario `absent`
    lost      Nothing ran.
    fix       Declare it, or read the board for the names it holds: exact help 'studio select' [a step to complete]
    doc       diag/REFERENCE.md#studio.unknown

It has no machine-applicable fix: its fixes are steps to complete.
```

## `studio.declared`

ボードの宣言（declared）による拒否です。種別は finding、レベルは error、出力元は studio です。

```text
The Studio interface refuses this operation by name and states its fix. Read the board and repair the named scenario, carrier, bound or token before retrying.

Failing input:
  --- code
  declared
  $ exact studio declare board.json

Its record:
  error[studio.declared] finding: Board declared refusal
    `list` is declared twice
    lost      Nothing ran.
    fix       Give each a unique name: exact help 'studio declare' [a step to complete]
    doc       diag/REFERENCE.md#studio.declared

It has no machine-applicable fix: its fixes are steps to complete.
```

## `studio.no-host`

ボードのホスト不在（no-host）による拒否です。種別は finding、レベルは error、出力元は studio です。

```text
The Studio interface refuses this operation by name and states its fix. Read the board and repair the named scenario, carrier, bound or token before retrying.

Failing input:
  --- code
  no-host
  $ exact studio declare unavailable.json

Its record:
  error[studio.no-host] finding: Board no-host refusal
    `unavailable` runs on `absent`, which no launcher carries
    lost      Nothing ran.
    fix       Name a host the board's launcher carries: exact help 'studio declare' [a step to complete]
    doc       diag/REFERENCE.md#studio.no-host

It has no machine-applicable fix: its fixes are steps to complete.
```

## `studio.live-bound`

ボードのライブバインド（live-bound）による拒否です。種別は finding、レベルは error、出力元は studio です。

```text
The Studio interface refuses this operation by name and states its fix. Read the board and repair the named scenario, carrier, bound or token before retrying.

Failing input:
  --- code
  live-bound
  $ exact studio select third

Its record:
  error[studio.live-bound] finding: Board live-bound refusal
    2 copies are live, the bound
    lost      Nothing ran.
    fix       Deselect one of `list`, `detail`, then select `third`: exact help 'studio select' [a step to complete]
    doc       diag/REFERENCE.md#studio.live-bound

It has no machine-applicable fix: its fixes are steps to complete.
```

## `studio.not-reproduced`

ボードの再現不能（not-reproduced）による拒否です。種別は finding、レベルは error、出力元は studio です。

```text
The Studio interface refuses this operation by name and states its fix. Read the board and repair the named scenario, carrier, bound or token before retrying.

Failing input:
  --- code
  not-reproduced
  $ exact studio select broken

Its record:
  error[studio.not-reproduced] finding: Board not-reproduced refusal
    `broken` did not reproduce: Press("absent"): no node has test id `absent`
    lost      Nothing ran.
    fix       Open its URL and replay its prefix by hand to see where it differs: exact help 'studio select' [a step to complete]
    doc       diag/REFERENCE.md#studio.not-reproduced

It has no machine-applicable fix: its fixes are steps to complete.
```

## `studio.edit`

ボードの編集（edit）による拒否です。種別は finding、レベルは error、出力元は studio です。

```text
The Studio interface refuses this operation by name and states its fix. Read the board and repair the named scenario, carrier, bound or token before retrying.

Failing input:
  --- code
  edit
  $ exact studio edit absent '#B91C1C'

Its record:
  error[studio.edit] finding: Board edit refusal
    Design([Diagnostic { id: "forma-edit", message: "no token or dial `absent`; use its declared name", line: 1, col: 1 }])
    lost      Nothing ran.
    fix       Name a token the design declares, with a value of its kind: exact help 'studio edit' [a step to complete]
    doc       diag/REFERENCE.md#studio.edit

It has no machine-applicable fix: its fixes are steps to complete.
```
