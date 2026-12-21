---
title: "組み込み機能"
description: "パッケージなしで、時刻や画面サイズの取得、リンクのオープン、テキストのコピー、画面の常時点灯を行います。"
---
Contract は、パッケージなしで一部のデバイスやアプリのファクトを読み取り、一部のプラットフォームコマンドを実行します。ファクトはリソースを使って読み取ります。コマンドはアクション内のステートメントとして実行します。その他のデバイス機能については、[標準パッケージ](/exact-docs-ja/docs/packages/)を使用するか、[アプリ所有モジュールを構築](/exact-docs-ja/docs/modules/)してください。

## 組み込み機能が動作する環境

ターゲットを指定して `exact check` を実行すると、そのターゲットがサポートしていない組み込み機能がそれぞれ報告されます。「受理（Accepted）」は、`exact check` は通過するもののターゲット側で何も行わないことを意味します。

| 組み込み機能 | Web | iOS | Android | macOS | Linux |
|---|---|---|---|---|---|
| `exactTime`、`exactViewport`、`exactPage` | 対応 | 対応 | 対応 | 対応 | 対応 |
| `exactDelivery` | 非対応 | 対応 | 受理 | 受理 | 対応 |
| `openURL` | 対応 | 対応 | スタンドアロンのみ | 対応 | 非対応 |
| `share` | 対応 | 対応 | 非対応 | 対応 | 非対応 |
| `copyText` | 対応 | 対応 | 対応 | 対応 | 対応 |
| `haptic` | 非対応 | 対応 | 受理 | 受理 | 受理 |
| `wakelock` 属性 | 非対応 | 対応 | 対応 | 対応 | 非対応 |
| `orientationlock` 属性 | 非対応 | 対応 | 非対応 | 非対応 | 非対応 |
| `video` 要素 | 対応 | 対応 | 対応 | 対応 | 非対応 |
| `audio` 要素 | 対応 | スタンドアロンのみ | 非対応 | 非対応 | 非対応 |
| ライブアクティビティ | 非対応 | 受理 | 受理 | 受理 | 対応 |
| アカウントサインイン | 対応 | 対応 | 非対応 | 非対応 | 対応 |

## 時刻、画面、およびページ情報を読み取る

読み取るフィールド名を指定したシェイプを持つリソースを宣言します。

```contract
type Clock = {
  epochAtZero: number,
  timeZone: string,
}

type Viewport = {
  width: number,
  prefersColorScheme: string,
}

component App:
  resource clock = exactTime() as shape Clock
  resource viewport = exactViewport() as shape Viewport
  view:
    column:
      text clock.timeZone
      text viewport.prefersColorScheme
```

- `exactTime()` は時計、UTC オフセット、言語、およびタイムゾーンを返します。
- `exactViewport()` は画面のサイズ、カラースキーム、および表示設定を返します。
- `exactPage()` はプラットフォーム、ページが表示されているかまたはフォーカスを持っているか、およびデバイスがオンラインかどうかを返します。

[ブラウザーの時計とカラースキームを読み取る](/exact-docs-ja/docs/start-site/#read-the-browser-clock-and-color-scheme)に、各リソースのフィールド一覧があります。

## アプリのリリース情報を読み取る

Linux では、`exactDelivery()` はインストール済みの `version` と `buildNumber` を返します。`buildNumber` を読み取る場合は、`app.json` の `host.linux.buildNumber` または `app.buildNumber` に数値文字列を設定するか、リリースビルド時に `--build-number` を渡してください。

[ライブアップデート](/exact-docs-ja/docs/platforms/linux/#signed-updates)が有効な場合、`deliveryCheck()` はアップデートの有無を確認します。互換性のあるアップデートが準備できると `staged` が `true` になり、`deliveryActivate()` でそのアップデートに切り替わります。スタンドアロンの Linux アプリおよび `"nextLaunch"` ビルドは、どちらのコマンドも拒否します。

iOS では、`exactDelivery()` から読み取るシェイプに `production: bool` を含めます。リリースビルドでは `true` を返します。スマートフォンにインストールされたプレビューを含む開発ビルドでは `false` を返します。このフラグは `delivery.json` なしでも動作し、アップデートをまたいでも変わりません。Android、macOS、および Linux では `production` を指定したシェイプは拒否されます。

iOS で `deliveryCheck()` を使用したり `checkStatus` を読み取ったりするには、`app.contract` の隣に署名済みの [`delivery.json`](/exact-docs-ja/docs/updates/) を追加します。アプリは最初のフレームの描画後に自動的に確認を行います。Check Now は同じオリジンを使用し、進行中の確認処理があればそれに参加します。検証済みのアップデートは次回の起動時に実行されます。

```contract
type Update = { checkStatus: string, staged: bool, seq: number }

component App:
  resource release = exactDelivery() as shape Update
  action check:
    deliveryCheck()
  view:
    column:
      button "Check Now" press=check
      text release.checkStatus
      if release.staged:
        text "Update ready on next launch"
```

`checkStatus` は `"idle"` から始まり、`"checking"` に変化したあと、変更がない場合は `"current"`、次回起動向けに検証済みアップデートが選択された場合は `"selected"`、ネットワークエラーや検証失敗の場合は `"failed"` を報告します。メタデータファイルが見つからない場合（HTTP 404）は変更なしとして扱われます。確認に失敗しても、それ以前に選択されていたアップデートはそのまま残ります。`staged` は別のリリースが選択されているかどうかを示します。`seq` は実行中のリリースを識別し、組み込みアプリの場合は 0 になります。

Android と macOS では `deliveryCheck()` は拒否されます。これらのホストおよび iOS では、バージョン番号とビルド番号は空のままとなり、`deliveryActivate()` は効果を持ちません。次の例では Linux のライブアップデートを使用します。

```contract
type Delivery = {
  version: string,
  buildNumber: string,
  staged: bool,
}

component App:
  resource delivery = exactDelivery() as shape Delivery
  action update:
    deliveryActivate()
  view:
    column:
      text delivery.version + " (" + delivery.buildNumber + ")"
      if delivery.staged:
        button "Update" press=update
```

リリースがアプリに届く仕組みについては、[署名済みモバイルアップデートのステージング](/exact-docs-ja/docs/updates/)を参照してください。

## リンクを開く・共有する

`openURL(url)` はシステムにリンクを開くよう要求します。Web では、ユーザーが開始したアクションから `http` および `https` リンクのみを開きます。

Android では、スタンドアロンのハイブリッドアプリで 1 引数形式を使用してください。アプリがオリジンコレクションを宣言している場合、`canvas` 要素を使用している場合、または `app.json` に空でない `worlds` オブジェクトがある場合は、`exact check android` が `openURL` を拒否します。アプリの設定を開くには `openURL("app-settings:")` を使用します。

`share(title=, text=, url=, files=)` はシステムの共有シートを開きます。渡した各値は、シート内の別個のアイテムとして扱われます。iOS と macOS では、`files` にビュー内の要素への `#id` 参照を指定できます。Web では、`share` は `files` を受け付けません。次の例では両方のコマンドを使用し、Web、iOS、および macOS で動作します。

```contract
component App:
  action open:
    openURL("https://exact.expo.dev")
  action send:
    share(title="Exact", url="https://exact.expo.dev")
  view:
    column:
      button "Open" press=open
      button "Share" press=send
```

## テキストをコピーする

`copyText(text)` はアクションの完了後にプレーンテキストをクリップボードへ書き込みます。`app.json` に `clipboard.write` のグラント（grant）を追加してください。アプリ側で `@exact/clipboard` を記載する必要はありません。

```json
{
  "app": { "id": "com.example.notes", "name": "Notes" },
  "grants": ["clipboard.write"]
}
```

```contract
component App:
  state code = "EXACT-42"
  action copy:
    copyText(code)
  view:
    button "Copy code" press=copy
```

## ハプティクスを再生する

`haptic(kind)` は触覚フィードバックを再生します。`kind` には `"selection"`、`"impact"`（`"impact-medium"` と同じ）、`"impact-light"`、`"impact-medium"`、`"impact-heavy"`、`"impact-soft"`、`"impact-rigid"`、`"success"`、`"warning"`、または `"error"` を指定できます。

```contract
component App:
  action done:
    haptic("success")
  view:
    button "Done" press=done
```

## 画面をオンのまま保つ

要素に `wakelock="screen"` を設定すると、その要素が表示中のルート上に描画されている間、画面のスリープを防ぎます。要素がマウントされたままであれば、スクロールして画面外に移動しても要求は維持されます。その要素の要求を取り下げるには `wakelock="none"` を設定します。

```contract
component App:
  view:
    column wakelock="screen":
      text "Recipe step 3"
```

macOS では、別のアプリにフォーカスがある場合でも、表示されているウィンドウがディスプレイのスリープを防ぐことができます。ウィンドウを非表示にしたり、完全に覆ったり、最小化したりすると、その要求は取り下げられます。

iOS と macOS では、アプリがオリジンコレクションを宣言しているか、`app.json` に空でない `worlds` オブジェクトがある場合、`exact check` は `wakelock` を拒否します。また iOS では、アプリに `canvas` 要素と `data/Cargo.toml` ファイルの両方がある場合にも `wakelock` を拒否します。

## 画面の向きをロックする

スタンドアロン iOS アプリでは、要素に `orientationlock` を設定することで、その要素が表示中のルート上に描画されている間の画面の向きを要求できます。iOS は回転を拒否する場合があります。

```contract
component App:
  view:
    column orientationlock="portrait":
      text "Scan the code"
```

`"portrait"` と `"landscape"` はそれぞれ両方の回転方向を許可します。どちらか一方を選ぶには `-primary` または `-secondary` を追加します。`"natural"` は正立の縦向きを要求します。`"current"` は要求開始時点の画面の向きを維持します。iOS がまだ向きを報告していない場合、Exact は最初の読み取り結果を待ちます。`"any"` は制限を加えません。要素を非表示にする、削除する、または `"none"` を設定すると要求が取り下げられます。

要求によって制限できるのは、アプリとデバイスが許可している向きのみです。iPhone では `app.json` の `orientation` がその範囲を制限します。iPad では、アプリはデフォルトで 4 方向すべてを許可します。表示中のすべての要求を満たす許可された向きが存在しない場合、アプリは競合が解消されるまでそれらの要求を無視します。

`app.json` で `orientation` を `"landscape"` に設定している場合、`exact check` は上記の縦向きの例を `orientationlock-outside-manifest` で拒否します。

要求は画面コンテンツ上に配置してください。同じコンポーネント内の `dialog` またはポップオーバー内に `orientationlock` を記述すると、`exact check` は `orientationlock-in-top-layer` を報告します。子コンポーネントがその中で要求を行った場合、Exact はそれを無視します。

`exact check ios` は、[`wakelock`](/exact-docs-ja/docs/builtins/#keep-the-screen-on) を拒否するのと同じ条件のアプリで `orientationlock` も拒否します。

## 動画と音声を再生する

Web、iOS、Android、および macOS で再生コントロールを表示するには、`video` 要素に `controls=true` を追加します。アプリがオリジンコレクションを宣言している場合、`exact check macos` では `controls` を省略するか、リテラル `false` に設定する必要があります。iOS、macOS、および Android では、リモート動画には `http` または `https` の URL を使用し、バンドルする動画ファイルは `.mp4` または `.m4v` である必要があります。

```contract
component App:
  view:
    video src="https://example.com/movie.mp4" controls=true
```

`audio` 要素は Web およびスタンドアロン iOS アプリで音声を再生します。iOS では、アプリがバックグラウンドに入ると再生が一時停止されます。使用できる再生属性は `src`、`paused`、`autoplay`、`loop`、`muted`、`volume`、`playbackRate` のみです。イベントハンドラーは省略し、`controls` は省略するかリテラル `false` に設定してください。`host.ios.backgroundModes` に `audio` が含まれている場合、またはアプリが [`wakelock`](/exact-docs-ja/docs/builtins/#keep-the-screen-on) を使用できない場合、`exact check ios` は `audio` を拒否します。

## ライブアクティビティを表示する

ライブアクティビティは、次の電車の時刻などタスクの状態（state）をアプリの外に表示します。描画するコンポーネントと状態（state）のシェイプを指定して、`app.json` の `live_activities` 配下に各種別を宣言します。`startActivity`、`updateActivity`、`endActivity` でアクティビティを開始・更新・終了し、`exactActivities()` で実行中のアクティビティを読み取ります。Linux では、各ローカル（非プッシュ）アクティビティがデスクトップウィンドウに表示されます。[Caltrain の例](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/caltrain/app.contract)ではこれら 4 つすべてを使用しています。

## ゲームワールドを読み取る

ゲームをマウントする Web サイトでは、`exactSurface("world")` でゲームが公開する HUD を読み取り、`exactCanvasPerformance("world")` でキャンバスのピクセルサイズを読み取ります。引数は `app.json` の `worlds` 配下にあるワールド名です。[ビルド済みゲームをマウントする](/exact-docs-ja/docs/start-site/#mount-a-built-game)を参照してください。

## アカウントにサインインする

`exactAccount()` はサインイン中のアカウントを読み取り、`exactSignIn()` と `exactSignOut()` はユーザーのサインインとサインアウトを行います。

- Web では、トークンを保持する同一オリジン上のバックエンドと、`web` エントリで Cookie セッションを指定した `app.json` 内の `auth` ブロックが必要です。[アカウントサインイン](/exact-docs-ja/docs/reference/web/#account-sign-in)を参照してください。
- iOS と Linux では、`"kind": "oauth2-pkce"` を指定した `auth` ブロックと、アカウント単位で分割されたオリジンコレクションが必要です。[Notes の例](/exact-docs-ja/docs/examples/notes/)を参照してください。

## 利用できない機能

`exact check` はすべてのターゲットで `exactMIDI()` および `exactTransport()` を拒否します。
