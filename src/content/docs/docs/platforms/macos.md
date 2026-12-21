---
title: "macOS 向けの開発とビルド"
description: "編集中にネイティブの macOS アプリを実行し、その後配布向けにビルド、署名、公証（notarize）を行います。"
---
Exact は Apple シリコン搭載 Mac 向けのネイティブ AppKit アプリをビルドします。`exact dev macos` は編集しながらアプリを実行し、`exact build macos` はアプリバンドルを出力します。

## ツールをインストールする

Apple シリコン搭載の Mac で [Exact のインストール](/exact-docs-ja/docs/start/#install-exact) に従い、Xcode をインストールしてください。`exact setup` は Xcode を見つけると `macos ready` を報告します。`app.ts` を含むアプリでは [TypeScript ツール](/exact-docs-ja/docs/start/#typescript-tools) も必要です。

## アプリの実行

```sh
exact dev macos
```

初回実行では開発用ホストのコンパイルに数分かかる場合があります。Exact は互換性のあるホストをアプリ間で再利用します。前回のビルドで何が再利用されたかを確認するには、アプリディレクトリで `exact why macos/publication` を実行してください。

アプリは専用のウィンドウで開き、保存による変更のたびに再起動します。[アプリを実行する](/exact-docs-ja/docs/start/#run-the-app) のキー操作もここで使えます。`w` を押すと Web ビルドを配信し、`i` を押すと iOS Simulator を追加します。

開発版コピーのデータは、ビルド済みアプリと同じ場所である `$HOME/Library/Application Support/<app.id>` に保存されます。

## ウィンドウとシステムバージョン

`app.json` の `host.macos.window` 配下に `width` と `height` を設定すると、メインウィンドウの初期コンテンツサイズをポイント単位で指定できます。メインウィンドウと名前指定で開くウィンドウは `minWidth` と `minHeight` を共有します。この例では、各ウィンドウはタイトルバーの下に少なくとも 320 × 420 ポイントのコンテンツ領域を確保します。

`host.macos.minimumOS` でアプリがサポートする最古の macOS バージョンを設定します。デフォルトは macOS 14.0 です。

```json
{
  "host": {
    "macos": {
      "minimumOS": "14.0",
      "window": { "width": 402, "height": 700, "minWidth": 320, "minHeight": 420 }
    }
  }
}
```

## アプリをビルドする

```sh
exact build macos
```

ビルドではアドホック署名されたアプリバンドル `.exact/build/macos/<name>.app` が生成され、ビルドを実行した Mac 上で動作します。

アプリを配布するには、Developer ID で署名したリリースビルドを作成して公証（notarize）を行ってください。

```sh
exact build macos --release --profile direct --dmg \
  --sign-identity "Developer ID Application: Example (TEAMID)" \
  --notary-profile example-notary
```

`--release` を付けるとデバッグシンボルの zip が追加されます。`--dmg` を付けるとディスクイメージも書き出されます。`--notary-profile` には、`xcrun notarytool store-credentials` でキーチェーンに保存したプロファイル名を指定します。ビルドはアプリを Apple に提出して待機し、チケットをステープルします。`--dmg`、`--sign-identity`、`--notary-profile` には `--release` が必要です。

## バックグラウンドプローブでコントロールを待機する

ネイティブビューがコールバックのあとにボタンをマウントする場合は、押下する前にその `testId` を待機してください。この例では、`Step` ボタンが表示されるまで最大 2 秒間待機します。

```sh
report=$(mktemp)
.exact/build/macos/Probe.app/Contents/MacOS/Probe \
  --exact-background --exact-probe "$report" --exact-exit-after-probe \
  --exact-script 'press:playtest;wait-for:Step:2000;press:Step'
```

`wait-for:<testId>:<milliseconds>` は `press` と同じ検索方法を使い、対象がマウントされていれば即座に続行します。1 から 5000 までの整数を指定してください。対象名の欠落や無効な期限が指定された場合、待機せずにそのステップが `script.missed` に入ります。

タイムアウトすると、プローブはそのステップを `script.missed` に追加し、対象と経過時間を `script.timeouts` に記録します（例: `[{"test_id":"Step","waited_ms":2000}]`）。残りのステップは引き続き実行されます。最終的な状態はレポートで確認してください。通常の `press` は 1 回だけ試行します。ボタンがマウントされていても無効になっている場合、プローブは拒否された押下を `script.missed` に記録します。固定の `wait:250` は常に 250 ミリ秒フルで待機します。

ステップを失敗（miss）したあとでもアプリは正常終了することがあります。この 3 ステップのスクリプトでは、3 つのステップがすべて実行されたこと、欠落が 0 件であること、そして **Step** を押してラベルが **Resume** に変わったことを確認してください。

```sh
REPORT="$report" bun -e '
  const { script, texts } = await Bun.file(Bun.env.REPORT).json();
  if (script.steps !== 3 || script.missed.length || !texts.includes("Resume")) {
    console.error({ script, texts });
    process.exit(1);
  }
'
```

## 既知の制限

- Apple シリコン搭載 Mac のみ対応です。Intel 向けビルドはありません。
- キーフレームアニメーションは、固定のタイミング選択肢で `opacity`、`translate`、および z 軸周りの回転（`rotate`）をサポートします。`exact check macos` は `scale` などの他のトラックを拒否します。
- プルツーリフレッシュ（`refresh=` / `refreshing=`）や触覚的な押下フィードバック（`-exact-press-opacity`、または `:active` の scale・opacity・background）は `exact check macos` により拒否されます。
- 未対応の `input` タイプ、提示セット外の AppKit ロール、および非平面（x/y）回転も `exact check macos` により拒否されます。
