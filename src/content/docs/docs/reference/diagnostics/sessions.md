---
title: "セッション"
description: "実行中のセッションによる拒否（アプリやセッションの不在、テスト ID や選択対象の欠落、古くなった編集や拒否された編集、待機のタイムアウト、チェックポイントのリプレイ）を解説します。"
---
## `session.no-app`

セッションが実行できるアプリがありません。種別は usage、レベルは error、出力元は session です。

```text
A session runs the app whose app.contract is in the current directory. With
none there, or one that does not compile, no session starts and no verb
reaches one.

Failing input:
  $ exact show list

Its record:
  error[session.no-app] usage: No app the session can run
    no app.contract in the current directory
    expected  an app directory
    lost      Nothing ran.
    fix       Read the rule for session.no-app: exact explain session.no-app [a step to complete]
    doc       diag/REFERENCE.md#session.no-app

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.not-running`

このアプリに対して実行中のセッションがありません。種別は usage、レベルは error、出力元は session です。

```text
Every session verb but `open` reaches the session that `exact open` started
for the app in the current directory. With none answering, nothing ran; open
a URL first.

Failing input:
  --- app.contract
  // A list over one declared source, for the session's diagnostic fixtures.
  
  routes nav:
    home "/"
  
  type Item = {
    id: number,
    name: string,
  }
  
  source items() -> Item[]:
    url "https://fixture.example/items"
  
  component Home:
    state greeting = "hi"
    resource list = items() as shape Item[] else empty()
    view:
      column testId="list":
        text greeting testId="greeting"
        for i in list key=i.id:
          text i.name testId=`item-${i.id}`
  $ exact show list

Its record:
  error[session.not-running] usage: No session runs for this app
    no session runs for this app
    lost      Nothing ran.
    fix       Open the app's first URL: exact open / [possibly wrong: read it first]
    doc       diag/REFERENCE.md#session.not-running

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.no-target`

該当のテスト ID を持つノードがありません。種別は finding、レベルは error、出力元は session です。

```text
A verb that acts on a node finds the first one carrying the test id in what
the app shows now. When none does, nothing ran.

Failing input:
  --- app.contract
  // A list over one declared source, for the session's diagnostic fixtures.
  
  routes nav:
    home "/"
  
  type Item = {
    id: number,
    name: string,
  }
  
  source items() -> Item[]:
    url "https://fixture.example/items"
  
  component Home:
    state greeting = "hi"
    resource list = items() as shape Item[] else empty()
    view:
      column testId="list":
        text greeting testId="greeting"
        for i in list key=i.id:
          text i.name testId=`item-${i.id}`
  $ exact open /
exact press nowhere

Its record:
  error[session.no-target] finding: No node carries the test id
    no node has test id `nowhere`
    lost      Nothing ran.
    fix       Read the rule for session.no-target: exact explain session.no-target [a step to complete]
    doc       diag/REFERENCE.md#session.no-target

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.no-selection`

選択されたノードがマウントされていません。種別は finding、レベルは error、出力元は session です。

```text
A typed style edit without a test id needs a held selection that is still
mounted. Use `exact select <host> <test id | node n | --point x,y>` and retry.

Failing input:
  --- app.contract
  component App:
    view:
      column padding=12 testId="pad":
        text "Pane"
  $ exact open /
exact set-style --property padding --value 16

Its record:
  error[session.no-selection] finding: No selected node is mounted
    No node is selected. Run exact select <host> <test id | node n | --point x,y> and retry.
    lost      Nothing ran.
    fix       Select a mounted node: exact select '<host>' '<test id | node n | --point x,y>' [a step to complete]
    doc       diag/REFERENCE.md#session.no-selection

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.expectation`

編集結果が期待値と異なります。種別は finding、レベルは error、出力元は session です。

```text
For set-style, --expect matches the current authored literal. For undo, it
matches the id of the next edit to undo. Read the current value and source
range in the refusal and retry.

Failing input:
  --- app.contract
  component App:
    view:
      column padding=12 testId="pad":
        text "Pane"
  $ exact open /
exact set-style pad --property padding --value 16 --expect 11

Its record:
  error[session.expectation] finding: The edit differs from the expectation
    The present spelling is "12" at app.contract:42..44. Check the source and retry with its present spelling.
    at        app.contract:3:20 (bytes 42..44)
    lost      Nothing ran.
    fix       Read the rule for session.expectation: exact explain session.expectation [a step to complete]
    doc       diag/REFERENCE.md#session.expectation

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.nothing-to-undo`

ホストに取り消せる受理済みソース編集がありません。種別は finding、レベルは error、出力元は session です。

```text
Undo takes back the last accepted source edit still on this host's undo stack
in the current session.

Failing input:
  --- app.contract
  component App:
    view:
      column padding=12 testId="pad":
        text "Pane"
  $ exact open /
exact undo web

Its record:
  error[session.nothing-to-undo] finding: The host has no accepted source edit to undo
    This session has no accepted source edit to undo on `web`.
    lost      Nothing ran.
    doc       diag/REFERENCE.md#session.nothing-to-undo

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.source-moved`

編集以降にソースファイルが変更されました。種別は finding、レベルは error、出力元は session です。

```text
Undo checks that the edited file still has the bytes the edit left. Re-read
or revert the named file before retrying.

Failing input:
  --- app.contract
  component App:
    view:
      column padding=12 testId="pad":
        text "Pane"
  --- app.json
  {
    "name": "Spacing",
    "app": { "id": "dev.exact.spacing", "name": "Spacing" }
  }
  $ exact open web /
exact set-style web pad --property padding --value 16
cp moved.contract app.contract
exact undo web
  --- moved.contract
  component App:
    view:
      column padding=12 testId="pad":
        text "Saved pane"

Its record:
  error[session.source-moved] finding: The source file changed since the edit
    app.contract changed after host-1; re-read or revert it before undoing.
    lost      Nothing ran.
    fix       Re-read the source or revert the intervening change: exact explain session.source-moved [a step to complete]
    doc       diag/REFERENCE.md#session.source-moved

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.refused`

アプリのエンジンが操作を拒否しました。種別は finding、レベルは error、出力元は session です。

```text
The engine answers each input, delivery and question with a verdict, and
refuses a URL no route matches. Anything but acceptance is reported with the
engine's verdict and its fix; a refused input commits nothing.

Failing input:
  --- app.contract
  // A list over one declared source, for the session's diagnostic fixtures.
  
  routes nav:
    home "/"
  
  type Item = {
    id: number,
    name: string,
  }
  
  source items() -> Item[]:
    url "https://fixture.example/items"
  
  component Home:
    state greeting = "hi"
    resource list = items() as shape Item[] else empty()
    view:
      column testId="list":
        text greeting testId="greeting"
        for i in list key=i.id:
          text i.name testId=`item-${i.id}`
  $ exact open /nowhere

Its record:
  error[session.refused] finding: The app's engine refused the operation
    the engine refused the URL: UnknownRoute: /nowhere
    actual    open a URL the app declares
    lost      Nothing ran.
    fix       Read the rule for session.refused: exact explain session.refused [a step to complete]
    doc       diag/REFERENCE.md#session.refused

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.stale-generation`

リストアによりこのリクエストのリリースが破棄されました。種別は finding、レベルは error、出力元は session です。

```text
A host or client holding a request capability across a restore can get this
finding when it delivers a reply for an abandoned release. A restore keeps
releases in its replayed prefix. `exact answer <ticket>` selects the current
capability when it runs. The CLI command alone cannot produce this refusal.

Discard the old reply and use `exact requests` to find current work. A reused
ticket may name a new request with its own reply. `exact why <ticket>` shows
the restore that abandoned the old release.

Failing input:
  --- app.contract
  type Item = {
    title: string,
  }
  source load() -> Item:
    url "https://fixture.example/item"
  component App:
    resource item = load() as shape Item else empty()
    view:
      text item.title testId="item"
  $ exact open /
# After answer selects the capability, the fixture restores the checkpoint
# before open, then opens / again to reissue ticket 1 before delivery.
exact answer 1 --failed delayed

Its record:
  error[session.stale-generation] finding: The restore abandoned this request's release
    answering 1: the session abandoned this release by restoring a checkpoint
    lost      Nothing ran.
    fix       Discard the old reply. Find a current request and answer it with its own reply.: exact requests [machine-applicable]
    doc       diag/REFERENCE.md#session.stale-generation

Repaired, by its machine-applicable fix:
  --- app.contract
  type Item = {
    title: string,
  }
  source load() -> Item:
    url "https://fixture.example/item"
  component App:
    resource item = load() as shape Item else empty()
    view:
      text item.title testId="item"
  $ exact requests
```

## `session.conflicting-arguments`

引数の組み合わせが単一のリクエストを構成していません。種別は usage、レベルは error、出力元は session です。

```text
An answer is a response (`--body`, with `--status` if not 200) or a failure
(`--failed`), not both. A wait waits for one condition: a node that shows a
text (a test id and `--shows`), a request that settles (`--settled`), or a
long-work handle.

Failing input:
  --- app.contract
  // A list over one declared source, for the session's diagnostic fixtures.
  
  routes nav:
    home "/"
  
  type Item = {
    id: number,
    name: string,
  }
  
  source items() -> Item[]:
    url "https://fixture.example/items"
  
  component Home:
    state greeting = "hi"
    resource list = items() as shape Item[] else empty()
    view:
      column testId="list":
        text greeting testId="greeting"
        for i in list key=i.id:
          text i.name testId=`item-${i.id}`
  $ exact answer 1 --body items.json --failed offline
  --- items.json
  [{"id":1,"name":"Pears"}]

Its record:
  error[session.conflicting-arguments] usage: The arguments do not make one request
    give `--body` (with `--status` if not 200) or `--failed`
    lost      Nothing ran.
    fix       Read the rule for session.conflicting-arguments: exact explain session.conflicting-arguments [a step to complete]
    doc       diag/REFERENCE.md#session.conflicting-arguments

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.wait-missed`

待機の条件が制限内に成立しませんでした。種別は finding、レベルは error、出力元は session です。

```text
A wait is checked when it arrives and after each turn, with no polling. When
its bound passes first, it is refused with the last value it saw. A handle
wait names its last stage and elapsed stage time; the work keeps running.

Failing input:
  --- app.contract
  // A list over one declared source, for the session's diagnostic fixtures.
  
  routes nav:
    home "/"
  
  type Item = {
    id: number,
    name: string,
  }
  
  source items() -> Item[]:
    url "https://fixture.example/items"
  
  component Home:
    state greeting = "hi"
    resource list = items() as shape Item[] else empty()
    view:
      column testId="list":
        text greeting testId="greeting"
        for i in list key=i.id:
          text i.name testId=`item-${i.id}`
  $ exact open /
exact wait list --shows Apples --within 10

Its record:
  error[session.wait-missed] finding: The wait's condition did not hold within its bound
    not within the bound; last seen: ["hi"]
    lost      Nothing ran.
    fix       Read the rule for session.wait-missed: exact explain session.wait-missed [a step to complete]
    doc       diag/REFERENCE.md#session.wait-missed

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.unknown-checkpoint`

指定されたチェックポイントはこのセッションのジャーナルに存在しません。種別は usage、レベルは error、出力元は session です。

```text
A checkpoint id is `<turns>.<digest>`: the journal's first entries, and their
digest. Reopening a checkpoint truncates the journal there, so an id from a
later turn no longer names one, and neither does an id from another session.

Failing input:
  --- app.contract
  // A list over one declared source, for the session's diagnostic fixtures.
  
  routes nav:
    home "/"
  
  type Item = {
    id: number,
    name: string,
  }
  
  source items() -> Item[]:
    url "https://fixture.example/items"
  
  component Home:
    state greeting = "hi"
    resource list = items() as shape Item[] else empty()
    view:
      column testId="list":
        text greeting testId="greeting"
        for i in list key=i.id:
          text i.name testId=`item-${i.id}`
  $ exact open /
exact reopen 7.0000000000000000

Its record:
  error[session.unknown-checkpoint] usage: The checkpoint is not on this session's journal
    no checkpoint 7.0000000000000000 on this session's journal
    lost      Nothing ran.
    fix       Read the rule for session.unknown-checkpoint: exact explain session.unknown-checkpoint [a step to complete]
    doc       diag/REFERENCE.md#session.unknown-checkpoint

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.not-reproduced`

チェックポイントのリプレイで異なるターンレコードが得られました。種別は finding、レベルは error、出力元は session です。

```text
A reopen builds the app again, replays the journal to the checkpoint and
compares each turn record with the one the journal's turn left. A difference
means the app or the engine changed since; the session keeps its engine and
names the first turn that differs.

Failing input:
  --- app-later.contract
  // A list over one declared source, for the session's diagnostic fixtures.
  
  routes nav:
    home "/"
  
  type Item = {
    id: number,
    name: string,
  }
  
  source items() -> Item[]:
    url "https://fixture.example/items"
  
  component Home:
    state greeting = "hello"
    resource list = items() as shape Item[] else empty()
    view:
      column testId="list":
        text greeting testId="greeting"
        for i in list key=i.id:
          text i.name testId=`item-${i.id}`
  --- app.contract
  // A list over one declared source, for the session's diagnostic fixtures.
  
  routes nav:
    home "/"
  
  type Item = {
    id: number,
    name: string,
  }
  
  source items() -> Item[]:
    url "https://fixture.example/items"
  
  component Home:
    state greeting = "hi"
    resource list = items() as shape Item[] else empty()
    view:
      column testId="list":
        text greeting testId="greeting"
        for i in list key=i.id:
          text i.name testId=`item-${i.id}`
  $ exact open /
cp app-later.contract app.contract
exact reopen 1.28d22cfba3fbec81

Its record:
  error[session.not-reproduced] finding: Replaying the checkpoint gave other turn records
    turn 0 replays as Some(Turn { index: 0, cause: Open("/"), reads: [], writes: [Write { slot: "nav", value: "[\"home\",[[\"home\",[[0,\"home\",\"/\",\"home\",[],\"\"]]]],1]", source: None }, Write { slot: "greeting", value: "\"hello\"", source: None }], verdict: Accepted, released: [1], cancelled: [], url: "/", arrival: None }), not Some(Turn { index: 0, cause: Open("/"), reads: [], writes: [Write { slot: "nav", value: "[\"home\",[[\"home\",[[0,\"home\",\"/\",\"home\",[],\"\"]]]],1]", source: None }, Write { slot: "greeting", value: "\"hi\"", source: None }], verdict: Accepted, released: [1], cancelled: [], url: "/", arrival: None }); the app or the engine changed since
    lost      Nothing ran.
    fix       Read the rule for session.not-reproduced: exact explain session.not-reproduced [a step to complete]
    doc       diag/REFERENCE.md#session.not-reproduced

It has no machine-applicable fix: its fixes are steps to complete.
```

## `session.why-unanswered`

レコードが対象の問いに対する回答になっていません。種別は finding、レベルは error、出力元は session です。

```text
`why` answers from the session's record for two kinds of subject: a request,
by its ticket (`<n>`, or `<session>/<n>` naming the session that issued it),
and a state path. A ticket no turn of this session issued, a ticket another
session issued, and a name that is no state path are refused, naming what
`why` answers. Nodes and styles are not answered yet.

Failing input:
  --- app.contract
  // A list over one declared source, for the session's diagnostic fixtures.
  
  routes nav:
    home "/"
  
  type Item = {
    id: number,
    name: string,
  }
  
  source items() -> Item[]:
    url "https://fixture.example/items"
  
  component Home:
    state greeting = "hi"
    resource list = items() as shape Item[] else empty()
    view:
      column testId="list":
        text greeting testId="greeting"
        for i in list key=i.id:
          text i.name testId=`item-${i.id}`
  $ exact open /
exact why nothing-declares-this

Its record:
  error[session.why-unanswered] finding: The record does not answer for the subject
    `nothing-declares-this` is no request, state path or test id of this session; `why` answers a request ticket (`<n>`, or `<session>/<n>`), a state path, or a node by test id or `node <n>`
    lost      Nothing ran.
    fix       Read the rule for session.why-unanswered: exact explain session.why-unanswered [a step to complete]
    doc       diag/REFERENCE.md#session.why-unanswered

It has no machine-applicable fix: its fixes are steps to complete.
```
