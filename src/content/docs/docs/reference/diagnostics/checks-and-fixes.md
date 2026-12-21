---
title: "チェックと修正"
description: "check・fmt・fix・verify が報告する内容（コンパイラエラーと警告、未フォーマットのファイル、適用できない修正、アプリが満たさない事実関係）を解説します。"
---
## `check.finding`

Contract コンパイラのチェックがエラーを報告しました。種別は finding、レベルは error、出力元は cli です。

```text
`exact check` runs the full multi-file Contract compiler (`parse`, `types`,
`analyze`, `assert`, `lower`) and reports every error with its authored range
and structured fixes (LLP 1223.003 D2). Look up the compiler id in brackets,
such as `[type-unknown-name]`, in contract/reference/DIAGNOSTICS.md for
examples. Machine-applicable edits apply directly with
`exact check app.contract --json | exact fix -`.

Failing input:
  --- app.contract
  component App:
    state n = 0
    action tap:
      n = 1
    view:
      button("Go", onClick=tap)
  $ exact check app.contract
exact build ios --release --plan
exact release ios

Its record:
  error[check.finding] finding: Contract compiler check reported an error
    [lower-unknown-attr] `button` has no attribute `onClick`; `onClick` is `press` here: a handler is named for its event (LLP 1005 §3)
    at        app.contract:6:18 (bytes 78..85)
    actual    [lower-unknown-attr]
    fix       Rename `onClick` to `press` [machine-applicable]
                edit app.contract at sha256:6bc2b327d25e9aeed465fd4313255ba0518c1435690bef994cb963d19d4446aa
                  78..85 -> "press"
    doc       diag/REFERENCE.md#check.finding

Repaired, by its machine-applicable fix:
  --- app.contract
  component App:
    state n = 0
    action tap:
      n = 1
    view:
      button("Go", press=tap)
  $ exact check app.contract
exact build ios --release --plan
exact release ios
```

## `check.warning`

Contract コンパイラのチェックが警告を報告しました。種別は finding、レベルは warning、出力元は cli です。

```text
`exact check` reported a non-fatal compiler warning that does not block a Plan
unless `--strict` is set (LLP 1223.003 D2). The message preserves the compiler's
warning id and authored range.

Failing input:
  --- app.contract
  component App:
    view:
      text("Title", aria-level=2)
  $ exact check --strict app.contract
exact build ios --release --plan --strict

Its record:
  warning[check.warning] finding: Contract compiler check reported a warning
    [lower-level-without-heading] `aria-level` on a `text` with no `role="heading"` does not make a heading: a screen reader is not told it is one on any platform, it gets no heading style, and the iOS navigation bar does not take it for the screen's title. Write the role beside it: `text "Results" role="heading" aria-level=2`
    at        app.contract:3:19 (bytes 41..51)
    actual    [lower-level-without-heading]
    fix       Mark this element as a heading [possibly wrong: read it first]
                edit app.contract at sha256:d6bcf1df962b37bdea2f060a2837dc943077b1f6a7dcc512d71c29ae3eff318b
                  41..41 -> "role=\"heading\", "
    doc       diag/REFERENCE.md#check.warning

It has no machine-applicable fix: its fixes are steps to complete.
```

## `fmt.unformatted`

Contract ソースファイルがフォーマットされていません。種別は finding、レベルは error、出力元は cli です。

```text
`exact fmt --check` found that the source differs from the formatter's output
(LLP 1223.003 D2). Run `exact fmt` or apply the machine-applicable edit fix with
`exact fix -`.

Failing input:
  --- app.contract
  component App:
      view:
          text("hi")
  $ exact fmt --check app.contract

Its record:
  error[fmt.unformatted] finding: Contract source file is not formatted
    `app.contract` is not formatted; run `exact fmt app.contract`
    at        app.contract:1:1 (bytes 0..44)
    fix       Format `app.contract` [machine-applicable]
                edit app.contract at sha256:338fa59a5ca76a7c670a6661951ee8fbfd0f037905050bcef72c8405bbdbb3ef
                  0..44 -> "component App:\n  view:\n    text(\"hi\")\n"
    doc       diag/REFERENCE.md#fmt.unformatted

Repaired, by its machine-applicable fix:
  --- app.contract
  component App:
    view:
      text("hi")
  $ exact fmt --check app.contract
```

## `fix.io-failed`

ファイルを丸ごと置換できないか、置換に失敗しました。種別は finding、レベルは error、出力元は cli です。

```text
`exact fix` lists every edit of every record, consequences included, as one
item with one outcome: applied, would-apply, skipped or failed, with a reason
that names a diagnostic id. An edit that is not machine-applicable is skipped.
Each file is decided on its own, all its edits or none: one that is not a
regular file (a directory, FIFO, socket, device, or nothing) is skipped
without being opened, as is one with a second hard link (Unix only: on
Windows the standard library does not give the count, and there is no
check); one whose content is not the revision its edits name is skipped as
stale; one whose edits do not fit or overlap is skipped. Otherwise the new
content is written into a copy of the file, which keeps its mode (and on
macOS its ACLs and extended attributes; the owner only when the process may
set it), checked, and renamed over it: interrupted, the file is wholly old or
wholly new. An I/O error fails the file and leaves it as it was. A dry run
rehearses every step but the rename. The verdict is findings when any item is
skipped or failed, or when an error record is left that no applied edit
repairs.

Failing input:
  $ exact fix records.json
  --- records.json
  [
    {
      "id": "example.rename",
      "class": "finding",
      "severity": "error",
      "message": "`colour` should be green",
      "range": { "file": "notes.txt", "start": 9, "end": 13, "line": 1, "column": 10 },
      "lost": null,
      "expected": "green",
      "actual": "blue",
      "related": [],
      "host_fact": null,
      "fixes": [
        {
          "title": "Make it green",
          "applicability": "machine-applicable",
          "action": {
            "kind": "edit",
            "files": [
              {
                "file": "notes.txt",
                "revision": "sha256:68ecc8d2e9e01116d614b906ab97e88ef3c817e6ca4c936a1b233a1b95994251",
                "replacements": [{ "start": 9, "end": 13, "text": "green" }]
              }
            ]
          }
        }
      ],
      "doc": "diag/REFERENCE.md#example.rename",
      "consequences": []
    }
  ]

Its record:
  error[fix.io-failed] finding: A file is not replaceable whole, or replacing it failed
    cannot replace `notes.txt`
    expected  a regular file with one link, in a directory the process may write
    actual    there is no file at this path
    lost      `notes.txt` was not changed.
    fix       Make the file replaceable, or apply the edit by hand: exact help fix [a step to complete]
    doc       diag/REFERENCE.md#fix.io-failed

It has no machine-applicable fix: its fixes are steps to complete.
```

## `fix.records-malformed`

レコードファイルをレコードとして読み取れません。種別は usage、レベルは error、出力元は cli です。

```text
`exact fix` reads a result envelope (the output of any `exact <verb> --json`)
or a JSON array of diagnostic records. A file it cannot read, or that is not
records, refuses the run, and nothing is written; the record points at where
the file stops being records.

Failing input:
  $ exact fix records.json
  --- records.json
  [
    {"id": "example.rename", "class": "finding"

Its record:
  error[fix.records-malformed] usage: The records file cannot be read as records
    `records.json` is not JSON: EOF while parsing an object
    at        records.json:3:1 (bytes 48..48)
    expected  a result envelope from `exact <verb> --json`, or a JSON array of diagnostic records
    lost      No file was changed.
    fix       See what `fix` reads: exact help fix [a step to complete]
    doc       diag/REFERENCE.md#fix.records-malformed

It has no machine-applicable fix: its fixes are steps to complete.
```

## `fix.stale-revision`

修正内容の計算後にファイルが変更されました。種別は finding、レベルは error、出力元は cli です。

```text
Every edit names the revision (the SHA-256) of the file it was computed
against, and applies only to that content. A file whose content is another
revision, when `exact fix` reads it or just before it replaces it, is left as
it is and skipped, with all its edits; other files are decided on their own.
Run again the command that produced the records; when they came in an
envelope, the record suggests it.

Failing input:
  $ exact fix records.json
  --- notes.txt
  colour = blue
  --- records.json
  [
    {
      "id": "example.rename",
      "class": "finding",
      "severity": "error",
      "message": "`colour` should be green",
      "range": { "file": "notes.txt", "start": 9, "end": 12, "line": 1, "column": 10 },
      "lost": null,
      "expected": "green",
      "actual": "red",
      "related": [],
      "host_fact": null,
      "fixes": [
        {
          "title": "Make it green",
          "applicability": "machine-applicable",
          "action": {
            "kind": "edit",
            "files": [
              {
                "file": "notes.txt",
                "revision": "sha256:a1ae346f2f93cb0ef7e2634d7b6e15c7733b8d5afd7c82223159e18be8b709bf",
                "replacements": [{ "start": 9, "end": 12, "text": "green" }]
              }
            ]
          }
        }
      ],
      "doc": "diag/REFERENCE.md#example.rename",
      "consequences": []
    }
  ]

Its record:
  error[fix.stale-revision] finding: A file changed after its fix was computed
    `notes.txt` changed after its fix was computed
    expected  sha256:a1ae346f2f93cb0ef7e2634d7b6e15c7733b8d5afd7c82223159e18be8b709bf
    actual    sha256:68ecc8d2e9e01116d614b906ab97e88ef3c817e6ca4c936a1b233a1b95994251
    lost      `notes.txt` was not changed.
    fix       Produce the records again, with the command that made them: exact help fix [a step to complete]
    doc       diag/REFERENCE.md#fix.stale-revision

It has no machine-applicable fix: its fixes are steps to complete.
```

## `fix.edit-invalid`

編集内容が対象ファイルに適合しません。種別は finding、レベルは error、出力元は cli です。

```text
A replacement must lie inside its file, on character boundaries, and must not
overlap another replacement to the same file. A file with an edit that does
not fit is left as it is and skipped, with all its edits; other files are
decided on their own.

Failing input:
  $ exact fix records.json
  --- notes.txt
  colour = blue
  --- records.json
  [
    {
      "id": "example.rename",
      "class": "finding",
      "severity": "error",
      "message": "`colour` should be green",
      "range": { "file": "notes.txt", "start": 9, "end": 13, "line": 1, "column": 10 },
      "lost": null,
      "expected": "green",
      "actual": "blue",
      "related": [],
      "host_fact": null,
      "fixes": [
        {
          "title": "Make it green",
          "applicability": "machine-applicable",
          "action": {
            "kind": "edit",
            "files": [
              {
                "file": "notes.txt",
                "revision": "sha256:68ecc8d2e9e01116d614b906ab97e88ef3c817e6ca4c936a1b233a1b95994251",
                "replacements": [{ "start": 9, "end": 40, "text": "green" }]
              }
            ]
          }
        }
      ],
      "doc": "diag/REFERENCE.md#example.rename",
      "consequences": []
    }
  ]

Its record:
  error[fix.edit-invalid] finding: An edit does not fit its file
    the edits to `notes.txt` do not fit it
    expected  replacements inside the file, on character boundaries, that do not overlap
    actual    9..40 is outside 0..14 or splits a character
    lost      `notes.txt` was not changed.
    fix       Correct the records, or produce them again: exact help fix [a step to complete]
    doc       diag/REFERENCE.md#fix.edit-invalid

It has no machine-applicable fix: its fixes are steps to complete.
```

## `fix.not-machine-applicable`

編集には読み手による確認が必要です。種別は finding、レベルは error、出力元は cli です。

```text
`exact fix` applies only machine-applicable edits. An edit that is possibly
wrong, or a step to complete, is skipped, and comes back as this record's fix
to read and apply by hand.

Failing input:
  $ exact fix records.json
  --- notes.txt
  colour = blue
  --- records.json
  [
    {
      "id": "example.rename",
      "class": "finding",
      "severity": "error",
      "message": "`colour` should be green",
      "range": { "file": "notes.txt", "start": 9, "end": 13, "line": 1, "column": 10 },
      "lost": null,
      "expected": "green",
      "actual": "blue",
      "related": [],
      "host_fact": null,
      "fixes": [
        {
          "title": "Perhaps make it green",
          "applicability": "possibly-wrong",
          "action": {
            "kind": "edit",
            "files": [
              {
                "file": "notes.txt",
                "revision": "sha256:68ecc8d2e9e01116d614b906ab97e88ef3c817e6ca4c936a1b233a1b95994251",
                "replacements": [{ "start": 9, "end": 13, "text": "green" }]
              }
            ]
          }
        }
      ],
      "doc": "diag/REFERENCE.md#example.rename",
      "consequences": []
    }
  ]

Its record:
  error[fix.not-machine-applicable] finding: An edit needs a reader
    1 edit to `notes.txt` needs a reader
    expected  a machine-applicable edit
    actual    possibly wrong: read it first
    lost      It was not applied.
    fix       Perhaps make it green [possibly wrong: read it first]
                edit notes.txt at sha256:68ecc8d2e9e01116d614b906ab97e88ef3c817e6ca4c936a1b233a1b95994251
                  9..13 -> "green"
    doc       diag/REFERENCE.md#fix.not-machine-applicable

It has no machine-applicable fix: its fixes are steps to complete.
```

## `fix.unrepaired`

エラーレコードに適用可能な編集がありません。種別は finding、レベルは error、出力元は cli です。

```text
`exact fix` repairs a record only by applying its edits. An error record with
none remains, and is reported with the record's own fixes; its commands are
next commands, which `fix` does not run.

Failing input:
  $ exact fix records.json
  --- records.json
  [
    {
      "id": "example.no-help",
      "class": "finding",
      "severity": "error",
      "message": "the help was not read",
      "range": null,
      "lost": null,
      "expected": null,
      "actual": null,
      "related": [],
      "host_fact": null,
      "fixes": [
        {
          "title": "Read the help",
          "applicability": "machine-applicable",
          "action": { "kind": "command", "argv": ["exact", "help"] }
        },
        {
          "title": "Check the version",
          "applicability": "machine-applicable",
          "action": { "kind": "command", "argv": ["exact", "version"] }
        }
      ],
      "doc": "diag/REFERENCE.md#example.no-help",
      "consequences": []
    }
  ]

Its record:
  error[fix.unrepaired] finding: An error record has no edit to apply
    `example.no-help` has no edit to apply, and remains
    expected  a machine-applicable edit
    actual    the help was not read
    lost      The problem it reports remains.
    fix       Read the help: exact help [machine-applicable]
    fix       Check the version: exact version [machine-applicable]
    doc       diag/REFERENCE.md#fix.unrepaired

Repaired, by its machine-applicable fix:
  $ exact help
exact version
  --- records.json
  [
    {
      "id": "example.no-help",
      "class": "finding",
      "severity": "error",
      "message": "the help was not read",
      "range": null,
      "lost": null,
      "expected": null,
      "actual": null,
      "related": [],
      "host_fact": null,
      "fixes": [
        {
          "title": "Read the help",
          "applicability": "machine-applicable",
          "action": { "kind": "command", "argv": ["exact", "help"] }
        },
        {
          "title": "Check the version",
          "applicability": "machine-applicable",
          "action": { "kind": "command", "argv": ["exact", "version"] }
        }
      ],
      "doc": "diag/REFERENCE.md#example.no-help",
      "consequences": []
    }
  ]
```

## `verify.false`

アプリが満たしていない事実（fact）です。種別は finding、レベルは error、出力元は verify です。

```text
`exact verify` walks the app hostless and checks the facts every app gets
without writing them (LLP 1172.024 V4). A fact is false only with a
counterexample a fresh session replayed to the state the walk reached: its
inputs from launch, and the checkpoint they reach. Replay them in a session
that has no other journal, and change the app so the fact holds there.

For `exact test`, each finding names the test and the failed check. The
first finding shows the test's recorded inputs and final checkpoint if
any input ran. The test can continue after a failed check. Rerun it with
the same fixtures and compare the app's state at that step.

Failing input:
  --- app.contract
  // A control whose name empties at run time: pressing it clears its own label.
  routes nav:
    home "/"
  
  component Unnamed:
    state label = "Clear"
    action clear:
      label = ""
    view:
      column:
        button press=clear testId="clear":
          text label
  $ exact verify

Its record:
  error[verify.false] finding: A fact the app does not hold
    controls does not hold: node 2 (button) at / has the name ""
    actual    open /; press clear -> checkpoint 2.4af5ed32ee4634b9
    lost      The app is not verified, hostless.
    fix       Read the rule for verify.false: exact explain verify.false [a step to complete]
    doc       diag/REFERENCE.md#verify.false

It has no machine-applicable fix: its fixes are steps to complete.
```

## `verify.incomplete`

検証カバレッジが不完全です。種別は finding、レベルは error、出力元は verify です。

```text
`exact verify` reports `incomplete` and exits non-zero whenever one or more
in-scope facts or authored properties remain `unknown` (LLP 1194 D2.1).
Each open claim names the obligation that would decide it — such as raising
walk depth/state bounds or narrowing unbounded state iterations. Satisfy the
named obligations and rerun `exact verify`.

Failing input:
  --- app.contract
  // Unbounded list iteration keeps the termination claim open (`unknown`).
  routes nav:
    home "/"
  
  component OpenObligation:
    state items = [1, 2]
    state ticks = 0
    action tick:
      ticks = ticks + 1
    task poll when items.map(n => n).length > 0:
      every(1000, tick)
    view:
      text ticks.toString()
  $ exact verify --depth 0

Its record:
  error[verify.incomplete] finding: Verification coverage is incomplete
    verification coverage is incomplete (1 unknown)
    actual    termination: app.contract:10:3: main entry `app`: Carried state `items` can change the list-step work in timer `poll`. The compiler cannot establish that it stays within 65,536 steps. Cap each list before iterating, for example `items.slice(0, 1)`. Or declare a bounded list type on the state slot, for example `state items: Item[256] = ...`.
    lost      The app is not verified until all open obligations are decided.
    fix       Read the rule for verify.incomplete: exact explain verify.incomplete [a step to complete]
    doc       diag/REFERENCE.md#verify.incomplete

It has no machine-applicable fix: its fixes are steps to complete.
```
