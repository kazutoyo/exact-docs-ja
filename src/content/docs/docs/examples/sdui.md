---
title: "サーバー駆動 UI"
description: "サーバーがストリーミング配信する画面・ウィジェットとサンドボックス化された Web アーティファクトを使った、サーバー駆動 UI のデモを実行します。"
---
サーバー駆動 UI デモ（`apps/sdui-demo`）は、サーバーが画面にインターフェースを表示する 3 つの方法（サーバーが構築する画面、サーバーがストリーミングするインタラクティブなウィジェット、およびサンドボックス化された Web アーティファクト）を示します。Web、iOS Simulator、および Android で動作します。サーバー駆動 UI はオプトインのプレビューであり、サーバー駆動サーフェスを宣言しないアプリには一切リンクされません。

このデモのサーバーはリポジトリルートから `apps/sdui-demo` をビルドするため、Exact リポジトリのチェックアウトから実行します。

## デモで表示される内容

| ルート | 表示内容 |
| --- | --- |
| `/` および `/section/:section` | サーバーが構築し、バイナリの `X3RS` フレームとして送信する画面です。`NoteScratchpad` アイランドは、リフレッシュやセクション変更をまたいで下書きとクリック数を保持します。ボタンはアクション `bump_counter`、`refresh_feed`、および `toggle_unknown` をサーバーに送り返し、アプリが認識しないコンポーネント（`FutureChartV9`）はフォールバックを表示します |
| `/widgets` | JavaScript なしでバイナリの `X3WD` フレームとしてストリーミングされるウィジェットです。30 年間の償却チャートを備えた住宅ローン計算機と、マルチステップクイズが含まれます。ウィジェットは最大 4 KiB のイベントを送信します。Web では、このルートは JSON として配信されるサーバー側でローワリングされた（server-lowered）数式およびパイプライン図もレンダリングします |
| `/artifacts` | 別オリジンで二重振り子を開くプレビューカードです。カードが開くまで Web ビューや iframe は存在せず、アーティファクトのポリシーはネットワーク接続を一切許可しません（`connect-src 'none'`） |

Web および Android では、開いたアーティファクトはビューポートの高さの最大 60% を占めます。iOS では、ミディアムまたはラージのシートで開きます。

アプリはフィードをリモートの `X3RS` ソースとして宣言します。

```contract
source showcaseScreen(section: string) as remote X3RS:
  url "https://sdui-demo.example/api/screen?section={section}"
```

## サーバーを起動する

リポジトリルートから、デモサーバーを起動します。

```sh
cargo run -p exact-sdui-server --example sdui_demo_server
```

Web アプリをビルドし、そのアドレスを出力します。ブラウザで `http://127.0.0.1:8787/` を開いてください。アーティファクトサンドボックスは次のポート `8788` で待機します。ネットワーク上のデバイスからサーバーに到達するには、`--` の後にアドレスとポートを渡します。

```sh
cargo run -p exact-sdui-server --example sdui_demo_server -- --bind 0.0.0.0 --port 8787
```

`exact --static-web build apps/sdui-demo --out dist` でも Web アプリはビルドされますが、そのビルドにはフィード、ウィジェット、およびインタラクティブなアーティファクトサンドボックスは含まれません。デモサーバーのみがそれらのリクエストに応答し、デモクライアントをアタッチします。

## iOS Simulator で実行する

サーバーを実行した状態で、起動中の Simulator 上で iOS アプリをビルドして起動します。

```sh
apps/sdui-demo/ios/run-ios.sh
```

このスクリプトには Apple シリコン搭載 Mac と Xcode、Rust ターゲット `aarch64-apple-ios-sim`、および `python3` が必要です。Simulator を指定するには引数として UDID を渡し、別のサーバーを使用するには `EXACT_SDUI_URL` を設定してください。このスクリプトは、`app.contract` のアプリではなく、サーバー駆動 UI ライブラリを中心とした小さな UIKit アプリをビルドします。

`exact build ios` が、`app.contract` で `X3RS` フレームを要求するか、`remote-surface` または `widget-surface` ノードを宣言する iOS アプリをビルドする場合、サーバー駆動 UI ブリッジと WebKit がリンクされます。どちらも宣言しない iOS アプリは、どちらもリンクしません。

## Android で実行する

サーバーを実行した状態で、Android アプリをビルドして起動します。

```sh
apps/sdui-demo/android/run-android.sh
```

このスクリプトは、`arm64-v8a` 向けに `libsdui_android.so` と署名済みの `SduiDemo.apk` をビルドしてインストールし、`adb reverse` でポート 8787 をフォワードします。Rust ターゲット `aarch64-linux-android`、API 35 の clang を提供する NDK を含む Android SDK（デフォルトでは `$HOME/Library/Android/sdk` の `ANDROID_HOME`）、JDK、`python3`、および `zip` が必要です。別のポートを使用するには `EXACT_SDUI_PORT` を設定してください。iOS スクリプトと同様に、このライブラリを中心とした小さなアプリをビルドします。
