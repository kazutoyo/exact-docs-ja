---
title: "iOS 向けの開発とビルド"
description: "iOS シミュレーターでライブリロードを使ってアプリを実行し、バンドル ID と最小対応 iOS バージョンを設定します。"
---
Exact は iPhone および iPad 向けのネイティブ UIKit アプリをビルドします。`exact dev ios` は編集しながら iOS Simulator でアプリを実行し、`exact build ios` はアプリバンドルを出力します。

## ツールをインストールする

Apple シリコン搭載の Mac で [Exact のインストール](/exact-docs-ja/docs/start/#install-exact) に従ったあと、iOS Simulator ランタイムを含む Xcode をインストールしてください。ピン留めされた Rust バージョンと一致するように、クローンから Simulator 用の Rust ターゲットを追加してください。

```sh
rustup target add aarch64-apple-ios-sim
```

`exact setup` は `/Applications/Xcode.app` を見つけると `ios ready` を報告します。Simulator ランタイムまでは確認しません。利用可能なシミュレーターを確認するには `xcrun simctl list devices available` を実行してください。

## Simulator でアプリを実行する

```sh
exact dev ios
```

初回実行では Simulator ホストをコンパイルするため数分かかることがあります。2 回目以降の実行ではそれが再利用されます。その後 `exact dev ios` は Simulator を起動し、アプリをインストールして開き、保存による変更のたびに再起動します。また、`exact dev` と同様にローカルアドレスで Web ビルドも配信します。

実行中に `I` を押すと別の Simulator を選択し、`l` でアプリのログを表示し、`w` で Web ビルドを開き、`q` で終了します。選択した Simulator はアプリディレクトリ内の `.exact/simulator` に保存されます。

開発用ホストは、ビルド済みアプリでできることすべてを実行できるわけではありません。対話型 Simulator ホストがリンクしていない機能（たとえば以下の機能）に対して、`exact dev ios` は `dev.refused` で停止します。

- HTTP データソース: `The interactive iOS simulator host cannot send requests for HTTP source`。
- `app.ts`: アプリのソースが `need a data carrier`（データキャリアが必要）、または対話型 iOS モードがまだアプリソースキャリアをホストしていない旨のメッセージが表示されます。
- アプリ所有の Swift ファイル: `prebuilt iOS development host cannot load app-owned Swift`。
- ジェスチャー、`wakelock`、`scroll-start="end"`、コレクション、または宣言されたゲームワールド。

HTTP データソースや `app.ts` を使う場合は、クローンからスタンドアロンの Simulator アプリをビルドしてください。アプリが `app.ts` を使う場合は、先に [TypeScript ツール](/exact-docs-ja/docs/start/#typescript-tools) をインストールしてください。

```sh
cargo run --locked -p exact-apple-tool -- build simulator --app ../my-app/app.contract development
```

## アプリ設定

`app.json` でアプリの識別子と iOS 設定を指定します。

| キー | 設定内容 | デフォルト |
| --- | --- | --- |
| `app.id` | コンパイル済みプラン内の識別子 | 必須 |
| `host.ios.bundleId` | ビルドと署名用のバンドル識別子 | `app.id` |
| `short_name`、次に `name` | アイコンの下に表示される名前 | アプリ名 |
| `app.version` | バージョン | `1.0.0` |
| `host.ios.buildNumber`、次に `app.buildNumber` | ビルド番号 | `1` |
| `host.ios.minimumOS` | アプリがサポートする最古の iOS バージョン | `17.0` |
| `host.ios.deviceFamily` | `iphone`、`ipad` または両方の配列（例: `["iphone"]`） | `["iphone", "ipad"]` |

ビルドでは、コンパイル済みの Contract プランとホスト API からアプリのプライバシーマニフェスト（`PrivacyInfo.xcprivacy`）を導出します。生の `host.ios.infoPlist` および `host.ios.entitlements` 辞書は拒否されます。アプリは代わりにグラント（grant）と[パッケージ](/exact-docs-ja/docs/modules/#ask-for-access)を通じてアクセスを要求します。

## アプリをビルドする

`exact build ios` は、ビルド済みの iOS ホストにアプリをスタンプします。クローンから Exact をインストールした場合は、そのクローンからホストをビルドして `--host-pack` で渡してください。ホストはクローンのコミットに対応しているため、クローンを更新したあとは再度ビルドしてください。アプリディレクトリの隣に Simulator ホストを配置するには、クローン内で次のコマンドを実行します。

```sh
cargo run --locked --release -p exact-apple-tool -- pack-dev-sim ../ios-host-simulator
```

ホストの準備ができたら、アプリディレクトリに移動します。アプリをホストにスタンプし、起動中の Simulator にインストールします。

```sh
exact build ios --sdk simulator --host-pack ../ios-host-simulator
xcrun simctl install booted .exact/build/ios/simulator/MyApp.app
xcrun simctl launch booted com.example.myapp
```

`MyApp.app` はビルドが出力するバンドル名に、`com.example.myapp` はバンドル識別子（`host.ios.bundleId`、またはデフォルトでは `app.id`）に置き換えてください。ビルド済み Simulator ホストは HTTP リクエストを送信できません。HTTP データソースを使用する場合は、[スタンドアロンの Simulator アプリをビルド](/exact-docs-ja/docs/platforms/ios/#run-the-app-in-the-simulator)してください。

実機プレビュー用アーカイブ（`.ipa`）を作成するには、Xcode が入った Mac 上のクローンから始めます。実機用ホストをパックしてから、[Hello から作成した](/exact-docs-ja/docs/start/#create-an-app)アプリディレクトリに切り替えます。

```sh
rustup target add aarch64-apple-ios
cargo run --locked --release -p exact-apple-tool -- pack-dev-device ../ios-host-device
cd ../my-app
exact build ios --profile app-drop --unsigned --host-pack ../ios-host-device
```

これにより、スタンプ済みの実機バンドルと `<AppName>.ipa` が `.exact/build/ios/device/` に書き出されます。`--profile app-drop` は実機（デフォルトの `--sdk device`）を対象としており、`--sdk simulator` と併用すると拒否されます。ビルドせずにプレビューのサポート状況とブロッカーを確認するには、`exact build ios --profile app-drop --plan --json` を実行してください。

[iPhone 向けの開発ビルドに署名する](/exact-docs-ja/docs/modules/#sign-a-development-build-for-your-iphone)には、`--profile app-drop --unsigned` を `--sign-identity <fingerprint> --provisioning-profile <path>` に置き換えてください。署名済みのコピーは `.exact/build/ios/device-signed/` に出力されます。iPhone 実機での検証は保留中です。外部署名ツールを使う場合は `--unsigned` のままにしてください。

ビルド済みホストはすべてのアプリを受け入れられるわけではありません。`app.ts`、カスタム Swift ファイル、コレクション、キャンバスワールド、ジェスチャー、`wakelock`、`copyText`、`delivery.json` などの機能にはネイティブビルドが必要です。スタンプが拒否されると、`exact build ios` は `build.stamp-refused` で停止してブロッカーを列挙します。事前に確認するには `exact build ios --plan --json` を実行してください。

スマートフォン、App Store、または EAS Submit 向けにアプリをパッケージ化するには、[モバイルパッケージのエクスポート](/exact-docs-ja/docs/store/#prepare-on-a-mac) に従ってください。

## 折りたたみ端末向けレイアウト

折りたたみ端末やデュアルスクリーン向けレイアウトでは、`exactViewport()` から `devicePosture`、`horizontalViewportSegments`、`verticalViewportSegments` を読み取り、`env(viewport-segment-* x y)` の長さでペインのサイズを指定します。[Duo Lab の例](https://github.com/expo/exact/tree/main/apps/duo-lab) では、iOS、Android、Web 上で左右並びおよび上下スタックのペイン配置を試せます。
