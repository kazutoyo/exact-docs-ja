---
title: "アプリのテストと検証"
description: "Contract テストを書いてデバイスなしで実行し、exact verify ですべての画面とリクエストを網羅的に検査します。"
---
Exact は、実機やブラウザーなしでアプリをチェックできます。`exact test` は記述したテストを実行し、`exact verify` はアプリの画面とリクエストを自律的に探索し、`contract verify` は生成された多数の実行にわたって指定したプロパティを検証します。

## テストを書く

テストは `app.contract` と同じディレクトリの `app.test.contract` に記述します。各 `test` ブロックは、アプリの起動 URL で空のストレージを持つ新しいセッションを開始します。各ステップは、テスト名の下にスペース 2 つでインデントします。

このカウンターは、アプリをリロードしてもカウントを保持します。

```contract
component Counter:
  state count = 1 persist
  action increment:
    count = count + 1
  action reset:
    count = 1
  view:
    column:
      text(`${count}`, testId="count")
      button("Add one", press=increment, testId="increment")
      button("Reset", press=reset, disabled=count == 1, testId="reset")
```

このテストは、ボタンを押して結果を読み取ります。

```contract-test
test "Add one raises the count":
  expect text "count" == "1"
  expect disabled "reset"
  expect name "increment" == "Add one"
  tap "increment"
  expect no requests
  expect text "count" == "2"
  expect enabled "reset"

test "The count survives a reload":
  tap "increment"
  tap "increment"
  reload
  expect text "count" == "3"
```

ステップは `testId` でノードを検索します。各コントロールと検証する各値に、固有のテスト ID を付与してください。

## ステップ

アプリが開く前に設定を行うには `prefer` 行を先頭に置き、実行中に変更するにはステップの間に置きます。リロードしても最新の設定とビューポートが維持されます。

| ステップ | 内容 |
| --- | --- |
| `at "/notes/1"`, `before data` | 起動 URL を設定するか、初期データの待機をスキップします。これらの行はテストの先頭に記述します。 |
| `prefer prefers-reduced-motion reduce` | 視差効果の抑制（reduced motion）を要求します。設定を解除するには `no-preference` を使用します。 |
| `prefer prefers-color-scheme dark` | カラースキームを `dark` または `light` に設定します。 |
| `prefer root-font-size "24px"` | `1rem` のサイズを設定します。`px` の有無にかかわらず正の数を引用符で囲んで指定します。 |
| `prefer visibility-state hidden` | ページを非表示にし、フォーカスを解除します。表示してフォーカスを復元するには `visible` を使用します。 |
| `prefer safe-area "47 0 34 0"` | 上、右、下、左のインセットを論理ポイント単位で設定します。4 つの非負の数値を使用します。 |
| `rotate landscapeLeft` | ビューポートとそのセーフエリアを `landscapeLeft`、`landscapeRight`、`portrait`、または `portraitUpsideDown` に回転します。 |
| `tap "id"` | ノードを押下します。無効化されたコントロールの場合、このステップは失敗します。 |
| `type "id" "text"` | フィールドのテキストを設定します。 |
| `pick "photo" "photo.jpg"` | ファイル入力に対して空でない JPEG または PNG を選択します。テストファイルのディレクトリ配下のパスを指定します。 |
| `pick "album" "cover.png" "photo.jpg"` | 指定した順序でファイルを選択します。入力には `multiple=true` が必要です。 |
| `pick "photo" cancel` | ピッカーをキャンセルし、以前の選択を保持します。 |
| `back` | プラットフォームの「戻る」と同様に前の画面へ戻ります。 |
| `reload` | 同じストレージを保持したままアプリをリロードします。 |
| `clock data`, `clock settle`, `clock +5000` | 応答を完了させたり、トランジションを終了させたり、仮想時刻をミリ秒単位で進めたりします。 |
| `expect text "id" == "…"` | ノードが表示しているテキストを検証します。 |
| `expect name "increment" == "Add one"` | テスト ID によってコントロールの完全なアクセシブルネームを検証します。どちらの文字列も空文字や空白のみであってはいけません。 |
| `expect focused "search"` | このテスト ID を持つノードにキーボードフォーカスがあることを検証します。 |
| `expect tree has "id"`, `expect tree missing "id"` | ノードが画面上に存在する、または存在しないことを検証します。 |
| `expect state count == 2` | 状態（state）、派生値（derive）、またはリソースを検証します。`>=` と `<=` も使用できます。 |
| `expect disabled "id"`, `expect enabled "id"` | コントロールの `disabled` 状態を検証します。 |
| `expect fetch "https://api.example.com/" times == 1` | テスト開始以降（リロードをまたぐ場合も含む）にこの URL プレフィックスで送信されたリクエスト数を数えます。GET のみを数えるには `times` の前に `method GET` を追加します。 |
| `expect fetch "https://notes.example/" method PATCH has header "Content-Type"` | 一致した最後のリクエストにそのヘッダー名があるか大文字・小文字を区別せずに検証します。すべてのメソッドを対象にするには `method PATCH` を省略します。 |
| `expect request GET "https://api.example.com/meal"` | ちょうど 1 件のリクエストからなるバッチを要求します。メソッドと完全な URL を一致させ、存在する場合は JSON ボディも一致させます。 |
| `expect no requests` | 最新のバッチが空であることを検証します。 |

| `fail fetch "url" times 1` | 接続が切断された場合と同様に、次の一致するリクエストを失敗させます。 |

各写真について、`pick` はファイルハンドル、名前、メディアタイプ、およびバイト数を提供します。写真を開いたりデコードしたりするにはホストが必要です。

[Contract リファレンスカード](/exact-docs-ja/docs/agents/contract-card/) にはさらに多くのステップが記載されています。ホストなしでステップを実行できない場合、`exact test` はそのステップ名を出力します。

## リクエストに応答する

ホストなしの HTTP リクエストはローカルに留まります。複数のテストで応答を共有するには、最初のテストの上に `answer fetch` を記述してください。URL はプレフィックスとして扱われます。

```contract-test
answer fetch "https://api.example.com/meal" method GET with 200 {"title":"Breakfast"}

test "The meal loads":
  expect text "title" == "Breakfast"
  expect request GET "https://api.example.com/meal"
  expect fetch "https://api.example.com/" times == 1
```

起動、リロード、またはユーザー入力のたびに、新しい HTTP リクエストのバッチが開始されます。`expect request` と `expect no requests` は、フィクスチャが応答したリクエストも含めてそのバッチを読み取り、クリアします。

いずれかの `answer fetch` ルールが有効な間は、すべてのリクエストに一致する `answer fetch` または `fail fetch` が必要です。応答が欠落している場合、テストは失敗し、メソッドと URL が出力されます。応答せずにリクエストを検査するには、応答定義を省略してください。指定したプレフィックスのすべてのルールを解除するには `pass fetch "prefix"` を使用します。

どちらの形式の `expect fetch` も、最初の起動からリロードを通じたすべてのリクエストに一致します。リクエストは、応答が得られない場合や失敗・キャンセルされた場合でも、アプリが送信した時点で一致します。どちらのチェックもバッチをクリアしません。また、バッチをクリアしても両方のチェック結果には影響しません。

同じ URL プレフィックスでは、`method GET` を指定したルールが、すべてのメソッドに一致する `fail fetch` よりも優先されます。この失敗テストは独立したファイルに配置してください。

```contract-test
test "A lost connection shows the error":
  before data
  fail fetch "https://api.example.com/meal" times 1
  expect tree has "error"
  expect tree missing "title"
```

メモを開くときに PATCH リクエストが送信されないことを確認するには、メソッドでフィルタリングします。リストとメモを取得する 2 つの GET リクエストはそのまま実行できます。

```contract-test
test "Opening a note sends no edits":
  at "/notes/1"
  expect fetch "https://notes.example/notes/1" method PATCH times == 0
```

保存（Save）によって `Content-Type` ヘッダー付きの PATCH が 1 回送信されたことを確認するには、両方の形式を組み合わせて使用します。

```contract-test
test "Save sends a content type":
  at "/notes/1"
  before data
  type "title" "Revised"
  tap "save"
  expect fetch "https://notes.example/notes/1" method PATCH times == 1
  expect fetch "https://notes.example/notes/1" method PATCH has header "Content-Type"
```

複数のリクエストが一致する場合、応答順序にかかわらず、`has header` はアプリが最後に送信したリクエストを検証します。一致するものがなかった場合や、そのリクエストにヘッダーがなかった場合は失敗します。`Authorization` の値を読み取ったり出力したりすることなく、その存在を検証できます。

[Notes のテスト](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/notes/app.test.contract) では、`expect request` を使用して各保存リクエストのボディを検証し、読み取り失敗後のリトライも行っています。

### TypeScript に応答を渡す

`app.contract` で HTTP ソースを宣言し、デコードされた値を `app.ts` の関数に渡します。[ステートレスな TypeScript 関数](/exact-docs-ja/docs/learn/typescript/#what-a-function-can-use) には、アプリ内でもテスト内でも `fetch` グローバルは存在しません。

```contract
type Item = { title: string }

source loadItem() -> Item:
  url "https://fixture.invalid/item"

component App:
  resource item = loadItem() as shape Item else empty(title="")
  resource label = formatTitle(item.title) as shape string else empty()
  view:
    column:
      text label testId="title"
      if failed(item):
        text "Could not load the item" testId="load-error"
      if failed(label):
        text "Could not format the title" testId="format-error"
```

`app.ts` でタイトルを整形します。

```ts
export function formatTitle(title: string): string {
  return title.toUpperCase();
}
```

`app.test.contract` で、リクエストと関数が返したテキストの両方を検証します。

```contract-test
answer fetch "https://fixture.invalid/item" with 200 {"title":"ok"}

test "Show the title":
  expect request GET "https://fixture.invalid/item"
  expect text "title" == "OK"

test "Keep the reply selected when the request arrived":
  before data
  expect request GET "https://fixture.invalid/item"
  expect text "title" == ""
  answer fetch "https://fixture.invalid/item" with 200 {"title":"later"}
  clock data
  expect no requests
  expect text "title" == "OK"
```

`before data` を使うとローディング画面を検証できます。`clock data` は保留されていた応答を配信し、TypeScript の完了を待ちます。フィクスチャを変更すると、以降のリクエストにのみ影響します。

## テストを実行する

アプリのディレクトリから `exact test` を実行します。これにより、`app.test.contract` または指定したファイルが実行されます。

```sh
exact test
exact test failure.test.contract
```

```text
2 tests, 0 failed
```

ステップが失敗すると、テスト名と検出された内容が出力され、コマンドは終了ステータス 1 で終了します：

```text
error[verify.false] finding: A fact the app does not hold
  Add one raises the count: expected text "count" to be "2", got Some("3")
```

`--json` を追加すると、各テストの入力、失敗、注入された応答、およびチェックポイントが出力されます。完全な結果スキーマについては、[コマンドリファレンス](/exact-docs-ja/docs/reference/cli/test-and-verify/#test) を参照してください。

## exact verify でアプリを探索する

`exact verify` は、探索で到達したすべてのルートでアプリを開き、各コントロールを押し、各リストをスクロールし、「戻る」操作を行います。また、別の実行では各リクエストを失敗させたり、応答を遅延・重複・順不同で配信したりします。各項目について 1 つのクレーム（claim）を出力します：

- `no-runtime-error`: エンジンを失敗させる入力はありませんでした。
- `termination`: ビューが描画するすべてのループに上限があります。
- `urls`: 探索で到達した各状態（state）が、その URL でのコールドオープンと一致します。
- `reachability`: 探索が宣言されたすべてのルートに到達しました。
- `controls`: すべてのコントロールにロールと名前があります。
- `requests`: 探索で到達した各リクエストが、個別の実行ですべての種類の失敗を 1 回ずつ経験しました。
- `single-results`: 応答が遅延、重複、および新しい順で到着します。

各クレームは `held`、`false`、または `unknown` のいずれかになります。判定が `verified (hostless)` になるのは、`false` のクレームも `unknown` のクレームも存在しない場合のみです。`unknown` のクレームには判定に何が必要かが出力され、`false` のクレームには反例（起動からの入力と `app.test.contract` に追加できる失敗テスト）が付随します。いずれの場合も、コマンドは終了ステータス 1 で終了します。

`exact verify` は `app.test.contract` 内の各テストについてもクレームを報告します。各テストは、リクエスト数がゼロの新しいセッションで開始されます。探索の深さ上限が低く設定されている場合でも、`exact test` と同じステップおよびフィクスチャを実行します。ホストを必要とするテストは `unknown` になります。

探索は、起動後 6 回の入力と 400 個の状態（state）で停止します。これらの上限は `--depth` と `--states` で変更できます。長い探索では即座にハンドルを返すこともでき（`--handle`）、`exact wait` でその結果を受け取れます。

探索にはホストがありません。メインの実行では HTTP 応答を保留し、アプリがタイマーを宣言していない限り時間を停止させたままにし（宣言している場合は次のタイマー期限まで進めることがあります）、テキストは等幅フォントで計測します。オリジンのコレクションを宣言しているアプリは `exact verify` で拒否されます（代わりに `exact test` でテストを実行してください）。実際の見た目を確認するには、ホスト上でアプリを実行してください。

## 状態（state）のプロパティ

プロパティは同じテストファイルに記述します。プロパティは、記述したテスト内だけでなく、すべての実行のすべてのステップの後で成り立ちます。

```contract-test
always "the count is at least one":
  expect state count >= 1

after "increment" "increment adds one":
  expect state count == old + 1

after "reset" "reset writes only the count":
  only writes count
```

- `always` は、すべてのステップの後に状態（state）または派生値（derive）を検証します。読み取る派生値（derive）は状態（state）と純粋関数のみに依存している必要があります。
- `after "<action>"` は、そのアクションがコミットされるたびに検証します。`old` はコミット前の値です。
- `only writes` と `writes none` は、アクションが変更できる状態（state）を列挙します。
- `never refuses "<action>"` は、そのアクションが決して拒否されないことを宣言します。

`contract verify` はプロパティを検証します。チェックアウトから次を実行します：

```sh
cargo run --locked -p contract -- verify path/to/app.contract
```

記述したテストと最大 40 イベントのランダム探索を 20 回実行し、検証したステップ数とともに各プロパティを `held` または `false` として出力します。また、観測されたプロパティも出力されるため、アプリの意図に沿うものであればファイルにコピーできます。`exact verify` はアプリを実行せずにソースから `only writes` 行と `writes none` 行を証明し、`expect <expr>` プロパティを検証します（`expect state` プロパティはスキップします）。`exact test` はプロパティを検証しません。

一部の探索は各 `persist` 状態（state）の別の保存値から開始されるため、プロパティはストアが返し得るあらゆる値に対して成り立つ必要があります。上記のカウンターでは、`always "the count is at least one"` は `false` になります（保存されたカウント -1 から開始される探索があるためです）。`count` に `persist` がなければ成り立ちます。

## 完了とする前に

1. `exact check` がエラーを報告しないこと。
2. `exact test` が失敗 0 件を報告すること。
3. `exact verify` が `verified (hostless)` を報告するか、または各 `unknown` クレームについて理由を説明できること。
4. テストファイルにプロパティがある場合、`contract verify` がすべてのプロパティが成立（held）したと報告すること。
5. 配信対象の各ホストでアプリが動作すること。`exact dev` は Web、iOS、macOS、および Linux でアプリを配信します。
