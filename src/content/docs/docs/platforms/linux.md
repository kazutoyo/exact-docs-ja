---
title: "Linux 向けの開発とビルド"
description: "Linux アルファ版に対してアプリをチェックし、GTK 4 ウィンドウで実行して Debian 向けにパッケージ化します。"
---
Linux ホストはアルファ版です。x86-64 上の Linux 専用で、Wayland または X11 上の GTK 4 ウィンドウにアプリを表示します。任意のコンピューターで Linux 向けのチェックを行ったあと、Linux 上で実行およびビルドしてください。

## Linux 向けにアプリをチェックする

`exact check linux` はどのコンピューターでも動作し、アルファ版で表示できない項目を報告します。

```sh
exact check linux
```

たとえば、キーフレームアニメーションでは次のメッセージが出力されます。

```text
Linux alpha supports static controls without tools, embedded surfaces, sounds or animations
```

Linux では `looks` 宣言とラジオボタンも拒否されます。以下のプレゼンターは、テキストフィールド、ボタン、プログレスバー、セレクト、チェックボックス、スイッチ、スライダー、および日付・時刻・ファイル入力をサポートしています。例については [フォームとイベント](/exact-docs-ja/docs/learn/interactions/) を参照してください。

## ツールをインストールする

Linux x86-64 上で、C コンパイラ、`pkg-config`、および GTK 4.14 以降の開発用ファイルをインストールしてください。Ubuntu 24.04 では次のコマンドを実行します。

```sh
sudo apt install build-essential pkg-config libgtk-4-dev
```

[Exact のインストール](/exact-docs-ja/docs/start/#install-exact) に従ってください。`exact` コマンドは自身の配置先と同じ場所から、プレゼンターと呼ばれる GTK プログラムを探します。クローンからコアプレゼンターをインストールしてください。

```sh
cargo install --locked --path host/linux --features local,sends,commands,script --bins
```

その後 `exact setup` は `linux ready` を報告します。それまでは `linux unavailable` を報告し、`exact-linux-desktop` など不足しているプレゼンターの名前を示します。Linux x86-64 以外のコンピューターでは、Linux ビルドには Linux x86-64 環境が必要である旨を報告します。コレクションやアカウントなどのオプションの Linux ケーパビリティ（capability）を使用するアプリでは、[host/linux/Cargo.toml](https://github.com/expo/exact/blob/main/host/linux/Cargo.toml) の対応する Cargo フィーチャーが必要です。

`app.ts` を含むアプリでは [TypeScript ツール](/exact-docs-ja/docs/start/#typescript-tools) も必要です。

## アプリを実行およびビルドする

```sh
exact dev linux
exact build linux
```

`exact dev linux` はアプリを開き、有効な変更のたびに再起動します。`exact build linux` はカレントディレクトリ配下の `target/exact-linux/build/` にアプリを書き出し、実行コマンドを表示します。そこには `app` という名前の実行ファイルと、その隣にアプリの `app.exact` が配置されます。

`--release` を追加すると、基本依存関係として `libgtk-4-1` 4.14 以降および `libc6` 2.39 以降を持つ Debian パッケージ `<app.id>_<version>_amd64.deb` も生成されます（シンボル、カメラ、アカウント、Vulkan、アップデートなどのオプション機能を使うと追加パッケージが加わります）。`.deb` のバージョンを設定するにはドット区切りの数値バージョンを `--version` に渡してください。`--build-number` も `--release` が必要であり、アプリが `exactDelivery.buildNumber` を読み取る場合にのみ受け付けられます。

ビルドまたはインストールされたアプリは、`$XDG_DATA_HOME`（未設定の場合は `$HOME/.local/share`）配下の `exact/apps/<app.id>` にデータを保持します。`exact dev linux` は別のディレクトリ `exact/dev/<app.id>` を使用します。

## 署名付きアップデート

リリース担当者の [`delivery.json`](/exact-docs-ja/docs/updates/#opt-a-build-into-signed-updates) をアプリディレクトリに配置してください。初回ビルドでは、`domain` を `app.id` に一致させ、`target` を `"linux"` に設定し、`embedded_bundle_id` は省略してください。ランタイム ABI 1、現在のプラン形式、スキーマバージョン 1、および空のグラント（grant）とリンク済みケーパビリティ（capability）を使用します。

通常の GTK アプリでは、`exact` の隣にアップデートプレゼンターをインストールするために、クローンからこのコマンドを実行してください。プレゼンターは次回起動時アップデートであっても `signed-live` と `signed-network` を必要とします。これらにより `signed-updates` が自動的に有効になります。

```sh
cargo install --locked --path host/linux --bin exact-linux-updates --features signed-live,signed-network
```

`app.json` の `host.linux.updates` でいずれかのモードを選択します。`nextLaunch` モードでは、検証済みアップデートは次回のアプリ起動時に適用されます。

```json
{
  "host": {
    "linux": {
      "updates": { "mode": "nextLaunch" }
    }
  }
}
```

`live` モードでは、アプリは `deliveryCheck()` でアップデートを確認し、`deliveryActivate()` で開いているウィンドウのまま新しいバージョンへ切り替えられます。この設定は、ルート状態（state）を持たない [`exactDelivery()` の例](/exact-docs-ja/docs/builtins/#read-the-apps-release) で動作します。

```json
{
  "host": {
    "linux": {
      "buildNumber": "1",
      "updates": {
        "mode": "live",
        "slots": {}
      }
    }
  }
}
```

ライブアップデート間で状態（state）を引き継ぐには、`"slots": { "filter": "filter.v1" }` のように、引き継ぎ可能な各ルート `state` 名を一意で空白を含まない最大 128 UTF-8 バイトの ID にマッピングしてください。値が同じ意味を持つ間は、その ID を変更せず安定させてください。

Linux のアップデートではコレクション、`app.ts`、`app.ibc` が除外されます。通常の GTK アプリは Rust クエリワーカーを持たない自己完結型の Contract アプリである必要があります。ライブモードでは `exactDelivery()` が必須であり、必要に応じて `exactViewport()` の読み取りが可能です。許可されるコマンドは `deliveryCheck()`、`deliveryActivate()`、`setScheme(mode)` です。Linux 描画アプリは独自のプレゼンターをビルドし、ライブモードでは `"slots": {}` を維持し、`reload()` を呼び出すこともできます。

任意のコンピューターで `exact check linux` を実行します。GTK 4 を備えた Linux x86-64 上で、`exact build linux --release --plan --json` を使ってプランを検査し、次に `exact build linux --release` を実行してください。[アップデートの組を確認およびステージングする](/exact-docs-ja/docs/updates/#check-one-pair-of-updates) ために、ビルドが出力した `delivery.json` のコピーを保存してください。これにより、インストール済みのプレゼンターと組み込みアプリが識別されます。
