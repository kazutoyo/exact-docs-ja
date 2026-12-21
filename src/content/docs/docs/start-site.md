---
title: "Web サイトを構築する"
description: "ページの作成、ルートの定義、そして Web サイトの中で JavaScript を必要とする箇所の選択を行います。"
---
ウェブサイトは、`app.json` と `app.contract` を含むアプリディレクトリです。Exact は各ルートに対して HTML ドキュメントをビルドし、スクリプトが必要なページにのみスクリプトを追加します。ゲームについては、[ゲームとその Contract HUD のパッケージ化](/exact-docs-ja/docs/start-site/#package-a-game-and-its-contract-hud)を参照してください。

## 1つのページから始める

`app.json` を記述します。トップレベルの `name` がドキュメントのタイトルとなり、`lang` が言語を設定します。言語のデフォルトは `en` です。コンパイラはアプリの識別情報として `app.id` と `app.name` を読み取ります。

```json
{
  "name": "Field Notes", "lang": "en",
  "app": { "id": "com.example.fieldnotes", "name": "Field Notes" }
}
```

`app.contract` を記述します。Exact は、リテラルパスと `render=build` を持つ各ルートに対して HTML ドキュメントをビルドします。`/` のドキュメントは `index.html` に書き出されます。

```contract
routes nav:
  home "/" render=build

component App:
  view:
    text "Welcome"
```

`app.json` と `app.contract` のあるディレクトリで `exact --static-web build . --out dist` を実行します。新しい出力ディレクトリを指定してください。ビルドが成功したら `dist/index.html` を開きます。編集中は、`exact dev web` を使うとループバック HTTP 上で開発ビルドが配信され、ブラウザで開かれて、変更を保存するたびに再ビルドされます。

## ページを追加する

`app.contract` をこの例に置き換えると、`/about` が `about/index.html` に公開されます。`notfound render=build` ルートは `404.html` のコンテンツを提供します。このルートを省略した場合、Exact はデフォルトの 404 ページを書き出します。

```contract
routes nav:
  home "/" render=build
  about "/about" render=build
  notfound render=build

component App:
  view:
    column:
      if top(nav).name == "about":
        h1 "About"
        text "## The field guide" markup="markdown"
      elif top(nav).name == "notfound":
        h1 "Page missing"
      else:
        h1 "Field Notes" line-height=1.5
        link href=path("about"):
          text "About this site"
        column role="list":
          text "One entry" role="listitem"
        text#email-label "Email"
        input type="email" aria-labelledby="email-label"
        input type="text" aria-label="Short message"
        text "Open daily at 12:30" color="light-dark(#18202a, #eaeef2)"
```

## パラメータ付きルート

静的な `pages=` を持たないパラメータ付きルートは、パターン全体に対して 1 つの HTML シェルを公開します。`/entries/one` のような一致するアドレスに対しては、`routes.json` を使ってシェルを見つけ、HTTP ステータス 200 で配信してください。ブラウザはリクエストされたアドレスを使ってルートをレンダリングします。

```contract
routes nav:
  home "/" render=build
  entry "/entries/:id" render=request

component App:
  view:
    column:
      text top(nav).url
      link href=path("entry", "one"):
        text "First entry"
```

- **予約リテラル:** 型付きパラメータ、リダイレクト、または静的ページを持たないクライアントルートでは（タブ付きかどうかに関わらず）、`web_routes.reserved_literals` を使うことで、キャプチャより前に宣言されたリテラルが自身の正確なパスを予約できます。`/items/new` が `/items/:id` より前にある場合、そのリテラルは `/items/new` で開きます。`exact check web` と Web ビルドの両方が `path("item", "new")` および `path("item", code)`（動的な値が `new` になる可能性があるため）を拒否し、リロード時に開かれるはずのルートに対して `route-unknown` を報告します。動的な ID には `/items/by-id/:id` のような別のパスを使用してください。`path("item", "newer")` のような予約されていないリテラルや、`/items/new/edit` のようなより長いパスは引き続き動作します。
- **静的ページセット:** 0 B のスクリプトで有限のページ群を事前レンダリングするには（`"web_host": "exact-path"` と互換）、トップレベルの `data items: Item[] from "./items.json"` 経由で型付きの静的 `.json`/`.md`/`.txt` ファイルを読み込み、単一パラメータのルート上で `render=build pages=<expr>`（`string[]`）を宣言します。列挙されていないスラッグは `404.html` にフォールバックし、`--previous` ビルドでは公開済みスラッグを削除する前に `redirect` が必要です。外部の `pages=source(...)` 呼び出しや、`"web_host": "exact-path"` 配下のオープンなパラメータ付きルートは拒否されます。
- **ビルド時データ:** `web.url_states` に有限の URL リストを宣言し、`web.snapshots` でリクエスト URL をレスポンスファイルにマッピングします。[スナップショットの例](https://github.com/expo/exact/tree/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/web-fixture/products)と [URL スナップショットガイド](/exact-docs-ja/docs/reference/web/#url-snapshots)を参照してください。

## ページがスクリプトを配信する条件

- **静的ページ:** リンクやブラウザのコントロールはアプリのスクリプトなしで動作できます。タブリストではキーボードフォーカスのためにスクリプトが必要になる場合があります。`--dev` は検査用コードを追加することがあるため、リリースビルドで計測してください。
- **インタラクティブ領域:** Exact は初期テキストやフィールド値を HTML に出力し、アクティベーション後に既存の DOM を更新します。[カウンターの例](https://github.com/expo/exact/tree/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/web-fixture/counter)では、ボタンを押すと `/counter` が更新され、`/` は静的なまま保たれます。チェックアウトディレクトリから `exact --static-web build apps/web-fixture/counter --out dist-counter --json` を実行し、`result.files` 内の `index.html` と `counter/index.html` の `raw` および `brotli` のバイト数を比較してみてください。
- **ブラウザセッション:** パラメータ付きルート、ライブ URL バインディング、ナビゲーションアクションは、ルートを追跡するためにセッションを使用します。サポートされているビジット状態（state）、ライブリソース、コントロールはそのセッションを共有できます。どのコードが配信されるかはバインディングとアクションによって決まります。ビルドエラーは、利用可能な場合はソース箇所を指し示します。初期入力、エディタのショートカット、ダイアログを閉じる操作、[ツールチップ](/exact-docs-ja/docs/learn/browser-interactions/#show-a-tooltip)については、[ブラウザ操作](/exact-docs-ja/docs/learn/browser-interactions/)を参照してください。

### 別のアプリをプレビューする

固定およびインタラクティブな iframe の例と準備完了コールバックについては、[別のアプリをプレビューする](/exact-docs-ja/docs/learn/browser-interactions/#preview-another-app)を参照してください。

## データレイヤーと `app.ts`

[Web データガイド](/exact-docs-ja/docs/learn/data-on-the-web/)では、宣言されたソース、TypeScript ロジックの移植、ルート化された保存、およびリカバリについて解説しています。フィードには[型付きラン](/exact-docs-ja/docs/learn/data-on-the-web/#formatted-replies-and-ordered-history)を、選択したドキュメントやキー付きトランスクリプトには[ライブ Markdown](/exact-docs-ja/docs/learn/data-on-the-web/#preview-a-selected-markdown-document)を使用してください。[ストリーミングの例](/exact-docs-ja/docs/learn/data-on-the-web/#follow-a-declared-stream)は、1 つの接続上で順序付きイベントを受信します。

## ブラウザのクロックとカラースキームを読み取る

- **クロック（`exactTime()`）:** スタンドアロンページで `resource clock = exactTime()` を宣言します。アクション内では、`clock.epochAtZero + performanceNow()` により現在の Unix 時刻をミリ秒単位で取得できます（アクションごとに 1 回の経過サンプル）。クロックはまた、UTC より東を正とする分単位の UTC オフセット、言語、タイムゾーン、およびページ内のクロック宣言間で共有される乱数シードも提供します。「Tomorrow」のような見出しには `formatDay(then, now, clock.utcOffset, "section")` を使用します。これは両方のミリ秒単位の Unix タイムスタンプに同じオフセットを適用します。Web ではデフォルトロケール（en-US）で[4 種類の日付ラベルスタイル](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/contract/reference/docs/recipes/dates-and-days.md)をすべてサポートしています。
- **ビューポート（`exactViewport()`）:** `prefersColorScheme: string`（`"light"` または `"dark"`、変更時に更新）および `devicePixelRatio: number`（小数値になる場合があり、同じ CSS 幅でも変化することがあります）を宣言します。ビューポートは `displayMode`、`prefersReducedTransparency`、`keyboardHeight`（キーボードのジオメトリがない場合は、通常ズーム時のビジュアルビューポートから推定された CSS ピクセル単位の値）も報告します。`safeAreaTop`、`safeAreaRight`、`safeAreaBottom`、`safeAreaLeft` を `number` フィールドとして宣言すると、ドキュメントのセーフエリアを CSS ピクセル単位で読み取れます（ウィンドウサイズが固定されていても、それぞれ CSS の `env()` 値に追従します）。シート内では、シート自体のクリアランスとして `var(--exact-safe-area-inset-top)` と対応する各辺の変数を使用してください。
- **ページ（`exactPage()`）:** `platform`、`navigationType`、`canShare`、`visibilityState`、`hasFocus`、`onLine` には無条件の `exactPage()` リソースを使用します。最後の 3 つはブラウザイベントに追従し、`onLine` はサービスに到達可能かどうかを判別できません。最初のブラウザサンプルを待つには、`current(page)` で読み取りをゲートしてください。同じチェックがビューポートとクロックにも使えます。

## 要素とスタイル

[要素とスタイルのリファレンス](/exact-docs-ja/docs/reference/elements/)には、Contract の各記述に対して出力される HTML と CSS が一覧化されています。一部のプロパティ、値、インタラクションにはさらなる制限があります。`text-underline-offset` のようなサポートされていない CSS は省略してください。ビルドエラーについては、[拒否コード](/exact-docs-ja/docs/reference/web/#refusals)を参照してください。

- 静的なリストには `column role="list"` を使い、各行に `role="listitem"` を指定します。関連リンクのある見出しでは、見出しの横に `link` を配置します。
- 定数テキスト（またはベイクされた静的 `data` フィールド）には `markup="markdown"` を使用します。数値の `line-height` は引用符なしで記述します。
- ローカル日時を表示するには、`time datetime=event.at` でエポックミリ秒をバインドします。経過時間のライブ表示には `format="relative"` を追加します。ブラウザが UTC の `datetime` を設定し、ラベルを更新します。スクリプトなしのページでは、フォーマット済みの `text` を使用してください。
- ローカルの `assets/*` を参照する `image` タグは、固有の `width`/`height`（PNG/JPEG/WebP/GIF）と、片方の軸のみが指定されている場合はレスポンシブな `auto` CSS を出力します。ファーストビューのヒーロー画像には `loading="eager"` を渡してください。
- `content-visibility`（`visible` または `auto`）と `contain-intrinsic-height`（`none` または `auto <n>px`）は、記述された通りに Web へ出力され、他のホストでは読み取られません。ネイティブのリストはプラットフォーム固有のものであり、表示される部分のみをレイアウトします。ブラウザが行の描画をスキップしている間、その行は自身のボックスにクリップされ、宣言された長さでサイズ決定されます。そのため、ボックスの外側にはみ出して描画する行や、実際の高さが宣言と異なる行は、Web とネイティブホストで見た目が異なります。これらを記述する際は作者の責任で管理してください。
- 予約済み型名: `routes` は `Entry` を宣言します。一般的なヘルパーには、`parseNumber`、`toFixed`、`sum`、`first`、`round`、`min`、`max`、`slice`、`split`、`filter`、`map`、`concat`、`includes`、`trim`、`toLowerCase` があります。

### フォーム

- 1 行入力には `input type="text"` を、複数行入力には `textarea` を使用します。フィールドのラベルには、`id` を付けた隣接する `text` を使用し、フィールドに `aria-labelledby` を設定します。
- カレンダーコントロールでは、`input type="date"` または `input type="time"` に文字列をバインドします。日付には `YYYY-MM-DD`、分単位の時刻には `HH:mm` を使用します。ブラウザのネイティブピッカーは、`input` および `change` を通じてローカル値を送信します。
- コンパクトなセルをネイティブのカラーウェルで埋めるには、カラー入力に `appearance="none" padding=0 border-width=0` を設定し、セルの幅と高さを与えて、`::color-swatch` ブロック内で `border-width=0` を設定します。
- ネイティブのレンジ入力は、`::slider-track` で `height` と `background-color`、`::slider-fill` で `background-color`、`::slider-thumb` で `width`、`background-color`、`box-shadow` を受け付けます。レンジにホバー中やドラッグ中のシャドウを変更するには、`:hover::slider-thumb` と `:active::slider-thumb` を使用します。`::slider-thumb` 内の `transition="box-shadow 110ms ease"` は、ユーザーが視差効果の軽減または強制カラーを要求していない限りシャドウをアニメーションさせます。つまみは円形で、幅がその直径になります。塗りの部分は現在の値と範囲（別のコントロールからの更新を含む）に追従します。

### カラー、テーマ、アニメーション

- ライトとダークの色を指定するには、`light-dark(light, dark)` ペアを記述し、スキームを継承させるために `color-scheme` は未設定のままにします。サブツリーのスキームを固定するには単一の `light` または `dark` を使用し、テーマ切り替えを作るにはアクション内で `setScheme("system" | "light" | "dark")` を呼び出します。フォームコントロールは `background-color`/`color` を設定しない限りブラウザのデフォルトを継承し、明示的な `background-color` を持つ `disabled` ボタンには `opacity` の指定が必要です。
- 選択テーマを持つエディタでは、`::selection` とともに `color` と `background-color` を使用します。スクロールパネルでは、`scrollbar-color="rail.ink transparent"` でつまみとトラックの色を設定します。これらの色は Forma カラートークンを受け付け、サブツリーに継承され、強制カラーが有効な場合はそちらが優先されます。
- 選択状態に応じてホバー色を変えるには、`selection=idle` と `selection=selected` に対する値を持つ `tool-hover` のような Forma トークンを宣言します。ボタンに `-exact-mode=(on ? "selection=selected" : "selection=idle")` を設定し、`:hover` ブロックで `background-color="var(--tool-hover)"` を使用します。
- macOS では、`-webkit-font-smoothing="antialiased"` でグレースケールのアンチエイリアスを指定します。ブラウザのデフォルトを使う場合は省略するか、継承された設定をリセットするには `"auto"` を設定します。このプロパティをサポートしないブラウザでは無視されます。
- スタンドアロンページでは、Contract の `keyframes` 宣言と `animation` ショートハンド（例: `animation="appear 200ms ease-out both"`）を使用します。状態（state）バインディングによってこのショートハンドと `"none"` を切り替えることができ、定数のアニメーションは JavaScript なしで配信できます。[2 つのアニメーションの例](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/contract/corpus/keyframes.contract)を参照してください。

### ジェスチャーの公開

- `gesture="tap(taps=2)"` を持つコントロールに `dblclick` をバインドすると、2 回目のタップを処理できます（`if` 分岐やキー付き行を含む、マウントされたコントロールごとに追跡されます）。ジェスチャービルドには `exact-motion.mjs` と `motion.wasm` が含まれます。パブリッシャーは不足している WebAssembly をオフラインでビルドします。チェックアウトから実行する場合は、あらかじめ `wasm32-unknown-unknown` の Rust ターゲットをインストールし、ロックされたクレートを取得しておいてください。スタンドアロンパブリッシャーの場合は、対応するチェックアウト内の `exact_web_motion.wasm` のパスを `EXACT_WEB_MOTION_WASM` に設定してください。

## 配信とデプロイ

リテラルパスへのリンクについては、`dist` を HTTP 経由で配信し、未知のパスにはステータス 404 で `404.html` を返してください。[パラメータ付きルート](/exact-docs-ja/docs/start-site/#routes-with-parameters)のシェルはステータス 200 で配信します。[デプロイ](/exact-docs-ja/docs/reference/web/#deployment)で説明されている通り、コンテンツハッシュ付きファイルはそれらを参照するドキュメントより先に公開してください。[Exact チェックアウト](/exact-docs-ja/docs/reference/web/)から `exact --static-web build APP --out dist --json > dist.json` を実行し、続けて `bun web/serve/serve.mjs --publication dist` を実行します。サーバーは `dist.json` 内のビルドレコードを読み取り、各ドキュメントの Content Security Policy を送信します。デフォルトではこのデバイスからのみ接続可能です。すべての IPv4 インターフェースでリッスンするには `--lan` を渡してください。

## ゲームとその Contract HUD をパッケージ化する

[ゲームツールチェーン](/exact-docs-ja/docs/learn/games/)がインストールされたチェックアウトから、ゲームとその Contract HUD をパッケージ化します。このコマンドはデフォルトでリリースビルドを行います。記録されたページのサイズとティアを強制するには `--check` を、デバッグビルドには `--development` を、ローカルでプレイするには `--serve --port 8088` を追加してください。新しいディレクトリまたは以前のゲーム公開先を指定してください。ビルドに失敗した場合、公開済みの成果物はそのまま残ります。

```sh
bun install --frozen-lockfile
bun web/game/build.mjs apps/plant-life --toolchain stable --out target/garden
bun web/game/build.mjs apps/vector-swarm --toolchain stable --out target/swarm
```

アプリは `app.json` で 1 つのサーフェス（例: `"worlds": {"arena": "exact-game-example"}`）を宣言します。`canvas surface=arena()`、`exactSurface("arena")`、`postMessage(text, "arena")` でも同じサーフェス名を使用します。ゲームワークスペースには、パッケージ名が `exact-game-example-contract-web` である埋め込みページを 1 つ用意します。その `page.mjs` がページ名、`embed.command`、キーバインド、およびアセットのベイク設定を提供します。ゲームはコマンドトピックでテキストを受け取り、HUD を `hud_json` 文字列として公開します。アプリ側にパッケージングスクリプトは不要です。

### ビルド済みゲームをマウントする

ゲームのビルド済みディレクトリをアプリ内に配置し、Contract キャンバスが使用する名前を `app.json` で宣言します。そのディレクトリには、ゲームビルダーの `bridge.json`、`embed.mjs`、およびマニフェストに記載されたファイルが含まれている必要があります。パブリッシャーはそれらのファイルをまとめてコンテンツアドレス配下にコピーします。記載されたファイルのいずれかを変更すると、インポート URL も変わります。スタンドアロンのライブページでは、アプリローカルのバンドルがそのまま実行されます。

```json
{"web_worlds":{"world":{"dir":"worlds/preview"}}}
```

- **サブパスホスティング（`url_prefix`）:** `/games/vfx/` 配下で公開物を配信する場合は、`dir` と並べて `"url_prefix": "/games/vfx"` を設定します。出力ディレクトリには引き続き `worlds/` が含まれますが、キャンバスはネストされたルート上でも `/games/vfx/worlds/` からモジュールと準備完了ファイルを読み込みます。オリジンルートでホストする場合はプレフィックスを省略してください。先頭のスラッシュと ASCII セグメント（`a-z`、`A-Z`、`0-9`、`-`、`_`、`.`、`~`）を使用します。末尾のスラッシュは任意ですが、空のセグメント、`.`、`..` は無効です。
- **ビルドの待機（`wait_for_bundle`）:** ゲームのビルド中にエディタを開くには、`dir` と並べて `"wait_for_bundle": true` を追加し、宣言された `bridge.json` を先にそこへ配置します。ゲームのビルドが完了したら、同じオリジンの新しいディレクトリへ再公開してください（コンテンツアドレス付きファイルを `worlds/ready/` より先にデプロイします）。マニフェストの入力シェイプやファイル一覧が変更されていない限り、開いているエディタはリロードなしでバンドルを取り込みます。
- **ゲーム全体のページ:** ゲーム全体のページでは、`page.mjs` で `devices: true` と `embed` を組み合わせることができ、Contract がショートカットと HUD を維持したままゲームがデバイスバインディングを受け取れます。開発ビルドでは、キャンバス上でバブリングする `exactgameframe` イベントをリッスンして `event.detail` を読み取れます。

```contract
type Count = { count: number }
type Hud = { count: Count }
component App:
  resource hud = exactSurface("world") as shape Hud
  state problem = ""
  action startupError(reason: string):
    problem = reason
  action add:
    postMessage("add 7", "world")
  view:
    column:
      canvas surface=world(every=1) width=320 height=180 aria-label="Preview" error=startupError:
        button "Add" press=add
      text hud.count.count.toString()
      text problem
```

この例では、ブリッジフィクスチャの `count` パブリケーションとテキストコマンドを使用しています。キャンバスの `message=` アクションは、ゲームの `topic` と `payload` を含む JSON オブジェクトを表す 1 つの文字列を受け取ります。キャンバス内の HUD は、最初のレコードが到着した後に入力を受け付けます。キャンバスを削除するとそのゲームは終了します。起動中に動作する必要があるコントロールは、キャンバスの外に配置してください。

名前付き入力には `sendGameMessage("world", "topic", value)` を使用します。パブリッシャーは、バンドルの `bridge.json` に照らしてトピックと Contract ペイロード型をチェックします。レコードのフィールドは、ネストされたレコードやリストを含め、名前で照合されます。カウンターゲームでは、これら 2 つのメッセージにより 12 が加算され、2 つの `added` 編集が順番に出力されます。

```contract
type Delta = { amount: number }
component App:
  action addBoth:
    sendGameMessage("world", "commands", "add 7")
    sendGameMessage("world", "add", Delta(amount=5))
  view:
    canvas surface=world() width=320 height=180:
      button "Add both" press=addBoth
```

- **配信とエラー:** 受け付けられたアクションは、キャプチャされた値をステートメントの順序で送信します。ゲーム側での値の拒否（範囲外の整数など）はキャンバスの `error=` ハンドラに届きます。`message=` はゲームの編集を `topic` と `payload` を持つ JSON として受け取ります（非有限の浮動小数点数や安全範囲外の 64 ビット整数はキャンバスエラーを発生させますが、後続の編集は引き続き到着します）。古いバンドルは引き続き `postMessage` 経由でテキストを受け付けますが、名前付き送信を使うには入力宣言を含めて再ビルドしてください。
- **リトライ:** [アプリ制御のリトライ](/exact-docs-ja/docs/reference/game-input/)を行うには、`sendGameMessage("world", "edit", patch, revision.toString())` のように 4 番目の文字列引数を渡します。キャンバスはブロックされた送信をトピックと ID で報告し、空きができると `inputReady` を送信するため、アプリ側で何をリトライするか選択できます。
- **バッキングバッファのスケール:** `canvas surface=world(renderScale=scale)` を `state scale = 1` のような数値の状態（state）にバインドします（有限値かつ `> 0`、かつ `<= 4`。無効な値は `error=` をトリガーします）。`scale` を変更すると、ワーカーを再起動したり CSS サイズを変えたりせずにバッキングバッファがリサイズされ、新しいマウントも現在のスケールで開始されます。バッファサイズを読み取るには、`resource pixels = exactCanvasPerformance("world") as shape Size`（`pixelWidth: number?`、`pixelHeight: number?`）を使用します。これらは準備完了前と破棄後には存在せず、他のオプションのパフォーマンスフィールドにはこのパブリッシャーではサンプルがありません。
