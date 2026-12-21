---
title: "iOS における Core Haptics パターン"
description: "app.json で iOS の触覚（haptic）キューをカスタム AHAP ファイルにバインドし、exact check ios でパターンを検証して、UIKit へ適切にフォールバックします。"
---
iOS の触覚キューを
[Apple Haptic and Audio Pattern（AHAP）](https://developer.apple.com/documentation/corehaptics/representing-haptic-patterns-in-ahap-files)
ファイルにバインドして、タイミング、強度（intensity）、鋭さ（sharpness）、およびオーディオを制御します。カスタム AHAP バインディングは Core Haptics ハードウェアを搭載した iOS デバイスで動作し、バインドされていないキューや非対応ハードウェアでは UIKit フィードバックジェネレーターにフォールバックします。

## `app.json` でキューをバインドする

[harvest.ahap](https://github.com/expo/exact/blob/main/apps/plant-life/haptics/harvest.ahap)
を `app.contract` と同じ階層の `haptics/harvest.ahap` にコピーし、`app.json` の `apple.haptics` 配下にバインドします：

```json
{
  "app": { "name": "Harvest", "id": "org.exact.harvest" },
  "apple": {
    "haptics": { "success": "haptics/harvest.ahap" }
  }
}
```

Contract アクションでキューをトリガーします。アクションが画面を変更しない場合でも、アクションがコミットされると `harvest.ahap` 内の 2 つのパルスが再生されます：

```contract
component App:
  action play:
    haptic("success")
  view:
    button "Play harvest" press=play
```

使用可能なキューのキーは、`selection`、`impact-light`、`impact-medium`、`impact-heavy`、`impact-soft`、`impact-rigid`、`success`、`warning`、`error` です。エイリアス `impact` は `impact-medium` を意味します。どちらかの表記で 1 回だけバインドしてください。同じバインディングが、触覚アクション、プレス時のキュー（`-exact-press-haptic`）、ジェスチャーキュー、およびゲームキューに適用されます。[リジッドスナップ](https://github.com/expo/exact/blob/main/apps/apple-gestures/haptics/snap.ahap) や Plant Life の[強度カーブ付き連続パルス](https://github.com/expo/exact/blob/main/apps/plant-life/haptics/plant.ahap) を参照してください。バインドされたパターンは独自の強度と鋭さを持ちます。代わりに UIKit がインパクトキューを再生する場合は、ゲームの強度が使用されます。

## パターンの形式とファイル

AHAP バージョン 1（`Version: 1.0`）を使用し、`Pattern` 内に少なくとも 1 つの `Event` を含めてください。イベントは重複してもかまいません：

- `HapticContinuous` イベントには、30 秒以下の正の `EventDuration` が必要です。`AudioContinuous` およびループ再生される `AudioCustom`（`EventWaveformLoopEnabled: true`）イベントにも正の再生時間（duration）が必要です。
- これらを `HapticTransient`、`AudioContinuous`、または `AudioCustom` イベントと組み合わせます。`EventParameters` でエンベロープを設定し、`Parameter` で動的な変更をスケジュールし、`ParameterCurve` で非減少の時系列ポイント間を補間します（ポイントの時刻はカーブの `Time` からの相対オフセットです）。再生時に Core Haptics がデバイスのデフォルト値を適用し、値をクランプします。
- `.ahap` パターンとカスタムオーディオファイルは、シンボリックリンクを使わずに `haptics/` 配下に配置してください。`AudioCustom` イベントの `EventWaveformPath` はバンドルルートを起点とします（例：`haptics/audio/chime.caf`）。バインドされた `.ahap` ファイルと、それらが参照する波形ファイルのみがアプリバンドルにステージングされます。

アプリディレクトリから `exact check ios` を実行して、バインディング、AHAP 構造、および `haptics/` パスを検証します。デコード、タイミング、および感触は、対応する iPhone 実機でテストしてください。

## ビルド、アップデート、およびフォールバック

バインディングには、埋め込みプランに触覚アクション、プレス時のキュー（`-exact-press-haptic`）、ジェスチャー、またはゲームワールドを含むアプリ固有のネイティブ iOS ビルドが必要です。埋め込みアプリにこれらのキューソースがない場合は `apple.haptics` を省略してください。互換性のある配信プランは、バイナリのバインディングを再利用できます。触覚アクションを追加する OTA（over-the-air）アップデートでは、インストール済みのホストがそのプランを受け入れたときに UIKit が使用されます（静的リンクされた Core ビルドでは、埋め込みプランがリンクしていないコードをアクションが使用する場合、新しいバイナリが必要になることがあります）。

Exact リポジトリのチェックアウトから、`exact-apple-tool` を使用してサンプルアプリをビルドします：

```sh
cargo run -p exact-apple-tool -- build device core --app plant-life
cargo run -p exact-apple-tool -- build simulator core --app apple-gestures
```

Mac 上でバンドルを確認するには `device` の代わりに `simulator` を使用します（iOS シミュレーターには触覚ハードウェアがありません）。共有の Simulator ホストは触覚アクションとプレス時のキューをサポートしています。ジェスチャー、ドラッグハンドル（`heightDragFor`、`transformDragFor`）、並び替えリスト、および宣言されたゲームワールドにはスタンドアロンビルドが必要です。

バインドされていないキュー、非対応ハードウェア（バインドされたパターンがオーディオを使用する際にオーディオケーパビリティ（capability）が不足している場合を含む）、保留中キューの溢れ（キューに 32 個のキューが待機している状態）、および再生の失敗は、対応する UIKit フィードバックジェネレーターにフォールバックし、無音になることがあります。シーンが非アクティブになると、ホストはアクティブなパターンを停止します。Apple の
[ファイル再生ガイド](https://developer.apple.com/documentation/corehaptics/playing-a-custom-haptic-pattern-from-a-file)
にはさらに多くの例が掲載されています。
