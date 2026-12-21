---
title: "リソースとミューテーション"
description: "HTTP ソースの宣言、リソースの Ok・Pending・Failed ケースの分岐、ミューテーションの送信、ビルド時データやコレクションの読み取りを説明します。"
---
アプリは `resource` でデータを読み取り、`mutation` でデータを書き込みます。どちらもソースを呼び出します。ソースはここの例のように Contract で宣言することも、[`app.ts` から関数をエクスポートする](/exact-docs-ja/docs/learn/typescript/)こともできます。ブラウザーからのリクエストについては、[Web 上のデータ](/exact-docs-ja/docs/learn/data-on-the-web/)を参照してください。

## HTTP ソースを宣言する

`source name(params) -> Type:` は 1 つの HTTP リクエストを宣言します。`api` はベース URL などの設定行を共有するソースをグループ化します。`api` の内部では、クォートされたパス付きの `get`、`post`、`put`、`patch`、`delete` がそのパスをベース URL に結合し、HTTP メソッドを設定します。

```contract
type Item = {
  id: string,
  name: string,
}

type Reply = {
  ok: bool,
}

api store:
  url "https://api.example.com"
  source items() -> Item[]:
    get "/items"
    pointer "/data"
  source add(name: string) -> Reply:
    post "/items"
    body json

component App:
  state name = ""
  resource items = store.items()
  mutation added as shape Reply refreshes items
  action edit(v: string):
    name = v
  action save:
    if !(added is Pending):
      send added = store.add(name)
  view:
    column(gap=8):
      input(value=name, input=edit, aria-label="Name")
      button("Add", press=save, disabled=pending(added))
      match items:
        Ok(xs):
          for i in xs key=i.id:
            text(i.name)
        Pending:
          text("Loading…")
        Failed(e):
          text(e.message)
```

- ソースの定義行には、`url`（引数用の `{param}` を含む）、`method`、`header "Name" "value"`、`body json`（パラメーターを 1 つの JSON オブジェクトとして送信）、`graphql "..."`、`pointer "/data"`（レスポンス内の読み取る対象を指す JSON Pointer）があります。レスポンスはフィールドごとに読み取られ、型に定義されていないフィールドは無視されます。
- 絶対 URL のオリジンがそのソースのグラント（grant）になります。Contract で宣言されたソースには `app.ts` は不要です。
- `contract vocab source` はソースが受け付けるすべての行を一覧表示します。

Contract を編集せずにサーバーを切り替えるには、`app.json` に `"env": ["API_BASE_URL"]` を追加し、store の `url` 行を `url "{env:API_BASE_URL}"` に置き換えます。`.env.local` に `API_BASE_URL=https://staging.example/v1` を設定すると、`get "/items"` は `https://staging.example/v1/items` にリクエストを送り、`https://staging.example` へのアクセス権（グラント（grant））を付与します。`app App uses [...]` を宣言する場合は、`http("https://staging.example")` およびビルド対象となるその他のオリジンを含めてください。

`exact check` およびすべてのビルドは、まずプロセス環境を参照し、次に `app.json` と同じ場所にある `.env.local` と `.env` を参照します。設定値には、パスプレフィックスを含めた HTTP(S) のベース全体を指定し、引数はエンドポイントのパス側に残してください。この値はアプリに同梱され、再ビルドするまで固定されます。シークレット情報は含めず、`launch` もオフにしておいてください。

## リソースを読み取る

`resource name = source(args)` は、アプリの起動時および引数が変更されたときにソースへ問い合わせます。条件が false の間は問い合わせをスキップしたい場合、`when cond`（例：`resource detail = store.item(id) when id != ""`）を追加します。宣言済みの `source` や組み込みのホストソース（`exactTime()`、`exactAccount()`）を呼び出す `resource` は型を推論しますが、外部ソース（`app.ts` からのソースなど）には `as shape Type` が必要です。

リソースに対する `match` には 4 つのケースがあります。結果が返ったときの `Ok(value)`、通信中の `Pending`、失敗したときの `Failed(e)`、そして `when` 条件が false のリソースを表す `Idle` です。`when` を持たないリソースは決して `Idle` にならないため、コンパイラはそのケースを拒否します（`type-match-unreachable`）。[日付](/exact-docs-ja/docs/learn/contract-for-humans/time-and-localization/#the-date)のように `match` を使わずにリソースを直接読み取ると、現在の値、または結果が届くまではその型の空のデフォルト値が読み取られます（`else empty()` で明示的なプレースホルダーを設定できます）。

`Failed(e)` と `failure(items)` は、`code`、`message`、`reason` の文字列を持つ `Failure` レコードを返します（`failure(items)` の戻り値は `Failure?` です）。`pending(items)` と `failed(items)` は同じ状態を真偽値として読み取り、`current(items)` は結果が現在の引数に対応しているときに true になります。アクション内で `refresh items` を実行すると再取得します。

## ミューテーションを送信する

`mutation name as shape Type` は書き込みのレスポンスを保持します（トップレベルのレコード型では `shape` ではなく `type` を使いますが、ミューテーションでは `as shape Type` 句が必須です）。アクションからは `send name = source(args)` で送信します。

- `refreshes items` は、レスポンスを受け取った後に指定されたリソースを再取得します。
- `then act` は、書き込みが成功したときにアクションを呼び出します。
- デフォルトでは、2 回目の `send` は進行中のリクエストを置き換え、アクション内の 1 つの実行パスではそのミューテーションを 1 回しか送信できません（`analyze-send-twice`）。`mutation saved as shape Reply queue` はリクエストを順番に 1 つずつ送信し、`mutation saved as shape Reply parallel` は先行するリクエストをキャンセルせずに送信を並行実行します。どちらも `analyze-send-twice` の対象外ですが、`parallel` では `then` を使用できません（`type-parallel-then`。代わりに `refreshes` または `queue` を使用してください）。
- `added is Pending` はリクエストの実行中 true になるため、2 回目の押下による重複送信を防げます。

## ビルド時のファイルからのデータ読み込み

`data name: Type from "./file.json"` は、アプリのコンパイル時にアプリフォルダー内の `.json`、`.md`、または `.txt` ファイルを読み込みます。`.json` ファイルは `Type` に対して型チェックされ、`.md` と `.txt` ファイルの型は `string` でなければなりません。`render=build` および `pages=` と組み合わせることで、各項目に対して 1 つの静的ページを事前レンダリングします。

```json articles.json
[
  { "slug": "intro", "title": "Introduction" },
  { "slug": "guide", "title": "Guide" }
]
```

```contract
type Article = {
  slug: string,
  title: string,
}

data articles: Article[] from "./articles.json"

routes nav:
  home "/" render=build HomePage
  article "/articles/:slug" render=build pages=articles.map(a => a.slug) ArticlePage
  notfound render=build

component App:
  view:
    column:
      outlet

component HomePage:
  view:
    main:
      for a in articles key=a.slug:
        link(href=path("article", a.slug)):
          text(a.title)

component ArticlePage(slug: string):
  derive article = articles.find(a => a.slug == slug)
  view:
    match article:
      some(a):
        h1(a.title)
      none:
        text("No such article")
```

`exact --static-web build` は、`pages=` が返す各スラッグに対して 1 つの HTML ページを書き出します。`pages=` が返さないスラッグでは `notfound` ページが表示されます。

## コレクション

`collection notes: Note key id origin:` は、アプリが保持する `id` をキーとしたレコードの集合を宣言します。コレクションは `from source()` を使ってソースをバックエンドにすることもできます。

- アクション内では、`write notes.add(...)`、`write notes.put(...)`、`write notes.set(key, ...)`、または `write notes.remove(key)` でレコードを変更します。`pending(result)`、`failed(result)`、`failure(result)` を調べるには、`write result = notes.add(...)` を使用してください。
- リテラル値の `height` と `estimated-item-height` を指定した 1 つの `list virtualized=true` 内で各行を読み取ります。コレクションにはすでにキーが宣言されているため、`key=` を付けずに `for row in notes:` と記述します（`type-collection-window`）。

[アカウントごとにノートを分離して保持する](/exact-docs-ja/docs/learn/sign-in/#keep-records-per-account)には、コレクションに `partition account keep-sealed` を追加し、ルートコンポーネントで `resource account = exactAccount()` を宣言して、[Notes の例](/exact-docs-ja/docs/examples/notes/)のように `app.json` で `auth` を設定します。

どちらの形式も、ホストを指定しない `exact check` は通過します。ホスト別のチェック結果は異なります。

| `origin` コレクション | `exact check` で許可 | `exact check` で拒否 |
| --- | --- | --- |
| パーティションなし | `macos`, `linux` | `web`, `ios`, `android` |
| アカウント別にパーティション分割 | `ios`, `linux` | `web`, `macos`, `android` |
