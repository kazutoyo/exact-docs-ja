---
title: "Android 向けの開発とビルド"
description: "Android APK をビルドしてエミュレーターや実機にインストールし、現在の Android 対応状況を確認します。"
---
Exact は 64 ビット Arm スマートフォンおよびエミュレーター向けの APK として Android アプリをビルドします。`exact dev android` はまだありません。Web または iOS で `exact dev` を使ってビューを開発し、`exact check android` で確認したあと、APK を再ビルドして再インストールすることで Android 上で動作を確認してください。

## ツールをインストールする

Mac または Linux コンピューターで [Exact のインストール](/exact-docs-ja/docs/start/#install-exact) に従ったあと、以下をインストールしてください。

- JDK 17 以降。ビルドで見つからない場合は `JAVA_HOME` を設定してください。
- `PATH` 上の `zip` コマンド。
- platform 36 以降、`adb` 用の platform-tools、build-tools 37.0.0、NDK 27.1.12297006 を含む Android SDK。SDK ディレクトリに `ANDROID_HOME` を設定してください。未設定の場合、ビルドは macOS では `$HOME/Library/Android/sdk`、Linux では `$HOME/Android/Sdk` を探索します。
- Kotlin コンパイラ。macOS では Android Studio 内のコンパイラを使用します。それ以外の場合は `kotlinc` を `PATH` に通すか、`KOTLINC` に指定してください。
- ピン留めされた Rust バージョンと一致するように、クローンから追加した Android 用の Rust ターゲット。

```sh
sdkmanager 'platform-tools' 'platforms;android-36' 'build-tools;37.0.0' 'ndk;27.1.12297006'
rustup target add aarch64-linux-android
```

`exact setup --check` を実行すると、SDK プラットフォーム、ビルドツール、NDK、JDK、`zip` を確認できます。クローンからのビルドでは、Cargo とピン留めされた Rust バージョン向けの Android ターゲットも確認します。ツールが不足している場合、セットアップがインストール方法または選択方法を案内します。Kotlin はビルド時に別途確認されます。

`app.ts` を含むアプリでは、`exact-ts-build` を含む [TypeScript ツール](/exact-docs-ja/docs/start/#typescript-tools) も必要です。

## アプリをビルドしてインストールする

エミュレーターを起動するか、USB デバッグを有効にしたスマートフォンを接続してください。アプリディレクトリで次のコマンドを実行します。

```sh
exact check android
exact build android --profile app-drop
adb install -r .exact/build/android/app.apk
```

APK はアプリディレクトリ内の `.exact/build/android/` に出力されます。別の場所に出力するには `--out` を渡してください。ローカルのテスト鍵で署名されるため、手元のスマートフォンやエミュレーターにはインストールできますが配布用ではありません。エミュレーターには 64 ビット Arm システムイメージが必要です。ランチャーからアプリを開くか、`com.example.myapp` をビルドの[パッケージ名](/exact-docs-ja/docs/platforms/android/#app-settings)に置き換えて `adb` で起動してください。

```sh
adb shell am start -n com.example.myapp/exact.android.ExactActivity
```

初回ビルドでは Android ホストをコンパイルするため数分かかります。編集後に再度ビルドしてインストールすると、ホストが再利用されるため数秒で完了します。

## アプリ設定

- 既存のパッケージ名を使うには `host.android.applicationId` を設定してください。デフォルトは `app.id` のハイフンをアンダースコアに置き換えた値です。`app.name` はアイコンの下に表示されるラベルになります。
- アプリには Android 10（API レベル 29）以降が必要です。ゲームワールドを含むアプリでは Android 13（API レベル 33）以降が必要です。ターゲット API レベルは 36 です。
- すべてのアプリがネットワークを使用できます。その他の権限はアプリが使用するパッケージに由来し、[アクセスを要求する](/exact-docs-ja/docs/modules/#ask-for-access) で説明しているように `app.json` の `android.permissions` で承認します。
- ローカルビルドにはアプリアイコンとバージョン名が含まれません。[モバイルパッケージのエクスポート](/exact-docs-ja/docs/store/) を実行すると、`--icon`、`--version`、`--build-number` から両方が追加されます。

## Android で表示されるもの

Exact は Android アプリの大部分（ボックス、テキスト、ボタン、リスト、画像、ベクターグラフィックス）を 1 つのキャンバス上に自前で描画します。以下には Android 自身のビューとサービスを使用します。

- テキストフィールド
- アラート、アクションシート、およびシートやポップオーバーを保持するウィンドウ
- フォトピッカーなど、パッケージが開くピッカー
- Web ビューと動画
- ジェスチャーに対する触覚フィードバック、予測型「戻る」、ダイナミックカラー、スクロールの物理挙動

チェックボックス、スイッチ、ラジオボタン、スライダー、セレクト、日付・時刻入力、プログレスバーはまだ Android に表示されず、`exact check android` でも報告されません。次に Android でどのコントロールを描画するかは、実機スマートフォンでの計測に基づいて決定されます。

## 既知の制限

他のプラットフォームでは受け付けられる以下の項目は、`exact check android` で拒否されます。

- 要素 ID を指定した `scrollIntoView`。
- `input type="file"`: Android にはまだ対応するドキュメントピッカーがありません。
- 状態（state）に応じて角度が変化する `rotate`、z 軸以外の回転、または子要素を持つ要素への配置。子要素を持たない描画リーフ（`view`、`text`、`image`、または `button`）上でリテラルの z 軸角度を使用してください。
- コンテナまたはコントロールへの `layout-transition`: Android がレイアウト移動をアニメーションするのは、子要素を持たない描画リーフのみです。
- `app.json` でクリップボード書き込みアクセスが許可されていない場合の `copyText`。
- 状態（state）に応じて `d` が変化する SVG の `path`。代わりに fill、stroke、または color をバインドしてください。

`image` はラスターファイルのみをデコードします。PNG を指定するか、インラインの `svg` で画像を描画してください。

Google Play でリリースするには、[モバイルパッケージのエクスポート](/exact-docs-ja/docs/store/#export-for-play) に従ってください。
