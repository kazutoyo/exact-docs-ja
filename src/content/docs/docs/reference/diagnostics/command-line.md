---
title: "コマンドライン"
description: "コマンドパーサーによる拒否、出力および CLI 内部エラー、ならびに explain・governs・feedback が報告する各 ID を、失敗するコマンド例と修正方法とともに解説します。"
---
## `cli.missing-verb`

verb が指定されていません。カテゴリは usage、レベルは error、出力元は cli です。

```text
Every command is `exact <verb> [host] [target]`. `exact help` lists the verbs.

Failing input:
  $ exact

Its record:
  error[cli.missing-verb] usage: No verb was given
    no verb was given
    at        command:1:6 (bytes 5..5)
    expected  `exact <verb> [host] [target]`
    actual    `exact`
    lost      Nothing ran.
    fix       List the verbs: exact help [machine-applicable]
    doc       diag/REFERENCE.md#cli.missing-verb

Repaired, by its machine-applicable fix:
  $ exact help
```

## `cli.unknown-verb`

指定された verb は操作テーブルに存在しません。カテゴリは usage、レベルは error、出力元は cli です。

```text
A verb is a row of the operation table; there are no others. `exact help`
lists them. When the word is close to a verb, the record suggests it.

Failing input:
  $ exact verison

Its record:
  error[cli.unknown-verb] usage: The verb is not in the operation table
    `verison` is not a verb
    at        command:1:7 (bytes 6..13)
    expected  one of: help, version, ops, explain, fix, governs, open, press, type, back, show, select, deselect, requests, answer, wait, provenance, lookup, inspect, set-token, set-style, undo, reopen, style, close, record, why, scroll, clock, studio declare, studio select, studio deselect, studio input, studio edit, studio tick, studio show, checkpoint, leases, handles, test, verify, update, dev, fmt, check, setup, release, build, push, symbolicate, migrate, feedback, module
    actual    `verison`
    lost      Nothing ran.
    fix       Did you mean `version`?: exact version [possibly wrong: read it first]
    fix       List the verbs: exact help [machine-applicable]
    doc       diag/REFERENCE.md#cli.unknown-verb

Repaired, by its machine-applicable fix:
  $ exact help
```

## `cli.host-unsupported`

その verb は指定されたホスト上では実行できません。カテゴリは usage、レベルは error、出力元は cli です。

```text
Each row of the operation table names the hosts its verb runs on. A verb asked
for another host refuses by name, naming the host and the verb, rather than
doing nothing. A verb that names no hosts takes none: a host name in the
second place of its command is refused. `exact help <verb>` lists its hosts.

Failing input:
  $ exact version ios

Its record:
  error[cli.host-unsupported] usage: The verb does not run on that host
    `version` takes no host, and `ios` is one
    at        command:1:15 (bytes 14..17)
    expected  no host
    actual    `ios`
    lost      Nothing ran.
    host      ios: `version` takes no host
    fix       Run it without the host: exact version [machine-applicable]
    doc       diag/REFERENCE.md#cli.host-unsupported

Repaired, by its machine-applicable fix:
  $ exact version
```

## `cli.unexpected-argument`

コマンドに指定された引数が、その verb が受け取る引数の数を超えています。カテゴリは usage、レベルは error、出力元は cli です。

```text
A verb takes at most a host and a target, as its row declares. Extra words
are refused rather than ignored.

Failing input:
  $ exact version now

Its record:
  error[cli.unexpected-argument] usage: The command has more arguments than the verb takes
    `version` takes no target, but was given `now`
    at        command:1:15 (bytes 14..17)
    expected  exact version
    actual    `now`
    lost      Nothing ran.
    fix       Run it without the extra words: exact version [machine-applicable]
    doc       diag/REFERENCE.md#cli.unexpected-argument

Repaired, by its machine-applicable fix:
  $ exact version
```

## `cli.missing-argument`

その verb にはホストまたはターゲットが必要ですが、指定されていません。カテゴリは usage、レベルは error、出力元は cli です。

```text
A verb whose row requires a target, or names hosts, needs it on the command
line. `exact help <verb>` says what it takes.

Failing input:
  $ exact fix

Its record:
  error[cli.missing-argument] usage: The verb needs a host or target that was not given
    `fix` needs <records>
    at        command:1:10 (bytes 9..9)
    expected  exact fix <records> [--dry-run]
    actual    `exact fix`
    lost      Nothing ran.
    fix       See what `fix` takes: exact help fix [machine-applicable]
    doc       diag/REFERENCE.md#cli.missing-argument

Repaired, by its machine-applicable fix:
  $ exact help fix
```

## `cli.unknown-flag`

指定されたフラグは、その verb が受け付けるものではありません。カテゴリは usage、レベルは error、出力元は cli です。

```text
A verb takes the global flags (`--json`, `--strict`, `--help`) and the flags
its row declares. Any other flag is refused rather than ignored.

Failing input:
  $ exact ops --jsn

Its record:
  error[cli.unknown-flag] usage: The flag is not one the verb takes
    `--jsn` is not a flag of `ops`
    at        command:1:11 (bytes 10..15)
    expected  one of: --json, --strict, --help
    actual    `--jsn`
    lost      Nothing ran.
    fix       Did you mean `--json`?: exact ops --json [possibly wrong: read it first]
    fix       See what `ops` takes: exact help ops [machine-applicable]
    doc       diag/REFERENCE.md#cli.unknown-flag

Repaired, by its machine-applicable fix:
  $ exact help ops
```

## `cli.internal`

exact 自身の内部でエラーが発生しました。カテゴリは internal、レベルは error、出力元は cli です。

```text
A panic in exact is reported as this record with exit code 4, so that a crash
reads as a crash and never as a verdict on your input. It is a defect in
exact: report it with the command and the output of `exact version --json`.

Failing input:
  --- panic
  index out of bounds: the len is 0 but the index is 0
  cli/src/parse.rs:10:5

Its record:
  error[cli.internal] internal: exact failed inside itself
    exact panicked: index out of bounds: the len is 0 but the index is 0
    actual    a panic at cli/src/parse.rs:10:5
    lost      The command did not finish.
    fix       Report this defect with the command and this output: exact version --json [a step to complete]
    doc       diag/REFERENCE.md#cli.internal

It has no machine-applicable fix: its fixes are steps to complete.
```

## `cli.argument-encoding`

引数が UTF-8 ではありません。カテゴリは usage、レベルは error、出力元は cli です。

```text
Every word of a command is read as text. An argument that is not UTF-8, such
as a file name in another encoding, is refused by its position, with each byte
that is not UTF-8 shown as U+FFFD; nothing runs. On Windows, an argument with
an unpaired UTF-16 surrogate is refused the same way. Give it in UTF-8, for
instance through a symbolic link with a UTF-8 name.

Failing input:
  --- argv
  explain
  cli.�id

Its record:
  error[cli.argument-encoding] usage: An argument is not UTF-8
    argument 2 is not UTF-8
    at        command:1:15 (bytes 14..23)
    expected  UTF-8 text
    actual    `cli.�id`, each byte that is not UTF-8 shown as U+FFFD
    lost      Nothing ran.
    fix       Give it in UTF-8, such as through a symbolic link with a UTF-8 name: exact help [a step to complete]
    doc       diag/REFERENCE.md#cli.argument-encoding

It has no machine-applicable fix: its fixes are steps to complete.
```

## `cli.output-failed`

結果を出力できませんでした。カテゴリは environment、レベルは error、出力元は cli です。

```text
A command's result is its envelope; one that cannot be printed whole is not a
pass. When writing to stdout or stderr fails for any reason but a reader that
has gone away (`exact help | head`), the record goes to stderr and the exit
code is the environment's. The command itself ran: what it changed, it changed.

Failing input:
  --- output-error
  stdout
  No space left on device (os error 28)

Its record:
  error[cli.output-failed] environment: The result could not be printed
    exact could not print its result on stdout
    expected  stdout to accept the result
    actual    No space left on device (os error 28)
    lost      The result was not printed whole; the command itself ran.
    fix       Free the space, or send the output elsewhere, then run the command again: exact help [a step to complete]
    doc       diag/REFERENCE.md#cli.output-failed

It has no machine-applicable fix: its fixes are steps to complete.
```

## `cli.argument-malformed`

名前付き引数の値が、期待される型と一致しません。カテゴリは usage、レベルは error、出力元は cli です。

```text
A row declares each named argument's type: a string, a path (a file that
exists, read from the current directory) or an integer. A value of another
type is refused before anything runs. `exact help <verb>` lists the types.

Failing input:
  $ exact wait list --shows Ideas --within soon

Its record:
  error[cli.argument-malformed] usage: A named argument's value is not of its type
    `--within` takes an integer from 0 to 86400000, not `soon`
    at        command:1:31 (bytes 30..43)
    expected  an integer from 0 to 86400000
    actual    `--within soon`
    lost      Nothing ran.
    fix       See what `wait` takes: exact help wait [machine-applicable]
    doc       diag/REFERENCE.md#cli.argument-malformed

Repaired, by its machine-applicable fix:
  $ exact help wait
```

## `explain.unknown-id`

その ID を持つ診断（diagnostic）は存在しません。カテゴリは usage、レベルは error、出力元は cli です。

```text
`exact explain <id>` takes an id from the diagnostic table. `exact explain`
lists them. When the word is close to an id, the record suggests it.
For examples of compiler ids in brackets, such as `[type-unknown-name]`,
see contract/reference/DIAGNOSTICS.md.

Failing input:
  $ exact explain cli.unknown-verbb

Its record:
  error[explain.unknown-id] usage: No diagnostic has that id
    no diagnostic has the id `cli.unknown-verbb`
    at        command:1:15 (bytes 14..31)
    expected  an id from the diagnostic table
    actual    `cli.unknown-verbb`
    lost      Nothing ran.
    fix       Did you mean `cli.unknown-verb`?: exact explain cli.unknown-verb [possibly wrong: read it first]
    fix       List the ids: exact explain [machine-applicable]
    doc       diag/REFERENCE.md#explain.unknown-id

Repaired, by its machine-applicable fix:
  $ exact explain
```

## `governs.ungoverned`

このパスを規定する LLP が存在しません。カテゴリは finding、レベルは error、出力元は cli です。

```text
Every path in the repository is governed by an LLP whose `**Governs:**` line
covers it or something in it (LLP 1172.025 B3). A path nothing covers meets
no stated property and no check when it changes. Add the path's top-level
directory, or the file at the root, to the `**Governs:**` line of the LLP
that decides it, in the form `llp/AGENTS.md` states; where none decides it,
the nearest honest one.

Failing input:
  $ exact governs tools
  --- llp/1177-exact3.rfc.md
  # LLP 1177: exact3
  
  **Type:** RFC
  **Status:** Draft
  **Governs:** `src/`
  --- src/lib.rs
  //! The library (LLP 1177 §2).

Its record:
  error[governs.ungoverned] finding: No LLP governs the path
    no LLP governs `tools`
    expected  a document whose `**Governs:**` line covers `tools`
    actual    no `**Governs:**` line covers it or anything in it
    lost      A change here meets no stated property and no check.
    fix       Add `tools` to the `**Governs:**` line of the LLP that decides it: exact explain governs.ungoverned [a step to complete]
    doc       diag/REFERENCE.md#governs.ungoverned

It has no machine-applicable fix: its fixes are steps to complete.
```

## `governs.unknown-llp`

引用で指定された LLP に対応するドキュメントが存在しません。カテゴリは finding、レベルは error、出力元は cli です。

```text
Every number cited as `LLP <number>`, in code, comments, `@ref` annotations
or another LLP, has a document in `llp/`, in full or as a stub, so every
citation resolves (LLP 1177 §6). Add a stub for the number (its title, a
sentence on what it names, and the status "Stub; public text pending") with
its row in the map, `llp/0000-exact3.explainer.md`; or correct the citation.

Failing input:
  $ exact governs src
  --- llp/1177-exact3.rfc.md
  # LLP 1177: exact3
  
  **Type:** RFC
  **Status:** Draft
  **Governs:** `src/`
  --- src/layout.rs
  //! Lays out the tree as the kernel does (LLP 1001 §2).
  --- src/lib.rs
  //! The library (LLP 1177 §2).

Its record:
  error[governs.unknown-llp] finding: A citation names an LLP with no document
    LLP 1001 is cited once, but the record has no document 1001
    at        src/layout.rs:1:47 (bytes 46..50)
    expected  a document `llp/1001-<slug>.<type>.md`, in full or as a stub
    actual    no document with that number
    fix       Add a stub for LLP 1001 with its row in the map, or correct the citation: exact explain governs.unknown-llp [a step to complete]
    doc       diag/REFERENCE.md#governs.unknown-llp

It has no machine-applicable fix: its fixes are steps to complete.
```

## `governs.malformed`

governs が読み取るファイルが所定の形式に従っていません。カテゴリは finding、レベルは error、出力元は cli です。

```text
`exact governs` reads every LLP's header, the copy records in `copied/*.toml`
and the ownership map `owners.toml`. A header line, property row or file that
does not hold to its form is reported at its line, and what it declares is
not read. `llp/AGENTS.md` states the header's form: the labels, the
`**Governs:**` patterns, supersession in both documents, and the Properties
table with its ids, checks and statuses.

Failing input:
  $ exact governs src
  --- llp/1005-the-plan.spec.md
  # LLP 1005: The plan
  
  **Type:** Spec
  **Status:** Draft
  **Governs:** src
  --- llp/1177-exact3.rfc.md
  # LLP 1177: exact3
  
  **Type:** RFC
  **Status:** Draft
  **Governs:** `src/`
  --- src/lib.rs
  //! The library (LLP 1177 §2).

Its record:
  error[governs.malformed] finding: A file governs reads does not hold to its form
    `src` is not one backticked item
    at        llp/1005-the-plan.spec.md:5:1 (bytes 55..71)
    lost      What this header declares is not read.
    fix       Write the header in the form llp/AGENTS.md states: exact explain governs.malformed [a step to complete]
    doc       diag/REFERENCE.md#governs.malformed

It has no machine-applicable fix: its fixes are steps to complete.
```

## `governs.no-record`

ここに対応する設計レコード（design record）が存在しません。カテゴリは environment、レベルは error、出力元は cli です。

```text
`exact governs` reads the record of the nearest directory, at or above the
current one, that has an entry named `llp`, and answers for paths inside that
directory. With no such directory, with an `llp/` that holds no document
`NNNN-slug.type.md`, or for a path outside the repository, nothing runs. Run
it inside the repository, on a path in it.

Failing input:
  $ exact governs src
  --- llp/README
  The design record.

Its record:
  error[governs.no-record] environment: No design record answers here
    `llp/` holds no design documents
    expected  a directory at or above the current one whose `llp/` holds the design record
    actual    no file `llp/NNNN-slug.type.md`
    lost      Nothing ran.
    fix       Run it inside the repository, on a path in it: exact explain governs.no-record [a step to complete]
    doc       diag/REFERENCE.md#governs.no-record

It has no machine-applicable fix: its fixes are steps to complete.
```

## `feedback.audit-incomplete`

フィードバックセッションに説明のつかないブロッキングレシートがあります。種別は finding、レベルは error、出力元は cli です。

```text
`exact feedback audit` found one or more blocking CLI receipts or an unexamined
local code diff without a linked note or explicit acknowledgement. Record a note
with `exact feedback note --for <id> --kind workaround --summary "..."` or clear
with `exact feedback ack --receipt <id> --reason "..."`.

Failing input:
  --- .exact3/feedback/active-session
  fix-1
  --- .exact3/feedback/sessions/fix-1/meta.json
  {"sessionId":"fix-1","startedAt":"2026-12-10T00:00:00Z","startedEpoch":0,"lastActivityEpoch":0,"sealed":false}
  --- .exact3/feedback/sessions/fix-1/telemetry.jsonl
  {"id":"r-001","ts":"2026-12-10T00:00:01Z","epoch":1,"source":"cli","component":"exact3","verb":"check","target":null,"exit":1,"ms":42,"errorCodes":["CHECK_FINDING"]}
  $ exact feedback audit

Its record:
  error[feedback.audit-incomplete] finding: Feedback session has unexplained blocking receipts
    1 blocking feedback receipt(s) still unexplained
    fix       Record a workaround note or acknowledge each receipt: exact feedback audit [a step to complete]
    doc       diag/REFERENCE.md#feedback.audit-incomplete

It has no machine-applicable fix: its fixes are steps to complete.
```
