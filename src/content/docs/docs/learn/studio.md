---
title: "Exact Studio でアプリの状態（state）を比較する"
description: "シナリオファイルでアプリの状態（state）を宣言し、それらを並べて表示してすべての状態にわたりデザイントークンを変更します。"
---
Exact Studio はシナリオのボードを保持します。各シナリオは、開く URL、その状態（state）に至る入力、ネットワークリクエストへの応答、および読み戻す値によって、アプリの 1 つの状態（state）を記述します。複数のシナリオを並べて開き、すべてのシナリオのデザイントークンを一度に変更し、残りのシナリオをバックグラウンドで更新できます。編集や更新のあとにボード全体を JSON として読み取るには、`exact studio show` を使用します。

これらのコマンドにはアプリセッションが必要であり、macOS と Linux で動作します。Windows では、すべての `exact studio` コマンドが拒否されます。

## シナリオファイルを作成する

シナリオファイルは、シナリオごとに 1 つのオブジェクトを持つ JSON 配列です。Notes アプリのコピー内で、`app.contract` と同じディレクトリにこの例を `board.json` として保存してください。以下のトークン編集では、そのコピーの `app.forma` を変更します。

| キー | 必須 | 値 |
| --- | --- | --- |
| `name` | はい | ボード上の他のシナリオで使われていない名前。 |
| `host` | はい | `engine` はウィンドウなしでセッションのエンジン上でアプリを実行します。`web` は Chrome で、`ios` は iOS Simulator で開きます。 |
| `url` | はい | `/` など、最初に開くルート。 |
| `prefix` | はい | ルートを開いたあとに再生する入力（`{"press": "<testId>"}`、`{"type": {"test_id": "<testId>", "text": "<text>"}}`、または `"back"`）。入力がない場合は `[]` を指定します。 |
| `fixture` | はい | アプリのネットワークリクエストに対する応答。それぞれ `method`、`url`、`reply` を持ちます。`reply` は `{"response": {"status": 200, "body": "<text>"}}` または `{"failed": "<message>"}` です。ない場合は `[]` を指定します。 |
| `reads` | はい | 実行中のコピーから読み取る内容。`{"texts": "<testId>"}` は要素配下のテキストを読み取り、`{"style": {"test_id": "<testId>", "property": "text_color"}}` は解決済みのスタイルを 1 つ読み取ります。 |
| `cached` | いいえ | ライブコピーまたは更新で置き換わるまで表示する、以前のカードの `preview`。 |

各フィクスチャは、ルートが開いたあとおよび各入力のあとに、そのメソッドと URL に一致するリクエストへ応答します。どのフィクスチャにも指定されていないリクエストは応答を受け取らないため、画面は読み込み中の状態（state）のままになります。

[Notes の例](/exact-docs-ja/docs/examples/notes/) は `https://notes.example/notes` からメモを読み込みます。このファイルでは、一覧、1 件のメモ、リクエスト失敗時の一覧という 3 つの状態（state）を宣言しています。

```json
[
  {
    "name": "list",
    "host": "engine",
    "url": "/",
    "prefix": [],
    "fixture": [
      {"method": "GET", "url": "https://notes.example/notes", "reply": {"response": {"status": 200, "body": "[{\"id\":1,\"title\":\"Groceries\"},{\"id\":2,\"title\":\"Ideas\"}]"}}}
    ],
    "reads": [{"texts": "list"}, {"style": {"test_id": "title-1", "property": "text_color"}}]
  },
  {
    "name": "detail",
    "host": "engine",
    "url": "/",
    "prefix": [{"press": "row-2"}],
    "fixture": [
      {"method": "GET", "url": "https://notes.example/notes", "reply": {"response": {"status": 200, "body": "[{\"id\":1,\"title\":\"Groceries\"},{\"id\":2,\"title\":\"Ideas\"}]"}}},
      {"method": "GET", "url": "https://notes.example/notes/2", "reply": {"response": {"status": 200, "body": "{\"id\":2,\"title\":\"Ideas\"}"}}}
    ],
    "reads": [{"texts": "title"}]
  },
  {
    "name": "offline",
    "host": "engine",
    "url": "/",
    "prefix": [],
    "fixture": [
      {"method": "GET", "url": "https://notes.example/notes", "reply": {"failed": "offline"}}
    ],
    "reads": [{"texts": "list"}]
  }
]
```

`web` シナリオはページを Chrome で開きます。セッションを開始する前に、`CHROME` に Chrome の実行可能ファイルを設定してください。これなしで開始されたセッションでは `web` コピーを起動できず、あとから別のシェルで設定してもセッションには反映されません。

## ボードを宣言する

コマンドはアプリのディレクトリから実行してください。`declare` はファイル内のシナリオをボードに追加し、実行中のセッションがなければセッションを開始します。この時点ではアプリのコピーはまだ起動しません。

```sh
exact studio declare board.json --live 2
```

`--live` は同時に実行するコピー数の上限（デフォルトは 4）、`--refreshes` は同時に実行するバックグラウンド更新数の上限（デフォルトは 2）を指定します。これらを設定できるのはセッションの最初の `studio` コマンドのみです。変更するには、`exact close` を実行してからボードを再度宣言してください。2 回目の `declare` はボードにシナリオを追加し、ボードにすでにある名前は拒否します（`studio.declared`）。

## シナリオを並べて開く

`select` はシナリオ用にアプリのコピーを起動し、フィクスチャを用いて prefix を再生し、結果を読み取ります。このコピーはライブのまま維持されます。各 `select` はボード全体を出力します。2 回目には以下に示す `detail` カードが含まれます。

```sh
exact studio select list
exact studio select detail
```

```json
{
  "name": "detail",
  "host": "engine",
  "live": true,
  "refreshing": false,
  "preview": {
    "preview": {"url": "/notes/2", "seen": [{"texts": {"test_id": "title", "texts": ["Ideas"]}}]},
    "design": "eea6d6b78d31d675"
  },
  "current": true,
  "refused": null
}
```

`--live 2` の状態で 3 つ目のシナリオを選択すると `studio.live-bound` で拒否されます。空きを作るためにライブコピーが自動的に閉じられることはありません。`deselect` はコピーを閉じ、最後のプレビューをボード上に残します。`exact studio show` はボードを変更せずに出力します。

`input` は、prefix が使うのと同じ入力でライブコピーを操作します。ライブではないシナリオに入力を送ると、先にそのシナリオが選択されます。

```sh
exact studio input list press row-2
exact studio input detail type title --text "Ideas, sorted"
exact studio input detail back
```

## すべてのライブコピーでトークンを変更する

`edit` は `app.forma` 内のトークンに新しい値を書き込み、すべてのライブコピーへ送信します。結果には各コピーの名前と、編集がどのように反映されたか（`kept`（その場で適用）、`reopen`、または `replayed`）が示されます。

```sh
exact studio edit note.ink '#b91c1c'
```

```json
{"edited": {"design": "5a296bb9dd58e688", "copies": [["list", "kept"], ["detail", "kept"]]}}
```

ボードの `design` は、アプリのデザインとソースのダイジェストです。以前のデザインで読み取られたプレビューは `current: false` になります。`tick` は古いシナリオを一度に最大 `--refreshes` 件まで開始し（それぞれ読み取り完了後に閉じるコピーで実行されます）、`--wait` は更新が完了するまで指定されたミリ秒数を上限に待機します。`exact studio show` ですべてのカードが `current: true`（または `refused` が設定された状態）になるまで `tick` を繰り返してください。1 回の `tick` がバッチを完了して `running: 0` を報告しても、さらに多くの古いカードが待機している場合があります。

```sh
exact studio tick --wait 3000
```

```json
{"ticked": {"started": ["offline"], "finished": ["offline"], "running": 0}}
```

セッションが自動で更新を行うことはありません。更新を開始するのは `tick` だけです。現在のデザインで更新に失敗したシナリオは、デザインが変更されるまで再試行されません。

ボードが開いている間は、`exact studio edit` を使用してデザインを変更してください。エディターでの編集など、`app.forma` に対する他の変更はボードに認識されず、古い値が最新のものとして表示され続けます。

## ボードを保存して閉じる

`exact checkpoint` はチェックポイントを出力し、`exact reopen <checkpoint>` はセッションとそのボードを同じライブシナリオのままその時点へ戻します。`exact close` はセッションとすべてのライブコピーを終了します。

## 拒否

| Id | 条件 |
| --- | --- |
| `session.no-app` | 現在のディレクトリに `app.contract` がない。 |
| `session.not-running` | セッションが実行されていない状態で `declare` 以外のコマンドを実行した。先に `exact studio declare` または `exact open /` を実行してください。 |
| `session.conflicting-arguments` | `studio input` が `press`、`type`、`<id>`、`--text` の無効な組み合わせを受け取った。 |
| `studio.declared` | シナリオ名がすでにボード上にあるか、ファイル内に 2 回現れている。 |
| `studio.unknown` | ボード上にその名前のシナリオがない。 |
| `studio.no-host` | セッションがシナリオの `host` を起動できない。 |
| `studio.live-bound` | `select` または `input` により、ライブコピー数が `--live` の上限を超える。 |
| `studio.not-reproduced` | コピーが起動しなかった、prefix 内の入力で該当する test ID の要素が見つからなかった、またはフィクスチャが 64 回のリクエストに応答しても落ち着かなかった（settled しなかった）。 |
| `studio.edit` | `edit` が `app.forma` に存在しないトークンを指定している、異なる種類の値やダイヤルの範囲外の値を指定している、またはすべてのライブコピーがその編集を拒否した。 |

`exact explain <id>` を実行すると、それぞれのルールが表示されます。
