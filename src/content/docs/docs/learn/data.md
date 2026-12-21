---
title: "デバイス上にデータを保存する"
description: "起動をまたいで設定を保存し、コレクションにレコードを保持して、どのホストがそれらを格納するかを確認します。"
---
アプリはデバイス上に 2 種類のデータを保持できます。設定や下書きなどの小さな値と、アプリが追加・変更・削除するレコードのコレクションです。現在、各種類は異なるホストのセットで動作します。

| データ | 宣言方法 | Web | iOS | Android | macOS | Linux |
| --- | --- | --- | --- | --- | --- | --- |
| 小さな値 | `state name = value persist` | 保存される | 保存される | 保存される | 保存される | 保存されない |
| レコード | `collection` と `write` | 拒否 | サインイン済みアカウントごとのみ | 拒否 | 保存される | 保存される |

「保存されない」とは、ホストがアプリを実行するものの、起動のたびに宣言された初期値から始まることを意味します。「拒否」とは、`exact check <host>` が宣言の箇所で停止することを意味します。

外部からのデータにはそれぞれ専用のガイドがあります。

- サーバーからの応答: [Web 上のデータ](/exact-docs-ja/docs/learn/data-on-the-web/) では `source` を宣言し、`resource` で読み取ります。
- TypeScript での計算: [TypeScript でアプリロジックを書く](/exact-docs-ja/docs/learn/typescript/) をご覧ください。
- サインイン済みアカウントに属するレコード: [サインインとシークレット](/exact-docs-ja/docs/learn/sign-in/) をご覧ください。

## 小さな値を保存する

ルートコンポーネントの状態（state）に `persist` を付けると、起動をまたいで値が保持されます。ホストはアプリの起動時に値を読み取り、値を変更するアクションのたびに保存します。

```contract
component Settings:
  state units = "metric" persist
  state recent: string[] = [] persist
  action choose(u: string):
    units = u
  view:
    column gap=8:
      text `Units: ${units}`
      button "Metric" press=choose("metric")
      button "Imperial" press=choose("imperial")
```

- 永続化された状態（state）には、数値、文字列、真偽値（bool）、またはそれらのオプションやリストを保持できます。文字列には、`state level: enum<"low", "high"> = "low" persist` のように固定の値セットを持たせられます。`enum Level = Low | High` のような宣言済みの型やレコードを指定すると `type-persist-type` エラーになります。選択されたケースを文字列として保存するか、各フィールドを個別の状態（state）として保存してください。
- 永続化できるのはルートコンポーネントの状態（state）のみです。子コンポーネントの状態（state）は `type-persist-child` で拒否されます。
- Web では、各値をブラウザーの `localStorage` に保持します。サイズ制限と公開をまたいで値を保持する方法については、[Web 上のオフラインデータ](/exact-docs-ja/docs/learn/data-on-the-web/#offline-data-on-the-web) を参照してください。
- iOS と macOS では、各値を `app.json` の `app.id` に基づいたアプリの設定（preferences）に保持します。`app.id` がない場合、値は保存も読み込みもされません。Android では、各値をアプリ専用の `SharedPreferences`（`exact.state`）に保持します。iOS、macOS、Android では、エンコード後のサイズが 16 KiB を超える値は保存されません。

### パッケージ化された macOS プローブを分離する

`--exact-probe` とともに `--exact-settings-dir <dir>` を渡すと、永続化されたアプリのルート状態（state）を任意のディレクトリに保持できます。クリーンな状態で実行する場合は空のディレクトリから始めてください。同じアプリの再起動をテストする場合はそのディレクトリを再利用し、設定を消去する場合はディレクトリを削除してください。

```sh
settings=$(mktemp -d)
out/Probe.app/Contents/MacOS/Probe --exact-background --exact-exit-after-probe \
  --exact-probe report.json --exact-settings-dir "$settings"
```

このフラグを指定しない場合、プローブはインストール済みアプリの設定を共有します。不正なディレクトリや保存の失敗があると、レポートを置き換える前にプローブが停止します。このフラグはキーチェーン項目や他の AppKit 設定には影響しません。ローカルコレクションの場合は、`--exact-origin-dir <dir>` でストアを別途指定してください。

## コレクションにレコードを保持する

コレクションは 1 つの型のレコードを保持し、各レコードは一意の文字列キーを持ちます。アクションは `write` を使用してレコードを追加・変更・削除し、ホストはそれらをデバイス上のストアに保持します。コレクションはデバイス上にとどまり、Exact がサーバーと同期することはありません。

この読書リストでは、タイトルを入力して **Add book** を選択します。本の名前を変更するには、同じフィールドに新しいタイトルを入力し、その行の **Rename** を選択します。

```json app.json
{
  "name": "Books",
  "app": { "id": "com.example.books", "name": "Books" }
}
```

```contract
type Book = {
  id: string,
  title: string,
  read: bool,
  addedAt: number,
}

type Clock = {
  epochAtZero: number,
}

collection books: Book key id origin:
  order (addedAt desc)

component Books:
  state draft = ""
  state lastAdded = ""
  derive hasTitle = draft.trim() != ""
  resource wall = exactTime() as shape Clock
  derive addWhy = match failure(added) { case some(f) => f.message, case none => "" }
  action typeTitle(v: string):
    draft = v
  action add:
    if hasTitle && !pending(added):
      write added = books.add(Book(title=draft, read=false, addedAt=(wall.epochAtZero + performanceNow())))
      lastAdded = added.id
      draft = ""
  action markRead(b: Book):
    write books.set(b.id, read=true)
  action rename(b: Book):
    if hasTitle:
      write books.put(Book(id=b.id, title=draft, read=b.read, addedAt=b.addedAt))
  action remove(id: string):
    write books.remove(id)
  view:
    column gap=8:
      if failed(books):
        text "Books are unavailable." role="status"
      input value=draft input=typeTitle aria-label="Title"
      button "Add book" press=add
      if failed(added):
        text `The book couldn't be added: ${addWhy}` role="status"
      list virtualized=true height=384 estimated-item-height=48:
        for b in books:
          row height=48 gap=8:
            text b.title
            if !b.read:
              button "Mark read" press=markRead(b) aria-label=`Mark ${b.title} read`
            button "Rename" press=rename(b) disabled=(!hasTitle) aria-label=`Rename ${b.title}`
            button "Remove" press=remove(b.id) aria-label=`Remove ${b.title}`
```

### コレクションを宣言する

`collection books: Book key id origin:` は、コレクション名、レコード型、およびキーフィールドを指定します。`origin` は、アプリ自身がレコードを作成することを意味します。

- キーフィールドは `string` です。他のフィールドには、それぞれ `string`、`number`、`bool`、または `enum<"low", "high">` のような文字列 enum を保持できます。ケースを持つ名前付き enum、オプション、リスト、またはレコードのフィールドを指定すると `type-collection-field` エラーになります。
- `order (addedAt desc)` は、1 つの `string` または `number` フィールドを基準に `asc` または `desc` でレコードを並べ替えます。`order` を省略すると、レコードはキー順に並べ替えられます。
- 1 つのアプリで宣言できるコレクションは最大 1 つです。2 つ目を宣言すると `type-collection-count` で拒否されます。

### レコードを変更する

各 `write` は 4 種類の操作のいずれかとしてアクション内に記述します。ビュー内の `write` は `syntax-write-outside-action` で拒否されます。

| Write | 動作 |
| --- | --- |
| `write books.add(Book(...))` | ホストが選択する 32 桁の小文字 16 進文字列を新しいキーとしてレコードを追加します。キーは省略してください。指定するとコンパイラが `type-write-add-key` で書き込みを拒否します。 |
| `write books.put(Book(id=key, ...))` | レコードを追加するか、同じキーを持つレコードのすべてのフィールドを置き換えます。 |
| `write books.set(key, read=true)` | そのキーを持つレコードの指定されたフィールドを変更します。そのキーを持つレコードが存在しない場合は失敗します。 |
| `write books.remove(key)` | そのキーを持つレコードを削除します。どのレコードも持たないキーを削除しても成功します。 |

- `write added = books.add(...)` のように書き込みに名前を付けると、あとから追跡できます。同じアクション内のそれ以降の行では、`added.id` が新しいレコードのキーになります。ストアが書き込みを完了するまで `pending(added)` は true になり、書き込みが失敗した場合は `failed(added)` と `failure(added)` がそれを報告します。
- 1 つのアクション内の複数の書き込みは 1 つの変更として扱われ、ストアは全体を適用するか、まったく適用しないかのどちらかを行います。1 つのアクションの 1 つの実行パスで行える書き込みは最大 8 回です（`lower-collection-write-limit`）。
- ストアは書き込みを確認応答する前に、各変更をディスクへ同期します。

### レコードを読み取る

`list virtualized=true` の直下に配置された `for` は、コレクションをコレクションの順序どおりに読み取ります。このリストには固定の `height` と `estimated-item-height` が必要であり、ループには `key=` を指定しません。各レコードのキーがそのまま行を識別します。

コレクションを読み取る方法はそのループだけです。`books.length`、それに対する派生値（`derive`）、2 つ目のループなど、他の場所で読み取ろうとすると `type-collection-window` で拒否され、行を囲む `if` は `lower-collection-template` で拒否されます。コレクションにはキーによる検索、フィルター、件数取得の機能はありません。

ストアを開いている間は `pending(books)` が true になり、開けない場合は `failed(books)` が true になります。

### 実行可能なホストを確認する

`contract build` はコレクションを含むアプリをすべて拒否します（`lower-collection-port`）。代わりに `exact check <host> app.contract` で確認してください。

- **macOS** は、`app.json` に `app.id` があり、アプリに `app.ts`、`store.rs`、アプリ独自の Swift 呼び出し、`copyText` コマンドが含まれない場合に上記のアプリを実行できます。
- **Linux** では、`app.json` に `app.id` が必要です。デバイスローカルなコレクションでは、ローカルルートと `exactTime()` を使用できます。その他のソース、ネットワークリクエスト、`app.ts`、`command`、`href` は使用できません。`press`、`input`、`change`、`scroll` に加え、テキストフィールドでの `focus` と `blur`、単一行フィールドでの `submit` を受け付けます。Linux のアカウントプロバイダーについては [サインインとシークレット](/exact-docs-ja/docs/learn/sign-in/) を参照してください。
- **iOS** は、`partition account keep-sealed` を指定してサインイン済みアカウントごとに別々のレコードを保持する場合にのみコレクションを開きます。[アカウントごとにレコードを保持する](/exact-docs-ja/docs/learn/sign-in/#keep-records-per-account) をご覧ください。それ以外のコレクションでは、"Ordinary Apple builds do not yet carry origin collections" と報告されます。
- **Web** は `web.input-invalid` でコレクションを拒否し、サイトを公開しません。ブラウザーで多数のレコードを保持するには、[Web 上のオフラインデータ](/exact-docs-ja/docs/learn/data-on-the-web/#offline-data-on-the-web) で説明されているように、アプリ所有のビューから IndexedDB に保存してください。
- **Android** は `lower-collection-port` でコレクションを拒否します。

## レコードの保存場所

Exact はコレクションをアプリのデータフォルダー内のファイル群からなる独自のストアに保持します。Exact はアプリ向けに SQLite を提供していません。

- macOS: アプリの Application Support フォルダー内の `<bundle id>/Origin` フォルダー。
- Linux: `$XDG_DATA_HOME/exact/apps/<app id>/Origin`、または `XDG_DATA_HOME` が設定されていない場合は `$HOME/.local/share/exact/apps/<app id>/Origin`。
- アカウントパーティションを使用する場合、各アカウントのレコードはそれぞれ専用のフォルダーに保存されます。

ストアはアプリ ID とコレクション名のもとにレコードを保存します。`app.id` やコレクション名を変更すると、アプリは以前のレコードを読み取れなくなります。

## レコード型を変更する

キーや並べ替え順を変更すると、コレクションが開けなくなります。フィールドの追加・削除・名前変更・並べ替え・型変更を行った場合も同様です。読書リストの例では、"the collection `books` was written by another declaration of its shape, and this build has no migration yet" というメッセージが表示されます。

レコード自体はデバイス上に残るため、ビルドで以前の宣言を復元するとコレクションは再び開けるようになります。Exact にはまだマイグレーション機能がないため、ユーザーがアプリにデータを保存し始める前にレコード型を確定させてください。
