---
title: "Stocktake"
description: "カメラや商品コードを使って在庫をカウントする在庫管理アプリを実行します。"
---
Stocktake は 1 台のデバイスで商品をカウントします。ラベルをスキャンするか、商品コードを入力してください。コードには 1〜48 文字の ASCII 英数字、ドット、アンダースコア、またはダッシュを含めることができます。数量を修正するには **+** と **−** を使用します。最後の減算を行うと、その項目は **All counts** から削除されます。アプリはカウントをローカルに保持し、カメラ画像は保存しません。

## サンプルを実行する

このディレクトリをチェックアウトの外にコピーし、コピー先で作業してください。サンプルのプラットフォームビルダーを含むツールチェーンリリースを固定します。各 `apple/` ディレクトリ内の Swift ファイルは iOS および macOS 向けにコンパイルされます。

```sh
exact build ios --sdk simulator
exact build macos --release
exact build ios --profile app-drop --unsigned
```

Web の場合は、`bun install --ignore-scripts --frozen-lockfile` と `exact build web` を実行します。カメラにアクセスするには、結果を HTTPS または localhost 経由で配信してください。

Linux の場合は、GTK 4 を備えた Linux x86-64 マシンで `exact build linux` を実行します。Debian パッケージを作成するには `--release` を追加してください。Stocktake にはカメラプロバイダーがあるため、パッケージは `xdg-desktop-portal` と、GStreamer の PipeWire、base、good、bad プラグインに依存します。

Android の場合、両方のプロバイダーが同じ ZXing Core 3.5.3 バイナリを使用します。一度取得し、2 つのプロバイダーディレクトリにコピーする前にダイジェストを検証してください。

```sh
(
  set -eu
  jar=$(mktemp)
  trap 'rm -f "$jar"' EXIT
  curl -fsSL https://repo.maven.apache.org/maven2/com/google/zxing/core/3.5.3/core-3.5.3.jar -o "$jar"
  test "$(shasum -a 256 "$jar" | cut -d ' ' -f1)" = 8d8064c1636fdaef7189dd9055c7d59950a8940a12f2293956446ec3c109fd82
  for provider in labels camera; do
    cp "$jar" "modules/$provider/android/core-3.5.3.jar"
  done
  exact build android --profile app-drop
)
```

AppDrop ビルドは、デバイス用 IPA とテスト署名済み APK をディスク上に残します。プレビューを共有する準備ができたら、コマンドで表示されたファイルをアップロードしてください。

## プロバイダーを確認する

2 つの画面で Stocktake を開きます。一方の画面にサンプルラベルを表示したままにします。2 つ目の画面でカメラへのアクセスを拒否します。**Try LIME-42** をタップし、カウントが 1 になることを確認します。カメラへのアクセスを許可し、最初の画面にスキャナーを向けます。1 回読み取ると閉じるはずです。2 ユニットになっていることを確認し、コードをコピーして、アプリを再起動してから **All counts** を開きます。保存された行に引き続き 2 ユニットが表示されるはずです。カメラのないシミュレーターでも手動パスを実行できます。

| モジュール | 目的 |
| --- | --- |
| `local/camera` | アクセス権限を要求し、プレビューを所有して、ライブフレームからバーコードを読み取ります。 |
| `local/labels` | カメラを開かずに QR ラベルをレンダリングします。 |
| `local/stock` | ユーザーデフォルト、SharedPreferences、ブラウザストレージ、または Linux 上の `$XDG_DATA_HOME/exact` 配下のファイルにソートされた在庫を保持します。環境変数が未設定の場合、Linux ホストはユーザーのホームディレクトリ内の `.local/share/exact` を使用します。 |
| `local/pasteboard` | パブリックモジュール API とクリップボード書き込みグラント（grant）を使用してラベルを書き込みます。 |

スキャナーは、Apple では Vision、Android では Camera2 サーフェスを備えた ZXing、Web ではブラウザのビデオストリーム、Linux では GStreamer の `zbar` エレメントを備えたカメラポータルを使用します。カウントは現在のインストールまたはブラウザオリジンに対してローカルです。Apple アーカイブの場合は、アプリケーションアイコンとともに `PrivacyInfo.xcprivacy` を [リリースワーカー](/exact-docs-ja/docs/store/) に提供してください。マニフェストはアプリ自身のデフォルトの使用を宣言しています。
