---
title: "ターミナルハーネス"
description: "スクロールバックを保持したまま Contract のレイアウトと TypeScript をリロードするターミナルアプリを実行します。"
---
ターミナルハーネス（`host/tui-stub/examples/tui-live-harness`）は、実行中にリロードする小さなチャット形式のターミナルアプリです。レイアウトは文字セル単位でサイズを指定する Contract ファイルの `terminal.contract` で記述され、ロジックは TypeScript の `app.ts` で記述されます。どちらかのファイルを編集するか、ハーネス自身に編集を指示すると、ターミナルのスクロールバックと送信前のプロンプトを保持したまま、実行中のアプリがその場で更新されます。

## ターミナルランナーをインストールする

[CLI をビルド](/exact-docs-ja/docs/start/)した後、macOS または Linux 上で Exact リポジトリのチェックアウトからターミナルランナーを一度インストールします。

```sh
cargo install --locked --path host/tui-stub
```

これにより、`exact tui` が実行する `exact-tui-build` と、アプリをパッケージ化する先のランナーである `exact-tui-stub` がインストールされます。`exact` と `exact-tui-build` の両方が `PATH` に含まれていること（または `EXACT_TUI_BUILD` を設定していること）を確認してください。

## ハーネスを実行する

`host/tui-stub/examples/tui-live-harness` をチェックアウトの外にコピーしてから、そのコピーから実行します。

```sh
exact tui dev --mode inline terminal.contract app.ts
```

`--mode inline` を指定すると、プロンプトの下にアプリを描画し、その出力をターミナルのスクロールバックに残します。指定しない場合、アプリはターミナル全体を占有します。ハーネスのコマンドは実行元のディレクトリにある `terminal.contract` と `app.ts` を編集するため、コピーから実行する必要があります。

代わりに単一の実行ファイルを書き出すには、`exact tui build` を実行します。

```sh
exact tui build --mode inline terminal.contract app.ts -o harness
./harness
```

## リロードを試す

ハーネスの実行中に `terminal.contract` のバナーテキストを変更して保存すると、トランスクリプトを保持したまま画面が更新されます。`app.ts` を変更すると、同じ TypeScript エンジン内で新しいコードが実行されます。トランスクリプトとターンカウンターが維持されるのは、コードがそれらを `tui.hot.state("harness", ...)` で保持し、`tui.hot.dispose(...)` が古いコードのタイマーを停止するためです。

プロンプトでコマンドを入力して Enter キーを押します。

| コマンド | 動作内容 |
| --- | --- |
| `/help` | コマンドの一覧を表示します |
| `/theme amber` | `terminal.contract` の色（`cyan`、`amber`、`emerald`、`rose`、または `next`）を書き換えてリロードします |
| `/title <text>` | `terminal.contract` のヘッダータイトルを書き換えます |
| `/bump-ts` | `app.ts` の `AGENT_VERSION` を書き換えて TypeScript をリロードします |
| `/stream <text>` | ストリーミング返信を開始し、途中でリロードを試せるようにします |
| `/pause`、`/apply`、`/resume` | `/pause` は編集を保留し、`/apply`（または `Ctrl+Alt+R`）はステージされた編集を適用し、`/resume` は自動リロードを再び有効にします |
| `/overlay <auto\|errors-only\|off>` | ホストが描画するリロードインジケーターを選択します。`Ctrl+Alt+D` で診断（diagnostic）を表示します |
| `/rollback` | 保存されている直近 8 個の中から、直前の正常動作バージョンに戻します。`Ctrl+Alt+Z` も同様です |
| `/break-ts` | 意図的に `app.ts` を壊します。最初の 500 ms 以内に失敗するバージョンは最後の正常なバージョンへロールバックされ、エラーが表示されます |
| `/quit` | 終了します |

`exact tui dev` は `--overlay auto|errors-only|off` および自動リロードをオフにして起動する `--reload manual` も受け付けます。
