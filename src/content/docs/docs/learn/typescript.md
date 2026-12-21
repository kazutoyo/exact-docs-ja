---
title: "TypeScript でアプリロジックを書く"
description: "TypeScript の関数を Contract にエクスポートし、エラーコード付きで失敗を返し、ibex で許可される処理を確認します。"
---
アプリの `app.ts` には、パース、フォーマット、入力チェック、計算など、Contract よりも TypeScript で書くほうが簡単な処理のために Contract が名前で呼び出す関数を定義します。Web では、ブラウザー上で `app.ts` を JavaScript モジュールとして実行します。ネイティブホストはこれをバイトコードにコンパイルし、Exact の JavaScript エンジンである ibex で実行します。`exact test` も同じ方法で実行します。

デフォルトでは、`app.ts` の関数は引数から結果を計算するか、[アプリ所有モジュール](/exact-docs-ja/docs/modules/)の操作を await します。ネットワークリクエストを行う場合は、Contract で `source` を宣言します（[Web でのデータ扱い](/exact-docs-ja/docs/learn/data-on-the-web/)を参照）。

このガイドではそのデフォルトの動作について説明します。Web におけるブラウザー API、共有モジュールの状態（state）、動的インポートについては、[信頼されたブラウザーソース](/exact-docs-ja/docs/learn/data-on-the-web/#trusted-browser-sources)を参照してください。`app.json` に `"modules": ["app-sources"]` があり、`modules/web` ディレクトリが存在しない場合、Web ビルドは TypeScript ツールを使用してページ全体の権限で `app.ts` をバンドルします。

## 関数をエクスポートする

この例では、入力に合わせてリソースがタイトルを要約します。**Save** ボタンはタイトルを検証し、空の場合はエラーを報告します。起動をまたいでタイトルを保持する方法については、[デバイスにデータを保存する](/exact-docs-ja/docs/learn/data/)を参照してください。

`words` という新しいフォルダーに、`app.json`、`app.contract`、`app.ts`、`text.ts` を作成します。

```json app.json
{
  "name": "Words",
  "app": { "id": "com.example.words", "name": "Words" }
}
```

```contract app.contract
type Summary = {
  words: number,
  longest: string,
}

type Saved = {
  title: string,
}

component Editor:
  state draft = "Exact runs TypeScript"
  resource summary = summarize(draft) as shape Summary
  mutation saved as shape Saved
  derive saveCode = match failure(saved) { case some(f) => f.code, case none => "" }
  action edit(v: string):
    draft = v
  action save:
    send saved = checkTitle(draft)
  view:
    column gap=8:
      input value=draft input=edit aria-label="Title" testId="draft"
      text `${summary.words} ${summary.words == 1 ? "word" : "words"}, longest: ${summary.longest}` testId="summary"
      button "Save" press=save testId="save"
      if saveCode != "":
        text `Not saved: ${saveCode}` role="status" testId="save-code"
```

```ts app.ts
import { words } from "./text";

export function summarize(text: string): { words: number; longest: string } {
  const list = words(text);
  let longest = "";
  for (const word of list) {
    if (word.length > longest.length) longest = word;
  }
  return { words: list.length, longest };
}

export async function checkTitle(title: string): Promise<{ title: string }> {
  const trimmed = title.trim();
  if (trimmed === "") {
    throw Object.assign(new Error("A title is required"), { code: "E_EMPTY" });
  }
  return { title: trimmed };
}
```

```ts text.ts
export function words(text: string): string[] {
  return text.split(/\s+/).filter(word => word !== "");
}
```

### ビューで結果を読み取る

ビューは、`summarize` が返すレコードから `summary.words` と `summary.longest` を読み取ります。

- 名前が宣言された `source`、組み込み関数、モジュール操作のいずれにも該当しない場合、Contract は `app.ts` からその名前でエクスポートされた関数を呼び出します。ここでは、`summarize(draft)` が `export function summarize` を呼び出します。
- リソースは引数が変更されるたびに関数を再度呼び出すため、要約はキー入力ごとに追従します。
- アクションは、`send saved = checkTitle(draft)` のように `send` を使ってミューテーションとして関数を呼び出します。
- キー付きリソースは、`resource answers = read(id) for id in ids as shape string` のように各キーに対して 1 回ずつ関数を呼び出し、結果を `ids` の順序で保持します。

### サンプルを実行する

[CLI をビルド](/exact-docs-ja/docs/start/)した後、チェックアウトから次のコマンドを実行します。`words` はフォルダーのパスに置き換えてください。ビルドには新しい出力ディレクトリが必要です。

```sh
mkdir -p target/site
target/debug/exact --static-web build words --out target/site/words --json > target/site/words.json
bun web/serve/serve.mjs --publication target/site/words
```

ページには **3 words, longest: TypeScript** と表示されます。入力欄を空にして **Save** を選択すると、**Not saved: E_EMPTY** と表示されます。

同じ関数を ibex で実行するには、`./text` からのインポート用に [TypeScript ツールをインストール](/exact-docs-ja/docs/learn/typescript/#check-your-code)します。フォルダーに `app.test.contract` を追加し、`target/debug/exact test words` を実行してください。

```contract app.test.contract
test "summary":
  clock settle
  expect text "summary" == "3 words, longest: TypeScript"

test "empty title":
  type "draft" ""
  tap "save"
  clock settle
  expect text "save-code" == "Not saved: E_EMPTY"
```

## 保留中の書き込みを表示する

書き込みを送信するタップと同時に合計を更新するには、表示する値を Contract 内で派生値（derive）として定義します。各マークで合計に 1 が加算され、アプリが 1 回につき 1 つのマークを送信すると想定します。

```contract
  resource total = loadTotal() as shape number else empty()
  mutation marked as shape bool refreshes total
  derive shownTotal = pending(marked) ? total + 1 : total
```

`shownTotal` を表示し、`marked` を送信するボタンに `disabled=pending(marked)` を設定します。書き込みが成功または失敗すると、ビューは再び `total` を読み取るようになります。`loadTotal()` が再読み込みの結果を返すまで、前回の結果を表示できます。

名前付き TypeScript ソースが受け取るのは、Contract 呼び出しで渡された引数だけです。自動の `overlay` フックはありません。TypeScript で計算を行うには、`projectTotal(total, pending(marked))` を呼び出す 2 つ目のリソースを使用します。その呼び出しが結果を返すと、ビューに結果が反映されます。複数の書き込みが未完了になり得る場合は、予定されている変更を状態（state）で追跡して明示的に渡してください。`pending(marked)` が示すのは、いずれかの書き込みが保留中かどうかだけです。

## 型を一致させる

Contract は、各戻り値をリソースまたはミューテーションが指定する型と照合してチェックします。関数の TypeScript の型は Contract の型に対応します。

| Contract | TypeScript |
| --- | --- |
| `number` | `number` |
| `bool` | `boolean` |
| `string` | `string` |
| `enum<"low", "high">` のような文字列 enum | `"low" \| "high"` のような文字列リテラルのユニオン型 |
| レコード | 同じフィールドを持つオブジェクト |
| リスト `T[]` | 配列 `T[]` |
| オプション `T?` | `T \| null` |

関数は結果の値またはその Promise を返すことができます。Contract には bytes 型がないため、関数は `ArrayBuffer` や `Uint8Array` を返せません。Web は TypeScript の `enum` 宣言を受け付けないため、Contract の文字列 enum には文字列リテラルのユニオン型を使用してください。`enum Level = Low | High` のような宣言はケースを定義するものであり、異なる型になります。

TypeScript ツールがインストールされている場合（[コードをチェックする](/exact-docs-ja/docs/learn/typescript/#check-your-code)を参照）、ビルド時に各関数のシグネチャと呼び出しの整合性もチェックされます。`greet(name)` のような呼び出しでは、`name` と `suffix` の両方を必須とするエクスポートを使用できません。

## 失敗を返す

関数は例外をスローするか、Promise をリジェクトすることで失敗します。エラー自身の `code` プロパティが、上記の `"E_EMPTY"` のようにスペースを含まない 1〜64 文字の印字可能な ASCII 文字列である場合、失敗の `code` はその値になります。それ以外の場合、コードは `"error"` になります。getter が返す `code` は対象になりません。

例のように `match` 内で `failure(saved).code` を使ってコードを読み取ります。

## Promise を待機する

`async` 関数はすべてのホストで動作します。Web、iOS、macOS、Android では、`async` 関数はアプリ所有の `local/<slug>` モジュールからインポートした操作を `await` できます（[アプリ所有モジュールを構築する](/exact-docs-ja/docs/modules/)を参照）。Linux では、Linux モジュールと `app.ts` ワーカーを組み合わせることはできません。

どのホストも、`app.ts` にタイマーや `fetch` リクエストの待機機能を提供しません。ibex では、アプリ所有モジュール呼び出し以外の Promise は、その呼び出し自身が実行する処理によって呼び出しが戻る前に完了（settle）しなければなりません。呼び出しの終了時点でまだ待機中の Promise は、コード `"error"` で失敗します。

## 1 つの iOS セッション内でクライアントを保持する

ibex では、名前付きソースへの各呼び出しは新しいモジュール状態（state）で開始されます。呼び出しをまたいでストア、保留中の書き込み、トークンのリフレッシュなどを共有するには、[アプリ所有の Swift モジュール](/exact-docs-ja/docs/modules/)のインスタンスプロパティにクライアントを保持してください。Exact は初回使用時にセッションごとに 1 つのインスタンスを作成します。同じプロセス内であっても、2 つ目のセッションは新しい状態から開始されます。

[iOS アカウントホスト](/exact-docs-ja/docs/learn/sign-in/#keep-records-per-account)はアプリのバイトコードを実行できません。アプリが `exactAccount()` を使用している場合、以下の TypeScript 関数を呼び出すことはできません。

カウンターで試してみましょう。次の 5 つのファイルを新しいアプリディレクトリに配置してください。

```json app.json
{
  "name": "Counter",
  "app": { "id": "com.example.counter", "name": "Counter" },
  "packages": ["local/counter"]
}
```

```text modules/counter/module.contract
module:
  async increment() -> number
  stream counts: number latest-value
```

```swift modules/counter/ios/Counter.swift
import ExactAppModules
import Foundation
import struct ExactModules.CallContext

private struct Counter {
  private(set) var value = 0.0

  mutating func increment() -> Double {
    value += 1
    return value
  }
}

final class CounterModule: ExactModule {
  private var client = Counter()
  private var subscribers: [UUID: AsyncStream<Double>.Continuation] = [:]

  func increment(
    context: CallContext, args: LocalCounter_IncrementArgs
  ) async throws -> Double {
    let value = client.increment()
    for subscriber in subscribers.values { subscriber.yield(value) }
    return value
  }

  func counts(context: CallContext) -> AsyncStream<Double> {
    AsyncStream(bufferingPolicy: .bufferingNewest(1)) { continuation in
      let id = UUID()
      subscribers[id] = continuation
      continuation.yield(client.value)
      continuation.onTermination = { [weak self] _ in
        Task { @MainActor in self?.subscribers[id] = nil }
      }
    }
  }

  override func destroy() {
    for subscriber in subscribers.values { subscriber.finish() }
    subscribers.removeAll()
  }
}
```

1 つの結果を返す各操作を `async` メンバーとして公開します。`app.ts` がローカル操作を待機している間、ibex はデフォルトの 2 秒の期限をクリアします。呼び出しが再開されると、さらに 2 秒間の期限が与えられます。

```ts app.ts
import { increment } from "local/counter";

export async function addOne(): Promise<number> {
  return await increment();
}
```

Contract リソースでストリームを購読します。別の呼び出し元がカウントを変更した場合でも、ビューには最新のカウントが表示されます。

```contract app.contract
use counts from "local/counter"

routes nav:
  home "/"

component App:
  resource count = counts() as shape number
  mutation added as shape number
  action add:
    send added = addOne()
  view:
    column padding=24 gap=12:
      text `Count ${count}` role="status"
      button "Add" press=add disabled=pending(added)
      if failed(added):
        text "Could not add"
```

[スタンドアロン iOS シミュレーターアプリをビルド](/exact-docs-ja/docs/platforms/ios/#run-the-app-in-the-simulator)します。**Add** を 2 回タップすると、**Count 1** と **Count 2** が表示されます。

各サブスクライバーは現在のカウントを受け取り、その後最新の値を受け取ります。購読が終了すると、`onTermination` によって削除されます。クライアントが共有プロデューサーを実行している場合は、最後のサブスクライバーが離れたときと `destroy()` 内で停止してください。

プロセスが実行され続けている間にセッションが終了することがあります。保留中の書き込みを再起動後も保持する必要がある場合は、成功を報告する前に永続ストレージに保存してください。

## コードをファイルに分割する

`app.ts` は、`import { words } from "./text"` のように名前付きインポートを使って相対パスでアプリ内の他のファイルをインポートします。

- すべてのホストで実行できるようにするには、アプリフォルダー内の `.ts` ファイルのみを名前付きインポートでインポートしてください。
- Web は `node_modules` からのパッケージ、デフォルトエクスポート、再エクスポート、`import()` を拒否します。ネイティブビルドは `node_modules` のピュアなパッケージをバンドルでき、インポートされたファイル内でのデフォルトエクスポートと再エクスポートも受け付けます。
- `app.ts` が `import type` で型のみを目的としてインポートするファイルは、チェックはされますが公開（publish）はされません。
- Web では、各ファイルのサイズは最大 256 KiB です。
- ネイティブホストは、`grants` 以外で Contract から呼び出されない `app.ts` のエクスポートを拒否します（`contract-ts-exports`）。`text.ts` 内の `words` のように、ヘルパーは別のファイルに置いてください。
- `app.ts` は `app.json` に記載されたアプリ所有の `local/<slug>` モジュールから操作や型をインポートできます（Web、iOS、macOS、Android で有効）が、標準パッケージ（`@exact/*`）はインポートできません。標準パッケージの操作は代わりに Contract から呼び出してください。

## 関数で使用できる機能

Web と ibex では、`app.ts` に提供されるグローバル変数のセットが異なります。次の表に、それぞれで動作する機能を示します。

| 機能 | Web | ibex（ネイティブホストおよび `exact test`） |
| --- | --- | --- |
| 文字列、配列、`RegExp`、`TextEncoder` | 可 | 可 |
| `Intl` | 可 | 不可 |
| `Date` | 不可 | `clock` グラント（grant）が必要 |
| `crypto.randomUUID()`、`crypto.getRandomValues()`、`crypto.subtle.digest()` | 不可 | `crypto.random` グラント（grant）が必要 |
| `Math.random()` | 不可 | 不可 |
| `fetch` および `setTimeout` | 不可 | 不可 |
| `window`、`document`、`navigator`、`self` | 不可 | 不可 |

Web では、アプリをビルドする際に「不可」の各機能を `web.static-required` で拒否します。ネイティブビルドは、`Math.random()`、`setTimeout`、および対応するグラント（grant）がない `Date` と `crypto` を `contract-ts-admission` で拒否し、`window`、`document`、`navigator`、`self` を禁止されたグローバル変数として拒否します。ibex には `fetch` や `Intl` がないため、ビルドでは許可されますが、それらを使用する呼び出しは実行時に失敗します。

`app.ts` では、1 つのエクスポート内に 1 行につき 1 つのグラント（grant）を宣言します。

```ts
export const grants = `clock
crypto.random`;
```

名前付きソースは `Storage` オブジェクトを受け取りません。ネイティブビルドおよびホストレスランナーは、`grants` 内の `sqlite.open` を拒否します。[デバイスにデータを保存する](/exact-docs-ja/docs/learn/data/)には、どのホストが `persist` と `collection` をサポートしているかを確認してください。iOS アプリで SQLite が必要な場合は、[Swift モジュール上で接続を保持](/exact-docs-ja/docs/learn/typescript/#keep-a-client-for-one-ios-session)し、各トランザクションを 1 つの非同期操作として公開してください。

また、Web は関数の外にある状態（state）を拒否します。トップレベルの `let` や `var`、トップレベルの文、および `Object.freeze` でラップされていない値が変更可能なトップレベルの `const` は拒否されます。どのホストでも同じように動作するよう、引数と定数のみを使用する関数を書いてください。

ibex は 1 回の呼び出しに 2 秒の実行時間を与えますが、[ローカル操作の後には新しい期限](/exact-docs-ja/docs/learn/typescript/#keep-a-client-for-one-ios-session)が設定されます。各ランタイムのメモリは 64 MiB、スタックは 1 MiB です。ibex は `eval` と `Function` を拒否します。

## コードをチェックする

`exact check web`、`exact check macos`、`exact check linux` は `app.ts` をコンパイルします。名前付きソースの場合、`exact check ios`、`exact check android`、`exact check --strict` は TypeScript をコンパイルせずに `grants` エクスポートの形式をチェックし、`sqlite.open` を検出して警告します。モジュール全体をチェックするには、ターゲットのビルドを実行してください。

キャッシュに [TypeScript ツールをインストール](/exact-docs-ja/docs/start/#typescript-tools)します。Exact は `$XDG_CACHE_HOME`、次に `$HOME/.cache` の下にある `exact/ts-tools/esbuild-0.28.2-tsc-7.0.2` を探します。`EXACT_TS_TOOLS_DIR` を設定した場合、Exact は esbuild と TypeScript をそのディレクトリ内からのみ探します。Android の場合は、同じディレクトリに `bin/exact-ts-build` も必要です。

ツールがない場合でも、Web は Words の例をビルドし、`web.ts-check-skipped` を報告します。`exact check macos` と `exact check linux` はどちらも、`app.ts` があると `contract-ts-tools-missing` で失敗します。`exact test` コマンドは単一ファイルの `app.ts` をインラインで実行しますが、他のファイルをインポートしている場合は同じエラーを報告します。

## ロジックをどこに配置するか選ぶ

- 状態（state）に対する短い計算：Contract の `derive`。
- より長い計算、パース、フォーマット：`app.ts` の関数。
- サーバーへのリクエスト：Contract の `source`。
- カメラやファイルなどのプラットフォーム機能：標準パッケージまたは[アプリ所有モジュール](/exact-docs-ja/docs/modules/)。

現時点では、Rust で書かれたデータソースは一度に 1 つのホストでしか動作しません（Web の `rust.module.package`、Linux の `logic/` クレート、macOS の `store.rs`）。そのため、すべてのホストで実行するロジックは `app.ts` に配置してください。
