---
title: "アプリのビルドとモバイル更新の確認"
description: "アプリをチェックし、リリースプランを検査して、署名付きモバイル更新をステージングします。"
---
これらのコマンドはアプリディレクトリで実行してください。セットアップではホストの前提条件を確認しますが、署名 ID やストアエクスポーターの利用可否は確認しません。

```sh
exact setup --check
exact fmt --check app.contract
exact check app.contract --json
exact verify
exact build web --release --profile direct
```

Web ではどのコンピューターでもプラットフォーム SDK は不要です。Web サイトの場合、最後のコマンドがリリースとなり、アプリディレクトリ内の `.exact/build/web/` にサイトを書き出します。

## モバイルリリースを検査する

```sh
exact build ios --release --profile app-store --plan --json
exact build android --release --profile play --plan --json
```

終了コード 0 はプランが完了したことを意味します。`result.state` と `result.blockers` を確認してください。準備済みの入力がない場合、これらのプランは `blocked` になります。[ストアガイド](/exact-docs-ja/docs/store/)に従ってモジュールまたはアーカイブを準備し、ローカルでエクスポートして、オプションのサービスハンドオフを確認してください。開発時のスタンピングには、引き続き対応する iOS ホストパックが使用されます。

ゲームでも同じコマンドを実行します。`exact check` と `exact verify` は Contract HUD を対象とし、`exact build web` は `app.json` の `web_worlds` でビルド済みゲームディレクトリが指定されている場合にのみワールドを追加します。HUD とワールドをまとめてビルドするには、[ゲームをパッケージ化](/exact-docs-ja/docs/start-site/#package-a-game-and-its-contract-hud)してください。`app-store` と `play` のプランは `permits_native_code_ota: false` を報告します。ストアリリースではアップデート経由でコンパイル済み Rust を受け取れないため、ゲームのシミュレーションを変更した場合は新しいストアビルドとして配信します。アプリがワールドを宣言している場合、[Play ワーカー](/exact-docs-ja/docs/store/#prepare-on-a-trusted-checkout)が Android レンダラーをパッケージ化します。

## ビルドで署名付きアップデートを有効にする

ビルド前に、リリース運用者の `delivery.json` をアプリディレクトリに配置します。このファイル（最大 32 KiB）には、署名済みトラストルート（`root_text` および `root_version`）、`domain`、`channel`、HTTPS の `origin` URL（またはローカルテスト用のリテラルループバック HTTP）、およびビルドの `target`、`runtime_abi`、`plan_format`、`schema_version` が含まれます。URL には認証情報、クエリ文字列、フラグメントを含めないでください。

- iOS では、ソースからネイティブアプリをビルドする際に [Mac ワーカー](/exact-docs-ja/docs/store/#prepare-on-a-mac)がこのファイルを検証してバンドルします。`exact build ios` が使用するビルド済み開発用ホストはこれを拒否します。
- macOS では、検証済みファイルを含めるために、ホストパック、コレクション、バンドルされた HTML ページなしでソースからビルドしてください。
- 静的 Web ビルドは、フラグメントをビルドする場合を除き、このファイルを検証してバンドルします。生成されたページはアップデートをステージングし、埋め込みビルドを表示します。
- Linux は、`app.json` で `host.linux.updates` が設定されている場合にのみ `delivery.json` を読み込みます。[Linux の署名付きアップデート](/exact-docs-ja/docs/platforms/linux/#signed-updates)を参照してください。
- Android ハイブリッドビルダー（`exact build android` および `toolchain/mobile_worker.py`）は、まだ `delivery.json` をバンドルしません。

リリース運用者が鍵とトラストルートを生成し、アップデートメタデータに署名します。CLI はそれらの署名を検証します。

## 1組のアップデートを確認する

リリース運用者から以下のすべてが提供されている場合は、このワークフローを使用してください。

- `delivery.json` は、対象となる iOS、Android、または Linux ビルドの正確なコピーです。出所は別途検証してください。
- `prior/update.json` には署名済みのリカバリメタデータが含まれます。初回アップデートでは、埋め込み世代の署名済みスナップショットを使用します。
- `next/manifest.json` には提案されたバンドルマニフェストが含まれます。各世代には独自の `blobs/<sha256>` ファイルがあります。モバイルのマニフェストには `evolution.json` が含まれます。Linux のマニフェストでは、次回起動用には `app.exact` のみをリストし、ライブアップデート用にはビルドの未変更の `evolution.json` も含めます。

```sh
exact push --check --bootstrap delivery.json --recovery prior/update.json \
  --candidate next/manifest.json --json
```

`result.comparison` を `comparison` として保存します。`result.manifest_sha256` と `result.manifest_bytes` で識別される正確なマニフェストを外部のリリース署名者に渡します。署名者は新しいシーケンスを割り当て、署名済みアップデートメタデータを `next/update.json` として返します。CLI は署名を発行しません。

```sh
exact push --stage --bootstrap delivery.json --recovery prior/update.json \
  --candidate next/update.json --expect "$comparison" --out stage --json
```

既存の親ディレクトリ配下に新しいディレクトリを使用してください。リリース ID とファイルレシートを確認します。ローカルの結果には `stage/candidate.json` と検証済み blob が含まれます。どちらのコマンドも、ライブのオリジンを変更したり、デバイスが指定された前バージョンを実行しているかを検証したり、実機でのリカバリをテストしたりすることはありません。

## アプリ内でリリースを表示する

iOS および macOS では、`delivery.json` をバンドルしたビルドは最初のフレームの後にアップデートを確認し、アプリからのコマンドなしに次回起動時にステージされたリリースを適用します。

iOS では、インストールされたホストがステージ済みプランを開く前にチェックを行います。ホストがプランを拒否した場合、そのリリースを隔離し、同じ起動内で最後に正常動作したリリースを試みます。そのリリースが利用できないか同様にチェックに失敗した場合、アプリは埋め込みビルドを開きます。

iOS ホストは、`origin` コレクションを宣言しているアプリ、`canvas` の描画に Rust データクレート（`data/Cargo.toml`）を使用しているアプリ、またはメインスレッド外でエンジンを実行しているアプリでは、このチェックをスキップします。

iOS では、「Check Now」ボタンから同じ設定で `deliveryCheck()` を呼び出すことができます。`exactDelivery()` を通じて `checkStatus`、`staged`、および実行中の `seq` を読み取ります。

Linux はバージョンとビルド番号も提供します。ライブモードでは、Linux アプリは `staged` が true のときにアップデートを提示し、`deliveryActivate()` で切り替えることができます。このコマンドは iOS、Android、macOS では効果がありません。iOS と Linux の例については、[アプリのリリース情報を読み取る](/exact-docs-ja/docs/builtins/#read-the-apps-release)を参照してください。
