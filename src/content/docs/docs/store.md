---
title: "モバイルパッケージのエクスポート"
description: "配布向けに iOS および Android パッケージを準備・署名・エクスポートします。"
---
信頼できるワーカーを使用してアプリをコンパイルします。アプリディレクトリで `exact release` を使用して、署名の前提条件を検査し、承認済みファイルをエクスポートします。Expo アカウントは不要です。ここでの操作によってパッケージのアップロード、ストアレコードの変更、または鍵のプロビジョニングが行われることはありません。

## 信頼できるチェックアウトで準備する

Python 3.9 以降で実行します。各シェルで、`out` にアプリ外のディレクトリの絶対パスを設定してください。以前の入力とレシートを保持するため、エクスポートごとにその配下の新しいパスを使用します。既知のリビジョンからビルドしてください。

`app.json` で、プロビジョニングプロファイルに合わせて `host.ios.bundleId` を、Play の掲載情報に合わせて `host.android.applicationId` を設定します。どちらも任意です。デフォルトは `app.id`（Android ではハイフンをアンダースコアに置換）です。ワーカーとパブリッシャーは、各ストアで同じ識別子を確認します。

Android ハイブリッドビルダーには、JDK、インストール済みの安定版プラットフォーム、および `ANDROID_HOME` が必要です。arm64 コアアプリをビルドします。アプリ用のランチャー PNG を用意してください。Plant Life のような埋め込みゲームの場合は、ハイブリッドビルダーの Vulkan シェーダーツールをセットアップします。ワーカーは宣言されたワールド、そのレンダラー、およびベイク済みファイルをパッケージ化します。UI のみのアプリではレンダラーは省略されます。

Android の `image` はラスターファイルのみをデコードします。到達可能な `image` が `assets/` 配下の具体的な `.svg` パスを指定している場合、ビルドは `android-svg-image` で失敗します。代わりにインライン `svg` または PNG アセットを使用してください。iOS ビルドでは、そのような各 `.svg` アセットを PNG に描画し、元のファイルも保持します。静的な図形とグラデーションは描画しますがテキストは描画せず、外部リソースや埋め込み画像も読み込みません。ファイルを描画できない場合、または描画の最長辺が 4096 ピクセルを超える場合、ビルドは失敗します。

```sh
out="$HOME/exact-release"
mkdir -p "$out"
python3 -B toolchain/mobile_worker.py android apps/shop \
  --version 1.0.1 --build-number 1 --rehearsal --out "$out/shop-module"
```

Shop はサンプル ID を使用しています。実際のアプリでは app.json で登録済みの ID を選択し、`--rehearsal` を `--icon /path/to/icon.png` に置き換え、アプリのネットワークエンドポイントと要求された権限を確認してください。リハーサルは Submit レシピに進めません。エクスポートまでソースファイルを変更しないでください。ワーカーは入力マニフェストの SHA-256 である `expect` を含む JSON を出力します。承認されたジョブとともにこの値を保存してください。承認する前に、要求されたアプリ、ソース、コンパイラリビジョン、プラン、バージョン、ビルド、およびシンボル ID を検証してください。

その承認とは別にディレクトリを渡してください。運用者が制御する CI では、正確な `input.json` に `openssl dgst -sha256 -sign` で署名し、分離署名を渡します。`EXACT_WORKER_PUBLIC_KEY` に事前に信頼された PEM 公開鍵を設定し、`EXACT_WORKER_SIGNATURE` に署名ファイルを設定してください。どちらか一方が設定されている場合、パブリッシャーは両方を検証します。ローカル承認のみの場合は `local-unattested` として記録されます。信頼されていない転送物と同じ経路で提供されたダイジェストを使って承認しないでください。

## CI で実行する

[CI の例](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/toolchain/guides/ci-release.yml)では、`IOS_STORE_INPUT` と `ANDROID_STORE_INPUT` を準備済みのディレクトリに紐づけます。各プレフィックスについて、独立した承認記録から `APPROVAL` を、新しいパスを `OUT` に、承認された証明書ダイジェストを `CERT_SHA256` に設定します。たとえば、`IOS_STORE_CERT_SHA256` は配布証明書を識別します。エクスポート手順は、後述する対応ツールと署名環境を備えた保護されたジョブ内でのみ実行してください。プラン手順はどちらのエクスポートよりも前に両方の入力を検証し、署名鍵を必要としません。入力に署名するワーカーを使用する場合は、`EXACT_WORKER_PUBLIC_KEY` に信頼された鍵を設定し、`IOS_WORKER_SIGNATURE` と `ANDROID_WORKER_SIGNATURE` を個別に指定してください。各プラットフォームはプランニングとエクスポートで同じ署名を使用します。

## 承認済みの入力を確認する

対応するアプリディレクトリから開始します。検査のみ行う場合は `--out` を省略してください。入力を指定しない場合、コマンドは必要なツールと環境設定を一覧表示します。承認済みの入力を指定すると、署名 ID も確認できます。Android では、アプリ外の一時的な JDK ソースファイルを使って鍵へのアクセスをテストします。パスワードはパブリッシャー環境内に留まります。検査によってアプリやキーストアが変更されることはなく、署名ファイルやリリースファイルも生成されません。

```sh
exact release android
exact release android --store-input "${out:?}/shop-module" --expect "$approval" --json
```

Apple アーカイブには `ios` を使用します。検査が成功した場合でも、`result.store.ready` と `result.store.blockers` を確認してください。準備完了（ready）はローカルエクスポートに関するものであり、リハーサルがストアでの承認を保証するものではありません。

署名アクセス権のない CI では、`--plan` を付けて `exact build` を使用します。これは入力を読み取り、その承認を確認し、アプリ、ソース、プランダイジェストを照合します。`--out` を指定した場合、使用済みのパスやアプリまたはワーカーディレクトリ内のパスも拒否します。出力は生成されません。`--store-input` のないプランはビルドのルート（route）を記述するだけです。

JSON では、`result.store.checked` に合格したチェック名が、`result.store.pending` にパブリッシャーまたはストアをまだ必要とする作業名が示されます。Android ではベースモジュール、16 KiB アラインメント、および一致するネイティブシンボルを確認し、リンク済みマニフェストとバンドル検証はエクスポート時に行われます。iOS ではアーカイブパス、バンドルメタデータ、プラン、起動データ、アイコン、プライバシーマニフェスト、実行ファイル、期待される署名状態、および dSYM を確認します。`app.json` の `apple.permissions` 配下にある各用途説明文字列（purpose string）は、アーカイブ内のアプリの `Info.plist` と一致している必要があります。依存関係がローカルプロバイダーなしで用途説明文字列を必要とする場合は、署名済みアーカイブにそれを含めて [`ios-archive`](/exact-docs-ja/docs/store/#prepare-on-a-mac) でインポートしてください。この文字列自体がアクセス権を付与することはありません。Mac パブリッシャーはデバイスプラットフォーム、UUID、プロファイル、および署名者を検証します。どちらのエクスポートも署名前に承認済みファイルを再度確認します。プランが成功しても `signed` と `store_qualified` は false のままです。

## Play 向けにエクスポートする

`java`、`jarsigner`、`keytool` が PATH 上にある JDK 17 以降を使用します。`EXACT_BUNDLETOOL` を [bundletool-all-1.18.3.jar](https://github.com/google/bundletool/releases/tag/1.18.3) に設定してください。その SHA-256 は `a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29` であり、パブリッシャーはこのピン留めされたハッシュを確認します。リリース環境を通じて `EXACT_STORE_KEYSTORE`、`EXACT_STORE_ALIAS`、および `EXACT_STORE_PASSWORD` を設定してください。鍵のパスワードを別にしている場合のみ `EXACT_KEY_PASSWORD` を設定します。`EXACT_STORE_CERT_SHA256` には、承認済み DER アップロード証明書の 16 進ダイジェストを区切り文字なしで設定してください。秘密情報はチェックアウトの外に保管してください。

対応するアプリディレクトリで、`out` に承認済み `shop-module` ディレクトリの親ディレクトリを、`approval` に独立して記録されたダイジェストを設定します。完全一致を要求するには `--version` と `--build-number` を指定してください。

```sh
exact build android --release --profile play --store-input "${out:?}/shop-module" \
  --expect "$approval" --version 1.0.1 --build-number 1 --out "${out:?}/shop-play" --plan --json
exact release android --store-input "${out:?}/shop-module" \
  --expect "$approval" --version 1.0.1 --build-number 1 --out "${out:?}/shop-play" --json
```

`app.aab`、`symbols.zip`、R8 マッピング（存在する場合）、および `receipt.json` をまとめて保管します。`result.store.receipt_sha256` は別途保存してください。ゲームの場合、`symbols.zip` にはホストとレンダラーの両方のライブラリが含まれ、レシートはそれぞれのビルドを `native` と `surface` で識別します。ネイティブシンボルとマッピングは実装の詳細を明らかにする可能性があるため、意図した診断サービスにのみ提供してください。実機で [bundletool](https://developer.android.com/tools/bundletool) から生成した実際のスプリットをテストしてください。ローカルエクスポートだけでは Play での承認を証明できません。

## Mac で準備する

`out` にアプリ外のディレクトリを設定します。

```sh
python3 -B toolchain/mobile_worker.py ios-payload apps/shop \
  --version 1.0.1 --build-number 1 --out "${out:?}/shop-payload"
```

アプリがフレームワークを埋め込んでいる場合でも、[AppDrop プレビュー](/exact-docs-ja/docs/store/#choose-a-service)を準備するには `ios-payload` を使用します。これはサービス署名用の未署名 arm64 デバイス IPA を生成します。このコマンドは `--icon` や `--privacy` を受け付けず、`app.json` の `icons` エントリのうち `sizes` が `1024x1024` で `src` が PNG である最初のエントリをコンパイルします。未署名 IPA をインストールしたり、ストアエクスポートに使用したりすることはできません。Account Notes がこのルート（route）を使用するにはホストサポートが必要です。

基本的なエンタイトルメントを持ち、ネストされたコードを含まない単一アプリには `ios` を使用します。信頼できるチェックアウトで `app` にアプリディレクトリを設定し、不透明な 1024 x 1024 の PNG と、アプリおよび依存関係についてレビュー済みのプライバシーマニフェストを指定してください。

```sh
python3 -B toolchain/mobile_worker.py ios "$app" --icon "$icon" \
  --privacy "$privacy" --version 1.0.1 --build-number 1 --out "${out:?}/device-input"
```

これは Xcode を使用して事前リンク済みの arm64 アプリをパッケージ化し、アイコンをコンパイルします。入力を承認する前に `App.xcarchive` と対応する dSYM を検査してください。サンプル ID には `--rehearsal` を使用します。このようなアーカイブは検査のみ可能です。

埋め込みフレームワーク、エクステンション、または追加のケーパビリティ（capability）を含む App Store 配布では、`ios-archive` を使用して信頼できるビルドから配布署名済みのデバイス `.xcarchive` をインポートします。署名済みアプリケーション 1 つ、その Exact `hello.plan`、コンパイル済みアプリアイコン、レビュー済みプライバシーマニフェスト、および対応する dSYM を含めてください。コンパイラが `launch.exls` を出力する場合はそれも含めます。コンパイル済みプランを既知のソースリビジョンと照合して確認してください。インポーターはアーカイブに対するあなたの承認を記録しますが、任意のバイナリからソースを推測することはできません。

```sh
python3 -B toolchain/mobile_worker.py ios-archive "$app" \
  --archive "$archive" --compiler "$revision" --plan-sha256 "$plan_sha" \
  --version 1.0.1 --build-number 1 --out "${out:?}/device-input"
```

インポート時に限り、ワーカーは既存の署名を確認します。インポートを行うワーカーとパブリッシャーの両方で、埋め込まれたプロファイルを選択してください。未署名アーカイブをビルドするワーカーには配布用の認証情報を置かないでください。

## Mac パブリッシャーでエクスポートする

対応する App Store プロファイル 1 つと、秘密鍵を含む配布 ID をインストールします。`Apple Distribution` と `iPhone Distribution` の両方がサポートされています。`security find-identity -v -p codesigning` に ID が表示されない場合は、キーチェーンがロック解除されており、[Apple WWDR G3 中間証明書](https://developer.apple.com/help/account/certificates/wwdr-intermediate-certificates/)が利用可能であることを確認してください。

`out` に承認済み `device-input` を含むディレクトリの絶対パスを設定します。`EXACT_APPLE_TEAM`、`EXACT_APPLE_PROFILE`（UUID の使用を推奨）、および `EXACT_STORE_CERT_SHA256`（DER 証明書の 16 進ダイジェスト）を設定してください。チームベースのアプリ ID プレフィックスを使用し、選択したアーカイブ入力に対する承認を指定して、対応するアプリディレクトリから実行します。

```sh
cd "$app"
exact release ios --store-input "${out:?}/device-input" --expect "$approval" --json
exact release ios --store-input "${out:?}/device-input" --expect "$approval" \
  --out "${out:?}/ios-store" --json
```

未署名の入力の場合、パブリッシャーはまずプライベートコピーに署名します。Xcode は手動署名を使用してローカルにエクスポートします。IPA、シンボル、レシート、およびソースアーカイブの場合は `signed.xcarchive.zip` を保管してください。レシートに記載された IPA を使用します。アーカイブを再度エクスポートすると異なるダイジェストが生成されることがあります。ストアでの処理、インストール、および書き込みを保持するアップグレードについては個別に確認してください。

## EAS Submit ファイルを準備する

リリースをまたいで使用できるよう、アプリ外の保存先を用意してください。プロバイダーアカウントでプロジェクト UUID とスラッグを、App Store Connect で数値のアプリ ID を確認します。オフラインコマンドでは所有権を確認できません。すべてのフィールドに文字列を使用してください。この例は iOS の形式を示しています。

```json
{
  "projectId": "11111111-1111-4111-8111-111111111111",
  "slug": "shop",
  "appId": "dev.exact.shop",
  "certificateSHA256": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "appleTeamId": "ABCDEFGHIJ",
  "ascAppId": "1234567890",
  "profileUUID": "22222222-2222-4222-8222-222222222222"
}
```

Android の場合は最後の 3 つのフィールドを省略し、パッケージ ID とアップロード証明書を使用してください。パスワードと署名情報はパブリッシャー環境内に保管します。Exact はこのファイルから証明書ダイジェスト、チーム、プロファイルをローカル署名者に渡し、環境変数との競合がある場合は拒否します。プロファイル UUID がインストール済みの Apple プロファイルを選択するのは、ワーカー入力を使用する場合のみです。

アプリディレクトリから実行します。読み取り専用チェックを行う場合は `--out` を省略してください。承認済みのワーカー入力に署名し、1 回の操作で提出を準備するには、次を実行します。

```sh
exact release ios --eas "$destination" --store-input "${out:?}/device-input" \
  --expect "$approval" --out "${out:?}/release" --json
```

`$out/release/export` は非公開のまま保管してください。別の `$out/release/submit` にはパッケージと 3 つの設定ファイルが含まれます。どちらかのステップが失敗した場合、いずれのディレクトリも公開されません。レシピは `result.store.submission` で確認できます。

以前に署名したパッケージをステージングするには、独立して承認されたその**レシート**ダイジェストを使用します。Exact はアプリ ID と署名済みエクスポートをレシートと照合します。署名後にソースが変更されていても構いません。署名鍵は不要です。これにより 4 つのファイルが新しいディレクトリに直接書き込まれ、`result.store` にレシピが返されます。

```sh
exact release ios --eas "$destination" --from-export "${out:?}/release/export" \
  --expect "$receipt_sha" --out "${out:?}/another-submit" --json
```

どちらのルート（route）もアップロードの手前で停止します。`directory` 内のプロジェクトとファイルを確認し、`expect` にインベントリダイジェストを保存して、後述の方法で検証してください。iOS アップロードの前には、既存の TestFlight グループで自動配布が有効になっていないか確認してください。準備が整ってから、そのディレクトリで返された `argv` を実行してください。これにより承認済みパッケージが選択され、iOS では TestFlight の自動セットアップが無効化され、Android では内部下書きが要求されます。

## サービスを選択する

これらのオプションレシピはチェックアウトから実行してください。JSON を出力するだけで、プロバイダーを呼び出すことはありません。新しいディレクトリから出力されたコマンドを実行する前に、一覧表示された各ファイル、プロジェクト UUID、スラッグ、アプリ ID、およびトラックを確認してください。`expect` 値を保存し、`python3 -B toolchain/expo_handoff.py verify DIR --expect "$recipe_sha"` でディレクトリ全体を再確認してください。プロバイダーへのアクセス権限とコストは別途確認してください。変更を加えた場合は、新しくハンドオフをやり直す必要があります。

```sh
python3 -B toolchain/expo_handoff.py submit "$release" --expect "$receipt_sha" \
  --project-id "$project" --slug "$slug" --app-id "$id" --out "${out:?}/submit"
python3 -B toolchain/expo_handoff.py appdrop "${out:?}/shop-payload" \
  --expect "$payload_approval" --out "${out:?}/drop"
python3 -B toolchain/expo_handoff.py observe "$release" --expect "$receipt_sha"
python3 -B toolchain/expo_handoff.py inventory "$static"
python3 -B toolchain/expo_handoff.py hosting "$static" --expect "$inventory_sha" \
  --project-id "$project" --slug "$slug" --out "${out:?}/hosting"
```

iOS で Submit を使用する場合は、数値の App Store Connect ID を指定して `--asc-id` を追加してください。EAS が自動グループ設定をスキップするよう、出力されたコマンドの `--no-auto-testflight-setup` はそのままにしてください。プライベートビルドをアップロードする前に、既存の TestFlight グループで自動配布が行われないか確認してください。

Android では内部トラック上に下書きを準備します。AppDrop は未署名ペイロードの承認を受け取ります。Observe はローカルの相関レコードを返します。Hosting はレビュー済みの静的インベントリのダイジェストを使用してプレビューを準備します。JSON およびテキストファイルの内容が公開に適しているか検査してください。

`launch` はオンボーディング URL を出力します。`build APP` と `exact-build APP` は、選択された Contract ファイルとマニフェストファイル、および除外されたファイル数を報告します。これらはワーカー互換性のためブロックされたままになり、ソースコードがコンピューターの外に出ることはありません。

## EAS でテスト用 APK をビルドする

非公開の環境変数を含まないテストプロジェクトを選択します。`module` に Android ワーカーのリハーサルディレクトリを、`approval` にその承認済みダイジェストを、`app_id` に正確なパッケージ ID を設定してください。出力されたビルドコマンドを実行すると、コンパイル済みアプリとそのアセットがプロジェクトに送信されます。

```sh
python3 -B toolchain/expo_handoff.py build-apk "$module" \
  --expect "$approval" --app-id "$app_id" --project-id "$project" \
  --slug "$slug" --out "${out:?}/test-job"
```

上記と同様にディレクトリをレビューして検証します。リポジトリ外で出力されたコマンドを実行する場合は、分離されたディレクトリから `EAS_NO_VCS=1` を使用してください。これにはホスト型ビルド時間が消費されます。ダウンロードした APK の ID、バージョン、DEX、ネイティブライブラリ、および埋め込みアセットを承認済みモジュールと比較してください。`apksigner verify` で APK の署名を確認してください。各ジョブは新しいテスト鍵で署名します。アップグレードテストには同じローカルのリハーサル鍵を使用してください。

## オプションのソースビルドをリハーサルする

`python3 -B toolchain/expo_handoff.py build apps/shop` をレビューします。選択されたファイルと除外項目を確認したうえで、`source` ダイジェストを承認してください。初期アーカイブには app.json と参照可能な Contract ファイルが含まれます。アセットとインポートは別途確認してください。追加の入力を持つアプリにはフルワーカーを使用します。プロジェクトへのログインは、ソース送信の権限を付与するものではありません。

```sh
python3 -B toolchain/expo_handoff.py exact-build apps/shop \
  --expect "$source" --out "${out:?}/exact-build"
python3 -B toolchain/expo_handoff.py build apps/shop --expect "$source" \
  --platform android --version 1.0.1 --build-number 1 \
  --project-id "$project" --slug "$slug" --out "${out:?}/build-job" \
  --sdk-url "$public_sdk_url" --sdk-sha256 "$sdk_sha"
```

最初のコマンドは app.tar.gz を書き出します。2 番目のコマンドは認証情報を含まない EAS Build プロジェクトも書き出します。未署名デバイスペイロードの場合は `ios` を選択してください。SDK tarball は、上記のワーカーインターフェースを実装した `bin/exact-mobile-worker` と、選択したビルドイメージ向けの依存関係を提供する必要があります。認証情報を含まない公開 HTTPS ロケーションと、別途承認された SHA-256 を使用してください。デフォルトのホスト型 SDK はありません。使い捨てのコピー内で、承認済みファイルを `sdk.tar.gz` に配置し、生成された YAML コマンドをローカルで実行して、直接ビルドの出力と比較してください。どちらのヘルパーも、SDK、ワーカー ID、およびプロジェクトが適格と認められるまで、意図的にホスト型操作をブロックしたままにします。同じ転送物に含まれる圧縮出力と承認は、信頼できないものとして扱ってください。

## 静的アップデートファイルを準備する

[署名済み世代をステージング](/exact-docs-ja/docs/updates/)した後、`stage/candidate.json` のアーティファクトリビジョンを `head_sha` として使用します。Exact クライアント内の独立した信頼チェックは保持してください。

```sh
python3 -B toolchain/expo_handoff.py update stage --expect "$head_sha" \
  --out "${out:?}/update-root"
```

`update.json` と `blobs/` をローカルで検査します。これにより、ライブチャンネルを移動したり、ストアバイナリをアップデートに接続したりすることなく、ディレクトリが準備されます。
