---
title: "最初の Exact アプリを実行する"
description: "exact コマンドをインストールし、Hello からアプリを作成して、お使いのコンピューターでビルド可能な各プラットフォーム上で実行します。"
---
[Hello サンプル](https://github.com/expo/exact/tree/main/apps/hello)は 1 行のテキストを表示します。まず Web でセットアップを確認してから、別のプラットフォームを試してください。Web 上の Hello ではプラットフォームツールと TypeScript ツールを省略できます。

すでに Exact 2 を使用している場合は、そのチェックアウトをそのまま残し、[別のディレクトリで始めてください](/exact-docs-ja/docs/migrate/)。

## Exact のインストール

Exact はソースからビルドします。[Git](https://git-scm.com)、[rustup](https://rustup.rs/)、および [package.json](https://github.com/expo/exact/blob/main/package.json) に記載されたバージョンの [Bun](https://bun.com/) をインストールしてください。C コンパイラとリンカーも必要です。Windows では [C++ ビルドツール](/exact-docs-ja/docs/platforms/windows/#install-the-tools)をインストールし、Git Bash でシェルコマンドを実行してください。

### ソースの取得

リポジトリをクローンし、`exact` コマンドをインストールします。

```sh
git clone https://github.com/expo/exact.git
cd exact
bun install --frozen-lockfile
cargo install --locked --path cli
exact setup
```

最初の `cargo` コマンドを実行すると、`rustup` が [rust-toolchain.toml](https://github.com/expo/exact/blob/main/rust-toolchain.toml) で固定された Rust のバージョンを取得します。インストールには数分かかり、`exact` は Cargo の `bin` ディレクトリ（`rustup` によって `PATH` に追加されます）に配置されます。`exact` はアプリのビルドにそのソースを使用するため、クローンは保持してください。更新するには、クローン内で `git pull` を実行し、`bun install` と `cargo install` コマンドを再度実行します。

`exact setup` はこのコンピューター上の主要なビルドツールの有無を確認します。Xcode と Android SDK が入った Mac では、プラットフォーム一覧は次のようになります。

```text
setup (aarch64-apple-darwin)
  web ready (local-no-platform-sdk)
  ios ready (local-xcode)
  macos ready (local-xcode)
  linux unavailable — Linux alpha builds require a Linux x86-64 machine with GTK 4
  android ready (local-android-sdk)
```

一部のガイドでは、インストール済みコマンドの代わりにクローンから `target/debug/exact` を実行します。`cargo build --locked -p exact-cli --bin exact` でそのバイナリをビルドできます。

## プラットフォームツールのインストール

Web の場合は、このまま[アプリを作成](/exact-docs-ja/docs/start/#create-an-app)してください。その他のプラットフォームについては、対象ターゲットのガイドに従ってください。

| プラットフォーム | ビルド環境 | ツール |
| --- | --- | --- |
| [Web](/exact-docs-ja/docs/start-site/) | 任意のコンピューター | 追加ツール不要 |
| [iOS](/exact-docs-ja/docs/platforms/ios/) | Apple シリコン搭載の Mac | Xcode と Rust ターゲット `aarch64-apple-ios-sim` |
| [macOS](/exact-docs-ja/docs/platforms/macos/) | Apple シリコン搭載の Mac | Xcode |
| [Android](/exact-docs-ja/docs/platforms/android/) | Mac または Linux コンピューター | JDK 17 以降、Android SDK と NDK、Kotlin、および Rust ターゲット `aarch64-linux-android` |
| [Linux](/exact-docs-ja/docs/platforms/linux/) | Linux x86-64 | GTK 4.14 開発用ファイル、およびクローンからの Linux プレゼンター |
| [Windows](/exact-docs-ja/docs/platforms/windows/) | Windows x64 | Visual Studio C++ ビルドツール、およびクローンからの `contract` と `exact-windows` |
| [ターミナル](/exact-docs-ja/docs/platforms/terminal/) | Mac または Linux コンピューター | クローンからの `exact-tui-build` と `exact-tui-stub` |

クローンから、使用する予定のプラットフォーム向けに Rust ターゲットを追加します。iOS シミュレーターと Android の両方のターゲットを追加するには、次のコマンドを実行してください。

```sh
rustup target add aarch64-apple-ios-sim aarch64-linux-android
```

### TypeScript ツール

Hello およびターミナルアプリではこの手順をスキップしてください。macOS、Linux、Android、またはスタンドアロンの iOS ビルドで `app.ts` を使用する場合は、esbuild と TypeScript コンパイラをインストールします。Android ではクローンからの `exact-ts-build` も必要です。

- Web ではこれらのツールがなくても `./text` のような通常の相対インポートをビルドできますが、`web.ts-check-skipped` が報告されます。`app.ts` からアプリ所有の `local/*` モジュールをインポートしたり、[信頼できるブラウザソース](/exact-docs-ja/docs/learn/data-on-the-web/#trusted-browser-sources)をバンドルしたりするには、これらのツールが必要です。
- `exact test` は単一ファイルの `app.ts` であればツールなしで実行できます。他のファイルをインポートするテストを行う場合はインストールしてください。

これらのコマンドをクローンから実行します。`platform` は Apple シリコンでは `darwin-arm64`、Linux x86-64 では `linux-x64` に設定してください。最後のコマンドは Android 専用です。

```sh
platform=darwin-arm64
tools="${XDG_CACHE_HOME:-$HOME/.cache}/exact/ts-tools"
root="$tools/esbuild-0.28.2-tsc-7.0.2"
mkdir -p "$root"
echo '{}' > "$root/package.json"
bun add --cwd "$root" --exact "@esbuild/$platform@0.28.2" "@typescript/typescript-$platform@7.0.2"
cp -R "$root/node_modules/@esbuild/$platform/bin" "$root/bin"
cp -R "$root/node_modules/@typescript/typescript-$platform/lib" "$root/lib"
cargo install --locked --path js/ts-build --root "$tools"
```

`exact` はキャッシュ内のツールを検出します。これを利用するため、`EXACT_TS_TOOLS_DIR` は未設定のままにしてください。`exact-ts-build` に関する Cargo の `PATH` の警告は無視してかまいません。クローンを更新した後は再インストールしてください。`exact check macos` または `exact check linux` で `contract-ts-tools-missing` が報告された場合は、インストール状況と[ツールの検索パス](/exact-docs-ja/docs/learn/typescript/#check-your-code)を確認してください。

## アプリの作成

クローンから Hello の 2 つのファイルを新しいディレクトリにコピーします。

```sh
mkdir ../my-app
cp apps/hello/app.json apps/hello/app.contract ../my-app
cd ../my-app
```

`app.json` で、`Hello` をアプリの名前に、`com.exact.hello` をご自身が所有する識別子（`com.example.myapp` など）に置き換えます。[アプリマニフェスト](/exact-docs-ja/docs/reference/app-json/identity-and-install/)により、各ストアで異なる識別子を使用する場合でも 1 つの `app.id` を維持できます。次の表は、アプリの成長に合わせて追加できるファイルの一覧です。

| ファイル | 内容 |
| --- | --- |
| `app.json` | アプリの名前と識別子、および `host` 配下の各プラットフォーム向け設定です。必須。 |
| `app.contract` | [Contract](/exact-docs-ja/docs/learn/contract-for-humans/) で記述されたアプリのビュー、状態（state）、ルート、アクションです。必須。 |
| `app.ts` | アプリのリソースが呼び出す [TypeScript 関数](/exact-docs-ja/docs/learn/typescript/)です。 |
| `app.forma` | スタイルが参照する色や長さのデザイントークンです。 |
| `app.test.contract` | `exact test` が実行するテストです。 |
| `terminal.contract` | 文字セル単位でサイズを指定する[ターミナル](/exact-docs-ja/docs/platforms/terminal/)アプリのビューです。 |

### Hello のビルド

`my-app` で、Hello の静的コピーをビルドします。

```sh
exact --static-web build . --out hello-site
```

ブラウザで `hello-site/index.html` を開きます。**Hello world** と表示されるはずです。静的ビルドを実行するたびに新しい出力ディレクトリを指定してください。

## アプリの実行

アプリのディレクトリで `exact dev` を実行します。アプリをビルドして `http://127.0.0.1:8765` などのローカルアドレスで Web ビルドを配信し、変更を保存するたびに再ビルドします。そのアドレスを開くと **Hello world** が表示されます。実行中にキーを押すと、別のプラットフォームでアプリを開けます。

| キー | アクション |
| --- | --- |
| `w` | Web ビルドをブラウザで開きます。 |
| `i` | アプリをビルドして iOS シミュレーターで開きます。 |
| `I` | iOS シミュレーターを選択してから、その上でアプリを開きます。 |
| `m` | ネイティブ macOS アプリをビルドして開きます。 |
| `r` | 今すぐ再ビルドします。 |
| `l` | iOS シミュレーターのログを表示または非表示にします。 |
| `?` | キーの一覧を表示します。 |
| `q` | 終了します。 |

特定のプラットフォームで起動するには、プラットフォーム名を指定します。ブラウザでは `exact dev web`、iOS シミュレーターでは `exact dev ios` を使用します。ネイティブのデスクトップウィンドウを開くには `exact dev macos` または `exact dev linux` を使用します。Android、Windows、ターミナルについては、それぞれのガイドに独自のコマンドが記載されています。

## 編集・チェック・テスト

テストから見つけられるように、`app.contract` 内の挨拶テキストにテスト ID を指定します。

```contract
component Hello:
  view:
    text "Hello world" testId="greeting"
```

次に、同じ場所に `app.test.contract` を追加します。

```contract
test "Hello greets the world":
  expect text "greeting" == "Hello world"
```

別のターミナルを開き、アプリのディレクトリで次のコマンドを実行します。デバイス、シミュレーター、プラットフォーム SDK は不要です。最後の 2 つのコマンドには macOS または Linux が必要です。

```sh
exact check
exact check ios
exact fmt
exact test
exact verify
```

- `exact check` は `app.contract` とそのインポート内の構文エラーおよび型エラーを報告します。`type-unknown-name` などのエラー ID は、[コンパイラ診断（diagnostic）リファレンス](/exact-docs-ja/docs/reference/compiler-diagnostics/)で確認できます。`exact check android` のようにプラットフォーム名を渡すと、[未サポートの機能](/exact-docs-ja/docs/platforms/#check-a-platform-without-its-tools)を検出できます。
- `exact fmt` は `app.contract` をフォーマットします。別のファイルをフォーマットする場合はファイル名を、書き込まずにチェックのみ報告する場合は `--check` を渡してください。
- `exact test` は `app.test.contract` 内の各テストを新しいセッションで実行し、`1 tests, 0 failed` と出力します。
- `exact verify` はアプリの状態（state）を探索し、実行時エラー、到達不可能なルート、名前のないコントロール、同じ状態（state）を再開できない URL、順不同で応答されるリクエストがないかを確認します。

### メッセージの変更

`app.contract` で `Hello world` を `Hello Exact` に変更します。`exact dev` が出力したアドレスをブラウザで開き、新しい挨拶を確認してください。再度 `exact test` を実行して不一致を確認したら、`app.test.contract` の期待するテキストを更新してテストを再実行します。

## プラットフォーム向けビルド

`exact dev` は開発ビルドを実行します。共有やインストールが可能な成果物を作成するには、特定のプラットフォーム向けにビルドしてください。

| プラットフォーム | コマンド | 出力 |
| --- | --- | --- |
| Web | `exact --static-web build . --out dist` | `dist` 内の静的サイト（[配信とデプロイ](/exact-docs-ja/docs/start-site/#serve-and-deploy)が可能） |
| iOS | `exact build ios --sdk simulator --host-pack ../ios-host-simulator` | `.exact/build/ios/simulator/` 内のアプリバンドル（[iOS ホストをビルド](/exact-docs-ja/docs/platforms/ios/#build-the-app)した後） |
| macOS | `exact build macos` | `.exact/build/macos/` 内のアプリバンドル |
| Android | `exact build android --profile app-drop` | `.exact/build/android/app.apk`（`adb install -r` でインストール） |
| Linux | `exact build linux` | `target/exact-linux/build/` 内の実行ファイル（`--release` で Debian パッケージも生成） |
| Windows | `contract build app.contract --target windows -o app.plan` | `exact-windows` が開くプラン |
| ターミナル | `exact tui build terminal.contract app.ts -o my-app` | 1 つの実行ファイル（[ターミナルビューとデータ関数を作成](/exact-docs-ja/docs/platforms/terminal/#write-a-terminal-app)した後） |

リリースビルドについては、[iOS](/exact-docs-ja/docs/platforms/ios/)、[Android](/exact-docs-ja/docs/platforms/android/)、[macOS](/exact-docs-ja/docs/platforms/macos/)、[Linux](/exact-docs-ja/docs/platforms/linux/) の各ガイドで説明しています。

ビルドオプションを確認するには、[コマンドリファレンス](/exact-docs-ja/docs/reference/cli/)を参照するか `exact help build` を実行してください。

## 次のステップ

- [Contract を学ぶ: ヒューマン向けガイド](/exact-docs-ja/docs/learn/contract-for-humans/)
- [ウェブサイトを構築する](/exact-docs-ja/docs/start-site/)
- [プラットフォームを選択する](/exact-docs-ja/docs/platforms/)
- [Notes アプリを見る](/exact-docs-ja/docs/examples/notes/)
