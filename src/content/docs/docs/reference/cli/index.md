---
title: "exact：コマンドリファレンス"
description: "Exact のコマンド、引数、終了コード、JSON 出力を参照します。"
---
`cli/tables/operations.toml` から生成されています。編集しないでください。`exact help <verb>` は動詞のエントリを、`exact ops <verb> --json` はその入出力スキーマを出力します。拒否理由については、[診断（diagnostic）リファレンス](/exact-docs-ja/docs/reference/diagnostics/)で説明されています。

## exact

```text
exact: Exact's one command.

Usage: exact <verb> [host] [target] [--flag]...

Verbs:
  help             Print help for exact or for one verb.
  version          Print exact's version.
  ops              Print the operation table and each operation's schemas.
  explain          Explain a diagnostic id, with a failing and a repaired example.
  fix              Apply the machine-applicable fixes in a file of records.
  governs          Print the LLPs, properties, decisions and checks that govern a path.
  open             Open a URL in the app's session, starting the session if none runs.
  press            Press the node with a test id, as one turn.
  type             Set a field's text, as one turn.
  back             Go Back, as the platform's Back does.
  show             Read screen or node text.
  select           Select a mounted node in the development session.
  deselect         Clear the development session's selection.
  requests         List the work the app released that is not yet answered.
  answer           Answer one outstanding request with a response file or a failure.
  wait             Wait for a condition or handle.
  provenance       Look up the compiler nodes at a source place or test id.
  lookup           List the nodes on screen a source place's declaration made.
  inspect          Print where a node was declared and the tokens its style read.
  set-token        Set a Forma token or dial.
  set-style        Set or remove an authored style literal on an element.
  undo             Undo the session's last accepted source edit.
  reopen           Reopen a checkpoint: a fresh engine replayed to it.
  style            Print the value a style property has on a node.
  close            End the session, or close one of its hosts.
  record           Print what turns did, from the session's record.
  why              Explain a request, state, node, style or build target from its record.
  scroll           Scroll a container to an edge or by pixels.
  clock            Advance the session clock.
  studio declare   Declare scenarios from a JSON file without launching them.
  studio select    Make a declared scenario live.
  studio deselect  Close a live scenario and keep its preview.
  studio input     Send an input to a live scenario, selecting it first.
  studio edit      Check one token edit and send it to every live copy.
  studio tick      Finish and start stale previews within the refresh bound.
  studio show      Read the board as the Studio interface JSON.
  checkpoint       Read the session checkpoint.
  leases           List machine leases across sessions and worktrees.
  handles          List this session's long work and its verdicts.
  test             Run authored Contract tests in fresh hostless sessions.
  verify           Check hostless app facts and print a receipt.
  update           Move the app's toolchain pin to the qualified release.
  dev              Serve the app locally with live reload and interactive platform launch keys.
  fmt              Format a Contract source file without changing literal spelling.
  check            Check Contract files and host admission or emit editor grammars.
  setup            Check host prerequisites.
  release          Inspect, sign or stage a mobile release.
  build            Build Web, Mac or Linux, stamp iOS, or export mobile packages.
  push             Check, stage or publish local updates.
  symbolicate      Resolve a release fault record offline against a sidecar symbol archive.
  migrate          Emit the exact2-to-exact3 migration checklist or 1.0 stability inventory.
  feedback         Capture, audit, stage, and submit Authoring Diaries v2 feedback.
  module           Create or inspect app-owned native modules.

Hosts: web, ios, macos, android, linux, windows, watchos, tvos. Each verb's help names the hosts it runs on.

Flags, for every verb:
  --json    Print the result envelope as JSON.
  --strict  Count warnings: one makes the verdict `findings`.
  --help    Print the verb's help; the same as `exact help <verb>`.

Exit codes: 0 pass, 1 findings, 2 usage, 3 environment, 4 internal error.
`exact help <verb>` describes a verb; `exact ops` prints the table with its schemas.
```

すべての verb に共通するパーサーの拒否エラーは次のとおりです: [`cli.missing-verb`](/exact-docs-ja/docs/reference/diagnostics/command-line/#climissing-verb)、[`cli.unknown-verb`](/exact-docs-ja/docs/reference/diagnostics/command-line/#cliunknown-verb)、[`cli.host-unsupported`](/exact-docs-ja/docs/reference/diagnostics/command-line/#clihost-unsupported)、[`cli.unexpected-argument`](/exact-docs-ja/docs/reference/diagnostics/command-line/#cliunexpected-argument)、[`cli.missing-argument`](/exact-docs-ja/docs/reference/diagnostics/command-line/#climissing-argument)、[`cli.unknown-flag`](/exact-docs-ja/docs/reference/diagnostics/command-line/#cliunknown-flag)、[`cli.argument-encoding`](/exact-docs-ja/docs/reference/diagnostics/command-line/#cliargument-encoding)、[`cli.argument-malformed`](/exact-docs-ja/docs/reference/diagnostics/command-line/#cliargument-malformed)、[`cli.output-failed`](/exact-docs-ja/docs/reference/diagnostics/command-line/#clioutput-failed)、[`cli.internal`](/exact-docs-ja/docs/reference/diagnostics/command-line/#cliinternal)。

## Web 向けビルド

サイトを公開するには `exact --static-web build APP --out DIRECTORY` を実行します。詳細は[Web サイトガイド](/exact-docs-ja/docs/start-site/)を参照してください。

## ターミナルアプリ

`exact tui dev terminal.contract app.ts` はターミナルアプリをライブリロード付きで実行し、`exact tui build terminal.contract app.ts -o my-app` はアプリを単一の実行可能ファイルとして出力します。`exact tui` のランナーである `exact-tui-build` をインストールするには、[ターミナルガイド](https://exact.expo.dev/docs/platforms/terminal)の手順に従ってください。

## Contract コンパイラ

`contract` は、ホストなしで Contract ファイルをコンパイルおよび検査します。チェックアウトのルートから `cargo run --locked -p contract -- <verb>` を実行してください。`contract --help` で、すべての verb が一覧表示されます。

| Verb | 概要 |
| --- | --- |
| `contract build <file.contract> --json` | ファイルとそのインポートをコンパイルし、診断（diagnostic）を出力します。`[]` はエラーや警告がないことを意味します。 |
| `contract vocab [<name>]` | [Contract リファレンスカード](/exact-docs-ja/docs/agents/contract-card/)、または 1 つの関数、タグ、スタイル、もしくは概念のエントリを出力します。 |
| `contract migrate <file.contract>` | 1 つのファイル内の Exact 2 表記をその場で書き換えます。[Exact 2 からの移行](https://exact.expo.dev/docs/migrate#update-contract-files)を参照してください。 |
| `contract forma check <app>` | アプリのデザイントークンをチェックします。[Forma のコマンド](https://exact.expo.dev/docs/learn/forma#commands)を参照してください。 |
| `contract types <file.contract> [-o app.d.ts]` | ファイルのデータ構造に対応する TypeScript の型を出力します。 |
| `contract rust <file.contract> [-o shapes.rs]` | ファイルのデータ構造に対応する Rust の構造体を出力します。 |
| `contract symbols <file.contract>` | ファイルおよびそのインポート内の各定義と参照を、ファイル名、行番号、列番号とともに JSON 形式で出力します。 |
| `contract preflight <app-directory> [--target <host>]` | `app.json` にアプリが使用する各パッケージと、必要なグラント（grant）、設定、および権限が記載されているかをオフラインでチェックします。 |
| `contract verify <file.contract>` | テスト実行および生成された実行時に、アプリのテストファイル内のプロパティをチェックします。[状態（state）プロパティ](https://exact.expo.dev/docs/learn/testing#state-properties)を参照してください。 |

## セクション別 verb 一覧

- [ヘルプとフィードバック](/exact-docs-ja/docs/reference/cli/help-and-feedback/): [`help`](/exact-docs-ja/docs/reference/cli/help-and-feedback/#help)、[`version`](/exact-docs-ja/docs/reference/cli/help-and-feedback/#version)、[`ops`](/exact-docs-ja/docs/reference/cli/help-and-feedback/#ops)、[`explain`](/exact-docs-ja/docs/reference/cli/help-and-feedback/#explain)、[`governs`](/exact-docs-ja/docs/reference/cli/help-and-feedback/#governs)、[`feedback`](/exact-docs-ja/docs/reference/cli/help-and-feedback/#feedback)
- [セットアップと開発](/exact-docs-ja/docs/reference/cli/set-up-and-develop/): [`setup`](/exact-docs-ja/docs/reference/cli/set-up-and-develop/#setup)、[`update`](/exact-docs-ja/docs/reference/cli/set-up-and-develop/#update)、[`dev`](/exact-docs-ja/docs/reference/cli/set-up-and-develop/#dev)、[`module`](/exact-docs-ja/docs/reference/cli/set-up-and-develop/#module)、[`migrate`](/exact-docs-ja/docs/reference/cli/set-up-and-develop/#migrate)
- [チェック・フォーマット・修正](/exact-docs-ja/docs/reference/cli/check-format-and-fix/): [`check`](/exact-docs-ja/docs/reference/cli/check-format-and-fix/#check)、[`fmt`](/exact-docs-ja/docs/reference/cli/check-format-and-fix/#fmt)、[`fix`](/exact-docs-ja/docs/reference/cli/check-format-and-fix/#fix)
- [セッションの操作](/exact-docs-ja/docs/reference/cli/drive-a-session/): [`open`](/exact-docs-ja/docs/reference/cli/drive-a-session/#open)、[`press`](/exact-docs-ja/docs/reference/cli/drive-a-session/#press)、[`type`](/exact-docs-ja/docs/reference/cli/drive-a-session/#type)、[`back`](/exact-docs-ja/docs/reference/cli/drive-a-session/#back)、[`scroll`](/exact-docs-ja/docs/reference/cli/drive-a-session/#scroll)、[`clock`](/exact-docs-ja/docs/reference/cli/drive-a-session/#clock)、[`wait`](/exact-docs-ja/docs/reference/cli/drive-a-session/#wait)、[`show`](/exact-docs-ja/docs/reference/cli/drive-a-session/#show)、[`close`](/exact-docs-ja/docs/reference/cli/drive-a-session/#close)

- [インスペクトと編集](/exact-docs-ja/docs/reference/cli/inspect-and-edit/): [`select`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#select)、[`deselect`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#deselect)、[`provenance`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#provenance)、[`lookup`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#lookup)、[`inspect`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#inspect)、[`style`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#style)、[`set-token`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#set-token)、[`set-style`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#set-style)、[`undo`](/exact-docs-ja/docs/reference/cli/inspect-and-edit/#undo)
- [リクエスト、レコード、チェックポイント](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/): [`requests`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#requests)、[`answer`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#answer)、[`record`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#record)、[`why`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#why)、[`checkpoint`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#checkpoint)、[`reopen`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#reopen)、[`leases`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#leases)、[`handles`](/exact-docs-ja/docs/reference/cli/requests-records-and-checkpoints/#handles)
- [Studio シナリオ](/exact-docs-ja/docs/reference/cli/studio-scenarios/): [`studio declare`](/exact-docs-ja/docs/reference/cli/studio-scenarios/#studio-declare)、[`studio select`](/exact-docs-ja/docs/reference/cli/studio-scenarios/#studio-select)、[`studio deselect`](/exact-docs-ja/docs/reference/cli/studio-scenarios/#studio-deselect)、[`studio input`](/exact-docs-ja/docs/reference/cli/studio-scenarios/#studio-input)、[`studio edit`](/exact-docs-ja/docs/reference/cli/studio-scenarios/#studio-edit)、[`studio tick`](/exact-docs-ja/docs/reference/cli/studio-scenarios/#studio-tick)、[`studio show`](/exact-docs-ja/docs/reference/cli/studio-scenarios/#studio-show)
- [テストと検証](/exact-docs-ja/docs/reference/cli/test-and-verify/): [`test`](/exact-docs-ja/docs/reference/cli/test-and-verify/#test)、[`verify`](/exact-docs-ja/docs/reference/cli/test-and-verify/#verify)

- [ビルドとリリース](/exact-docs-ja/docs/reference/cli/build-and-release/): [`build`](/exact-docs-ja/docs/reference/cli/build-and-release/#build)、[`release`](/exact-docs-ja/docs/reference/cli/build-and-release/#release)、[`push`](/exact-docs-ja/docs/reference/cli/build-and-release/#push)、[`symbolicate`](/exact-docs-ja/docs/reference/cli/build-and-release/#symbolicate)
