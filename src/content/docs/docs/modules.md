---
title: "アプリ固有モジュールを構築する"
description: "Contract でインターフェースを定義し、各ホスト上で実装します。"
---
まず[標準パッケージ](/exact-docs-ja/docs/packages/)と[組み込み機能](/exact-docs-ja/docs/builtins/)を確認してください。それらでカバーされていないプラットフォーム機能については、アプリ固有のモジュールを作成します。

`app.json` と `app.contract` があるアプリディレクトリから始めます。`exact module new meter` を実行すると、`packages` に `local/meter` が追加され、Web、iOS、Android、macOS 向けに小さなプロバイダーが生成されます。このコマンドは 1 回だけ実行し、生成されたファイルを直接編集してください。

```text
modules/meter/
  module.contract
  web/index.mjs
  ios/Meter.swift
  android/Meter.kt
  macos/Meter.swift
```

生成された宣言は `async read() -> string` をエクスポートします。スターター実装は `"ready"` を返します。画面で確認するには、テストアプリでこのコンポーネントを使用します。

```text
use read from "local/meter"

component App:
  state status = "Waiting"
  mutation answer as shape string then display
  action start:
    send answer = read()
  action display:
    match answer:
      some(value):
        status = value
      none:
        status = "Read failed"
  view:
    column:
      button "Read" press=start
      text (failed(answer) ? "Read failed" : status)
```

アプリディレクトリから `exact check app.contract` を実行し、続いて `exact module inspect ios` を実行します。対応するターゲットを調べるには `android`、`macos`、または `web` を使用します。Read を押して結果を確認します。選択したホストに実装が欠けている場合はビルドエラーになります。拒否されたリクエストを表示するには `failed(answer)` を確認してください。応答が成功すると、ミューテーションの `then` アクションが実行されます。

スラッグにはハイフン区切りの小文字の単語を使用してください。ディレクトリはアプリルート配下に配置し、プロバイダーファイルは通常のファイルである必要があります。

## リフレッシュと再起動を見分ける

中断された実行を検出するためにマーカーを保存する場合は、プロセス識別子も一緒に保存してください。リフレッシュによって同じプロセス内で新しいランタイムが起動することがあり、マーカーだけを確認するとリフレッシュがクラッシュのように見えてしまいます。

[サンプル画面](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/process-identity/app.contract)は、起動時および **Read again** を押したときに識別子を読み取ります。[このモジュール](https://github.com/expo/exact/tree/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/process-identity/modules/diagnostics)をアプリの `modules/` ディレクトリにコピーし、[app.json](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/process-identity/app.json) の `packages` に `local/diagnostics` を追加します。[app.ts](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/process-identity/app.ts) では、マーカーを確認するたびにその操作を await します。

```ts
import { processIdentity } from "local/diagnostics";

export async function readHost(): Promise<string> {
  return await processIdentity();
}
```

アプリのネイティブコード内に不変のランダム文字列を 1 つ保持します。iOS と macOS では [Swift](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/process-identity/modules/diagnostics/apple/Diagnostics.swift) の `static let` を、Android では [Kotlin](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/process-identity/modules/diagnostics/android/Diagnostics.kt) のトップレベル `val` を使用してください。モジュールインスタンスに値を保存すると、セッションごとに固有の識別子が割り当てられます。`app.ts` 内で生成すると、次の呼び出しで新しい値になる可能性があります。

文字列の比較は等価性のみで行ってください。一致すれば、アプリランタイムが再起動していてもプロセスは継続していたことを意味します。新しい値を確認するには、アプリを停止して再起動してください。値が異なっているという事実だけでは、前のプロセスが終了した理由までは判別できません。読み取りに失敗した場合は、結果を不明のままにしておきます。

[Web](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/process-identity/modules/diagnostics/web/index.mjs) では、この値は 1 回のドキュメント読み込みの間だけ有効です。この例は HTTPS または localhost 経由で配信してください。ブラウザーのプロセスが継続していても、ページをリロードすると値は変わります。

## パブリックインターフェースを決める

`module.contract` を編集します。各パッケージには 1 つの公開サーフェスがあります。一緒に含めたい権限と依存関係に合わせてスコープを設定してください。たとえば、バイト列を読み取るデコーダーとカメラを使用するスキャナーは、レコード型を共有しながら独立して出荷できます。

```text
type Reading = {
  value: string,
}

module:
  async describe(label: string) -> Reading
  value ready: boolean
  stream samples: string lossless(8)
  view meter-view:
    prop label: string
    event changed(value: string)
    command focus() once
```

宣言には、プロバイダーが実装しなければならないすべてのメンバーを記述します。ヘルパー関数はプライベートにしてください。別の宣言で共有レコードをインポートするには `use Reading from "local/meter"` を使用します。両方のパッケージを一覧に含める必要があります。型のためだけに使用されるインポートは、プロバイダーを取り込みません。

- 単一の結果を返す場合は `async` を使用します。Contract のアクションからその呼び出しをミューテーションへ送ることができます。画面表示時のスナップショット読み取りには、公開値（published value）を宣言します。
- フォアグラウンド UI を伴う場合は `async` の代わりに `present` を使用します。呼び出しはユーザーアクションから開始し、ビジー状態・拒否・キャンセルの結果を処理してください。
- 公開値やストリームは Contract のリソースとして読み取ります（例: `resource last = samples() when shown as shape string else empty()`）。ゲートを閉じるとリクエストは終了します。キャンセル時にはプロデューサーを停止してください。プッシュ API 用のアダプターは自身のバッファリングに上限を設け、宣言された配信ポリシーに従う必要があります。`latest-value`、`lossless(n)`、または `loss-tolerant(n)` を選択してください。すべてのサンプルが重要な場合はロスレスソースを使用します。
- ビューには型付きプロパティ、0 個または 1 個のペイロードを持つイベント、およびコマンドがあります。各コマンドターゲットには安定した一意の `id` を指定してください。`meter-view id="first" label="Meter" height=60` をマウントしたあと、アクションから `meter-view.focus(target="first")` を呼び出します。クリーンアップはビュー側が担当します。非表示または破棄されたインスタンスを対象とするコマンドは失敗することがあります。

TypeScript では `app.ts` 内の非同期関数から操作を await できます。上記の宣言例を使用するには、`import { describe as describeMeter } from "local/meter"` をインポートして `await describeMeter({ label: "A" })` を呼び出します。バイト列には `Uint8Array` を使用してください。サブスクリプション、公開値、およびビューバインディングは Contract 内に保持してください。

iOS で呼び出しをまたいで状態（state）を共有する方法については、[1 つの iOS セッション向けにクライアントを保持する](https://exact.expo.dev/docs/learn/typescript#keep-a-client-for-one-ios-session)を参照してください。

## 各ホストに同じメンバーを実装する

[Shop の例](https://github.com/expo/exact/tree/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/shop/modules)には、再利用可能な入力コンポーネントとそのテキストを正規化する操作の完全なプロバイダーが含まれています。[画面](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/shop/app.contract)ではこれらを次のようにインポートします。

```text
use normalize as normalizeItemCode from "local/item-code"
use item-entry from "local/item-entry"
```

入力コンポーネントが `entered` を発行すると、画面は `itemCode` ミューテーションへ `normalizeItemCode(value=value)` を送信します。応答が成功した場合にのみクエリが更新されます。テキストフィールドとサービスは別々に置き換えることができます。

| ホスト | プロバイダーのエントリ | ライブラリとリソース |
|---|---|---|
| Web | 1 つの `web/index.mjs`、`index.js`、または `index.ts` から操作をエクスポートします。各操作はオプションオブジェクトと、アボートシグナルを含むコンテキストを受け取ります。セッションごとの状態（state）を扱うには `implementation(context)` をエクスポートします。 | アプリ内で静的に解決可能なインポートを使用します。パブリッシャーは遅延インポートも同じコンテンツアドレス指定モジュールにバンドルします。抽出された CSS ファイルのような 2 つ目の出力には別途パッケージングが必要です。 |
| iOS と macOS | 共通の Swift コードは `apple/` に、プラットフォーム固有のファイルは `ios/` または `macos/` に配置します。選択される各ファイルには重複しない名前を付けてください。`ExactAppModules` をインポートし、`ExactModule` をサブクラス化して、生成されたメソッドシグネチャを実装します。 | プラットフォームディレクトリ内の `SDK/<Product>/Package.swift` に Swift パッケージを配置します。ディレクトリ名にはプロダクト名を使用します。共有ロックファイルは `modules/Package.resolved` に保持します。ネイティブ入力には `Resources/*.bundle` および `Frameworks/<sdk>/*.framework` を使用します。 |
| Android | 生成されたパッケージの `android/` 配下に Kotlin ソースを配置します。第 1 引数に `ExactModuleContext` を取り、その後に宣言された引数を順に並べたサスペンド関数を実装します。 | Kotlin プロバイダーと並べて JAR および AAR を配置します。リソースライブラリには重複しない名前空間を付けてください。バイト単位で同一の共有アーカイブは 1 回だけパッケージ化されます。 |
| Linux | プロバイダーを 1 つの `linux/lib.rs` に記述します。`linux/` 内のその他のファイルやディレクトリは拒否されます。生成された `super::api` モジュールをインポートします。`async` 操作では、`Default` を実装する `pub struct Provider` に `Operations` を実装します。`present` 操作では、`pub struct Presenter` に `Presentations` を実装します。ビューの場合は、`ItemEntry` のようにビュー名をパスカルケースにした `pub struct` にビューの `Implementation` を実装します。その `widget` メソッドは `gtk::Widget` を返します。 | プロバイダーは `exact-linux` クレートのみに対してビルドされ、その他のコンパイラ入力は拒否されます。`lib.rs` 内で自己完結させてください。GTK は `exact_linux::desktop::views::gtk` から使用します。操作の引数およびビューのプロパティは必須の `bool`、`number`、または `string` 値である必要があり、ビューイベントはペイロードなしか、それらの型のいずれか 1 つを取ります。戻り値には `unit` またはそれらのフィールドからなるレコードも使用できます。Linux モジュールが要求できるケーパビリティ（capability）は最大 1 つ（`clipboard.write` または `media.camera`）です。ケーパビリティ（capability）を指定する場合は少なくとも 1 つの操作が必要で、すべての操作は `present` であり、`bool` を返す必要があります（`media.camera` では `string` も許可され、ビューが必要です）。ビューコマンドは `once` を使用し、`target` という名前を持たない必須の `bool`、`number`、または `string` 引数のみを取る必要があります。ストリームと公開値は拒否されます。Linux モジュールを使用するアプリは、`app.ts` ワーカー、Rust クエリワーカー、またはカスタムプロトコルハンドラーを併用できません。 |

動的な Apple フレームワークの場合は、`Frameworks/` 内のプラットフォームディレクトリ（`iphoneos`、`iphonesimulator`、または `macosx`）を選択します。対応するアーキテクチャ、デプロイターゲット、バンドル識別子、実行可能ファイル、および `FMWK` パッケージタイプを指定します。バイナリには `@rpath/Reader.framework/Reader` のようなインストール名を設定します。バージョン管理された macOS フレームワークでは、通常の相対エイリアスとともに `@rpath/Reader.framework/Versions/A/Reader` を使用できます。システム以外のフレームワーク依存関係は、それぞれ同じプラットフォーム上に個別に含めてください。バンドル内にはネストされた実行可能コードを含めないでください。シミュレーターおよび macOS のビルダーは、アプリの署名前に組み込みコードを署名します。実機ビルドでは、インストール前にプロビジョニングプロファイルと署名が必要です。

Android AAR は、コンパイル済みクラス、リソース、および `app.json` の `android.permissions` 配下で承認した権限を提供できます。ビルダーは `aapt2` でリソースをコンパイルします。パッケージ間でリソース名が競合していないか確認してください。

最小 SDK バージョンが 29 以下で、マニフェストコンポーネント、`uses-feature` 宣言、ネイティブ共有オブジェクト、組み込みアセット、コンシューマー向けシュリンカールール、および Prefab ファイルを含まないライブラリを選択してください。ビルダーはサポートされていない要素と不足している承認をまとめて報告します。各項目にはパッケージ名、アーカイブ内のパス、および解決方法が示されます。

Gradle ライブラリを使用するには、Kotlin アダプターを独立した `android/SDK/` プロジェクトと並べて配置します。リリースバリアントを持つ Java ライブラリまたは Android ライブラリ、設定ファイルおよびビルドファイル、`gradle.lockfile`、ならびに `gradle/verification-metadata.xml` を用意してください。`dependencyLocking { lockAllConfigurations() }` を有効にします。プロジェクトの Gradle と JDK をインストールした状態で、SDK ディレクトリからロックファイルとチェックサムを生成します。Java ライブラリの場合は次のコマンドを使用します。

```sh
gradle --write-locks --write-verification-metadata sha256 assemble dependencies --configuration runtimeClasspath
```

Android ライブラリの場合は `assembleRelease` と `releaseRuntimeClasspath` を使用します。ピン留めされた内容を確認してチェックインしてください。Exact は選択された入力のコピーに対して Gradle をオフラインで実行します。あらかじめキャッシュをウォームアップするか、SDK にローカル Maven リポジトリを含めてください。ホストの Kotlin 標準ライブラリを使用し、共有依存関係のバージョン競合はビルド前に解決してください。

### スマートフォン向けにビルドする

アプリでピン留めされたツールチェーンから始めます。iOS モジュールには Mac 上の Xcode を、Android には Android SDK、NDK、Kotlin、および JDK 17 を使用します。最初のビルドで対応するプラットフォームパーツが取得され、以降のビルドでは検証済みのファイルが再利用されます。

```sh
exact build ios --profile app-drop --unsigned
exact build android --profile app-drop
```

これらのコマンドは、未署名の実機用 IPA とテスト署名済み APK を生成します。共有する準備ができたら、コマンドで表示されたファイルを AppDrop にアップロードしてください。iOS プレビューの場合は `--release` を省略します。iOS シミュレーターでローカルテストを行うには、ダイレクトプロファイルで `--sdk simulator` を使用します。開発ビルドには `exact build macos` を実行し、Mac リリースには `--release` を追加してください。対応するホストレシピを公開しているツールチェーンを選択してください。

ピン留めされたリリースによって利用可能なネイティブ機能が決まります。必要なホストがない場合は、そのホストを含むリリースを選択してください。ビルドプランはホストをダウンロードせずにピン留め設定を検査します。実際のビルドではネイティブリンクを検証します。

ソースツールチェーンを使用する場合は、インストール済みの Android SDK に `ANDROID_HOME` を設定し、JDK 17 を選択します。`exact build android --release --out dist` を実行すると、ビルダーがネイティブホストをコンパイルし、`dist/app.apk` を検証します。この APK はローカルのテストキーを使用しているため、テスト用デバイスで使用してください。Play プロファイルおよび未署名出力はこのコマンドでは利用できません。APK を生成せずにホストの選択内容を確認するには `--plan` を使用します。

ストリームの場合は、Web では非同期イテレーターを、Apple プラットフォームでは `AsyncStream` を返します。Kotlin 関数は最後の引数としてサスペンド `emit` コールバックを受け取り、その終端値を返します。処理のスコープは渡されたコンテキストに限定し、その時点で表示中の画面に結果をルーティングするようなことは決してしないでください。

#### iPhone 向けの開発ビルドに署名する

Xcode をインストールした Mac 上で、キーチェーンにすでに登録されている Apple Development 証明書と、有効な[開発用プロビジョニングプロファイル](https://developer.apple.com/documentation/technotes/tn3125-inside-code-signing-provisioning-profiles)を使用します。プロファイルは証明書、iPhone、アプリ ID、および要求されたエンタイトルメントをカバーし、デバッグ（`get-task-allow`）を許可している必要があります。

`security find-identity -v -p codesigning` で署名用証明書を確認します。アプリディレクトリで、その 40 桁の SHA-1 フィンガープリントまたは証明書の 64 桁の SHA-256 フィンガープリントと、プロファイルへのパスを指定してください。完全な証明書名は、有効な ID を一意に識別できる場合にのみ使用できます。

```sh
exact build ios --sdk device --sign-identity <fingerprint> \
  --provisioning-profile <path> --device <UDID>
```

特定の iPhone に対するチェックをスキップするには `--device` を省略します。Exact はプロファイルからチーム ID と App ID プレフィックスを個別に読み取ります。署名は今回のビルドのみを対象として行われ、デバイスの登録や認証情報の作成は一切行いません。

最大 2 MiB までの元のプロファイルファイルを使用してください。Exact は標準の Apple XML plist 宣言およびバイナリ plist を受け付けますが、シンボリックリンク、内部 DTD サブセット、およびエンティティ宣言は拒否します。これらのチェックにより不一致を早期に検出できます。Exact は CMS 署名を検証せずにプロファイルをデコードします。iPhone はインストール時にプロファイルを検証するため、ローカルチェックを通過したビルドであっても拒否される場合があります。

Exact は最初にフレームワークに署名し、最後にアプリに署名します。`.exact/build/ios/device-signed/` または指定した `--out` ディレクトリにアプリを出力する前に、コード署名を検証し、署名証明書、エンタイトルメント、および埋め込まれたプロファイルを読み戻して確認します。ビルドが失敗した場合、前回の出力はそのまま残ります。署名済みのコピーにはプロファイルが含まれているため、非公開で管理してください。

アプリのインストールには Xcode の Devices and Simulators ウィンドウを使用します。この手順は、実機テストでアプリのインストール・起動・上書きアップグレードを行い、保存されたデータが維持されることを確認するまでは **iPhone 実機では未検証** です。テストでは自己署名 ID と合成プロファイルで署名しているため、Apple 発行の開発用証明書や iOS プロファイルを用いた検証はまだ行われていません。

##### 外部で署名する

CI や別の署名環境を使用する場合は、`exact build ios --sdk device --unsigned` を実行してください。AppDrop でも `--unsigned` が必要であり、AppDrop 側でプレビューアーカイブに署名します。署名済みビルドと未署名ビルドには別々の出力ディレクトリを使用してください。

`product.json` の `signing_inputs.entitlements` 配下に完全なエンタイトルメントテンプレートが記載されています。同じ場所にある `entitlements.plist` にはアプリ側の要求のみが記載されています。`$(AppIdentifierPrefix)` をプロファイルの App ID プレフィックス（**末尾のピリオドを含む**）に、`$(TeamIdentifier)` をチーム ID に置き換えてください。これらの値は異なる場合があります。非公開のコピーに署名してください。

```sh
set -eu
profile="$HOME/Downloads/Development.mobileprovision"
identity="REPLACE_WITH_IDENTITY_HASH"
out=.exact/build/ios/device
record="$out/product.json"
work=$(mktemp -d)
security cms -D -i "$profile" -o "$work/profile.plist"
prefix=$(plutil -extract ApplicationIdentifierPrefix.0 raw "$work/profile.plist")
team=$(plutil -extract TeamIdentifier.0 raw "$work/profile.plist")
plutil -extract signing_inputs.entitlements xml1 -o "$work/template.plist" "$record"
sed -e "s/\$(AppIdentifierPrefix)/$prefix./g" -e "s/\$(TeamIdentifier)/$team/g" \
  "$work/template.plist" > "$work/entitlements.plist"
plutil -p "$work/entitlements.plist"
```

展開した値をプロファイルと照合してください。Apple の[ネストされたコードと DER エンタイトルメントに関する `codesign` ガイドライン](https://developer.apple.com/documentation/xcode/using-the-latest-code-signature-format)も参照してください。記載されたフレームワークをプロファイルやエンタイトルメントなしで順番に署名し、最後に元のプロファイルを埋め込んでアプリに署名します。信頼できる未署名ビルドから始めてください。Apple は iOS アプリのコマンドラインでの再署名をサポートしていません。

```sh
name=$(basename "$(plutil -extract bundle raw "$record")")
app="$work/$name"
ditto "$out/$name" "$app"
cp "$profile" "$app/embedded.mobileprovision"
count=$(plutil -extract signing_inputs.nested_code raw "$record")
i=0
while [ "$i" -lt "$count" ]; do
  item=$(plutil -extract "signing_inputs.nested_code.$i" raw "$record")
  codesign --force --sign "$identity" --timestamp=none "$app/$item"
  codesign --verify --strict "$app/$item"
  i=$((i + 1))
done
codesign --force --sign "$identity" --timestamp=none --generate-entitlement-der \
  --entitlements "$work/entitlements.plist" "$app"
codesign --verify --strict "$app"
codesign -d --entitlements - --xml "$app"
echo "$app"
```

表示されたエンタイトルメントを展開済みテンプレートと比較してください。出力されたアプリパスを Xcode の Devices and Simulators ウィンドウからインストールします。プロファイルがそのインストールを許可しているかどうかを最終的に確認できるのは実機のみです。

### ウィジェットを作成する

各ホスト上で同じプロパティ `prompt` とイベント `entered` を確認するには、[入力コンポーネントの宣言](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/shop/modules/item-entry/module.contract)とその 5 つのプロバイダーを使用します。以下のバインディング名はパッケージ `local/item-entry` およびエクスポートされるビュー `item-entry` に準拠しています。

- Web では、宣言された各ビューのエントリを持つ `roster` をエクスポートします。ビューは `new` でコンストラクト可能である必要があります。クラスまたは通常の関数を使用してください。マウント要素、初期 props、およびイベントシンクを受け取ります。オペレーションを持つパッケージは `implementation(context)` もエクスポートします。SDK がその UI を閉じた後（キャンセル時を含む）にプレゼンテーションを解決してください。
- iOS および macOS では、`ExactAppModules` をインポートします。生成されたビューファクトリを `ItemEntryModule.views` に登録します。`LocalItemEntry_ItemEntry` をサブクラス化し、`view` からネイティブコントロールを返し、`update(_ props: Props)` で更新して、そのアクションから `try emitEntered(value)` を呼び出します。`string` を返すオペレーションでは、[ItemCode](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/shop/modules/item-code/ios/ItemCode.swift) のように `async throws -> String` を使用します。
- Android では、`fun exactModule(context: ExactModuleContext): ExactModule` をエクスポートします。`views` をタグから `ExactNativeFactory` へのマップでオーバーライドします。ファクトリはモジュール、props、およびイベントを受け取ります。`view` が Android コントロールである `ExactNativeInstance` を返してください。
- Linux では、`pub struct ItemEntry` に `super::api::item_entry::Implementation` を実装します。`new(events: Events)` で GTK コントロールを構築し、`widget` から返し、`update(&mut self, props: Props)` で更新して、そのシグナルハンドラから `events.emit_entered(value)` を呼び出します。

コマンドについては、Web では `command(name, args)`、Android では `override fun command(name: String, arguments: Map<String, Any?>)`、Apple では `override func perform(_ command: Command) throws`、Linux では `fn command(&mut self, command: Command)` を実装します。生成された Swift のケースまたは Rust の `Command` バリアントで分岐します。`command shutter(delay: boolean) once` という宣言からは、Swift では `case .shutter(let delay)`、Rust では `Command::Shutter { delay }` が生成されます。

プレゼンテーションを行う Swift オペレーションでは、await される結果に明示的な型を指定します。Boolean の結果では `let accepted: Bool = try await self.context.present(context) { presenter, reply in … }` を使用します。コールバックは `ExactSDKReply<Bool>` を受け取ります。画面を閉じた後に `reply.send(true)` を、キャンセル時に `reply.send(false)` を呼び出してください。リクエストが取り消された場合に UI を閉じるクロージャをプレゼンテーションブロックから返します。

Web ウィジェットはネイティブ入力をマウントし、画面が閉じたときに削除できます。

```js
class ItemEntry {
  constructor({ element, props, events }) {
    this.input = element.ownerDocument.createElement("input")
    this.input.onchange = () => events.emit("entered", this.input.value)
    this.setProps(props)
    element.append(this.input)
  }
  setProps({ prompt }) {
    this.input.setAttribute("aria-label", prompt)
  }
  destroy() {
    this.input.remove()
  }
}

export const roster = { "item-entry": { view: ItemEntry } }
```

`exact check` は宣言とその呼び出し元をチェックします。各ターゲットをビルドしてプロバイダーをコンパイルしてください。ビルドされたアプリでウィジェットを動作させ、マウント、イベントペイロード、コマンド、およびクリーンアップを確認します。ホストなしのウォークが回答できない呼び出しに到達した場合、`exact verify` は `verify.incomplete` を報告します。その呼び出しは対象ターゲット上でテストしてください。

ウィジェットについては、[Web roster](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/shop/modules/item-entry/web/index.mjs)、[UIKit プロバイダー](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/shop/modules/item-entry/ios/ItemEntry.swift)、[Kotlin ファクトリ](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/shop/modules/item-entry/android/ItemEntry.kt)、[AppKit プロバイダー](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/shop/modules/item-entry/macos/ItemEntry.swift)、または [GTK プロバイダー](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/shop/modules/item-entry/linux/lib.rs) に倣ってください。明示的な幅と高さはすべてのホストで動作します。Android では、ウィジェットの推奨サイズが変化したときに、dp 単位の正の寸法を指定して `events.intrinsicSize(width, height)` を呼び出すことができます。ホストは古いマウント更新を無視します。すべてのターゲットで、別画面への遷移と戻り、2 つのウィジェットの同時表示、フォーカス、ボタンのオーバーレイ、および権限拒否をテストしてください。

#### iOS でホストされたページを表示する

ホストされたチェックアウトには、`iframe` の代わりにアプリ所有のウィジェットを使用します。`exact module new hosted-page` を実行し、`modules/hosted-page/module.contract` の内容をこの宣言に置き換えてください。

```text
module:
  view hosted-page:
    prop url: string
    event navigated(url: string)
    event navigationFailed(reason: string)
```

`app.contract` に `use hosted-page from "local/hosted-page"` を追加します。`ios/HostedPage.swift` で、スターターの `read` メソッドを [Shop の UIKit プロバイダー](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/shop/modules/item-entry/ios/ItemEntry.swift) と同様のビューファクトリに置き換えます。`view` から `WKWebView` を返します。最初の更新時および値が変化したときに `props.url` を読み込んでください。

許可する HTTPS オリジンを選択します。初期 URL、リンク、およびリダイレクトをそのリストと照合してください。[ナビゲーションデリゲート](https://developer.apple.com/documentation/webkit/wknavigationdelegate) を使用して、メインページの読み込み完了や失敗を報告します。新しいウィンドウを許可するかどうかは [UI デリゲート](https://developer.apple.com/documentation/webkit/wkuidelegate) で決定します。`destroy()` では、読み込みを停止し、両方のデリゲートを `nil` に設定してください。

## アクセス権限を要求する

モジュールセクション内に `requires media.camera` のような行を追加します。アプリの `grants` で同じケーパビリティ（capability）を認可してください。宣言とプラットフォームのプロンプトは異なる目的を果たします。デバイスを使用しているユーザーは、それでもアクセスを拒否できます。

カメラ撮影では、`apple.permissions.NSCameraUsageDescription` にローカライズされた空でない利用目的を指定します。Android では、パッケージの `android/AndroidManifest.xml` にリテラルの `uses-permission` として `android.permission.CAMERA` を宣言し、`android.permissions` で承認します。フォアグラウンドのリクエストからアクセス権限を要求してください。たとえば、Swift では `try await self.context.request(.camera, for: call)`、Kotlin では `context.requestPermission("android.permission.CAMERA")` を呼び出します。

Apple では、`media.microphone` には `apple.permissions.NSMicrophoneUsageDescription`、`photos.library` には `apple.permissions.NSPhotoLibraryUsageDescription` にそれぞれ空でない利用目的が必要です。

選択された利用目的を変更するには、新しいネイティブリリースが必要です。

`exact check ios` を実行して、選択されたプロバイダーが `Info.plist` から除外している `apple.permissions` のキーを確認できます。警告でチェックを失敗させるには `--strict` を使用してください。

Apple では、`self.context.present(call)` を使用してプレゼンターと 1 回限りのリプライを受け取ります。専用のコールバックチャネルには `withSDKResult` を使用してください。コールバックの登録解除またはビューを閉じるクリーンアップコードを返します。ブラウザ認証では、`requires auth.redirect` を宣言し、`host.ios.urlSchemes` または `host.macos.urlSchemes` に専用のコールバックスキームを登録します。`self.context.authenticate(call, start: url, callback: redirect)` を使用してください。選択されたプロバイダーは、未完了のリクエストのためにそれらのスキームを予約します。Mac アプリがこのグラント（grant）を使用し、`host.macos.urlSchemes` を省略した場合、互換性のためにそのカスタムプロトコルハンドラがコールバックとして機能します。

`authenticate` がレスポンスを拒否した理由を調べるには、Swift プロバイダーで `ModuleCallError.declaredRefusal(let reason)` をキャッチします。ホストが読み取れる URL を取得できなかった場合、理由は `Missing authorization response` になります。検証に失敗した URL については、ホストは URL やパラメータ値を含まない固定コードを返します。

- `CallbackFragment` は、サービスが `state` をフラグメントに配置した場合であっても、URL にフラグメントが含まれていることを意味します。Exact はクエリ内の `state` を期待します。
- `StateMismatch` は、クエリに `state` が欠落しているか一致しないことを意味します。`DuplicateState` は、複数の `state` パラメータが含まれていることを意味します。
- クエリを取り除いた後、ホストは完全一致するコールバック URL を要求します。末尾のスラッシュ 1 つだけの違いでは `CallbackTrailingSlashMismatch` が返されます。その他のアドレスの違いでは `CallbackMismatch` が返されます。

Android では、`context.present(intent)` は結果コードとオプションのデータを持つ `ExactActivityResult` を返します。オブザーバーを解放するには `context.onStop` を使用してください。別個の描画サーフェスを持つウィジェットでは、ファクトリで `separateSurface = true` を宣言します。テスト済みの配置とリトライ動作については、[スキャナーのトライアル](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/android/hybrid/tests/fixtures/scanner/DEVICE.md) を参照してください。

Web の `present` オペレーションは、第 2 引数で呼び出し元の document と abort signal を受け取ります。UI にはその document の window を使用してください。各ライブルートは保留中のプレゼンテーションを所有します。最初のプレゼンテーションが未完了の間に 2 つ目を開始すると、ビジーエラーが返されます。

Linux では、`Presentations` の `present` オペレーションはモーダル GTK ダイアログには `Editor`、`clipboard.write` には `WriteText`、`media.camera` には `RequestCamera`（`super::api` から再エクスポート）を返します。カメラへのアクセスが許可された後、モジュールのビューは `events.camera(mode, receive)` を呼び出してフレームをストリーミングしたりバーコードをスキャンしたりします。保留中のプレゼンテーションがある間に 2 つ目を開始すると、ビジーエラーが返されます。

### iOS でルートを記録する

フォアグラウンドの位置情報では、`module.contract` で `requires geolocation` を宣言し、アプリの `grants` で `geolocation` を承認して、空でない `apple.permissions.NSLocationWhenInUseUsageDescription` を指定します。`requestWhenInUseAuthorization()` を呼び出し、プロバイダー内で拒否された場合を処理してください。

**画面ロック中の記録は、実機の iPhone では未検証です。** ユーザーがフォアグラウンドで開始する記録をテストするには、[TrackProbe の例](https://github.com/expo/exact/tree/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apple/tool/tests/fixtures/track-probe) に倣ってください。記録プロバイダーで両方の要件を宣言します。

```text
module:
  requires geolocation
  requires geolocation.background-updates
  present start() -> string
  present stop() -> string
  stream samples: string loss-tolerant(32)
```

`app.json` で両方の名前を承認し、画面ロック後に何が起こるかを説明してください。

```json
{
  "grants": ["geolocation", "geolocation.background-updates"],
  "apple": {
    "permissions": {
      "NSLocationWhenInUseUsageDescription": "Record your route while the screen is locked, until you press Stop."
    }
  }
}
```

ビルダーはレコーダーをリンクするときに `UIBackgroundModes` に `location` を追加します。`host.ios.backgroundModes` には含めないでください。最後のレコーダーを削除するときは、追加のグラント（grant）も削除してください。地図では引き続き `geolocation` を使用できます。記録の追加や利用目的の変更には、新しいバイナリが必要です。

Start には `present` オペレーションを使用します。`self.context.present(call)` でライブのフォアグラウンドセッションを確認し、更新を開始する前に認可を再確認してください。スケジュールされたウェイクや終了後の再開時には決して開始しないでください。常に許可（Always authorization）は拒否されます。Stop、権限の取り消し、および `destroy()` で更新を停止してください。

このモードはアプリ全体に適用されます。承認されたレコーダーのみが有効にする必要があります。フォアグラウンドビルドで同じ Swift ソースを再利用する場合でも、代入をガードしてください。このモードなしでフラグが true になると、[Core Location はアプリを強制終了します](https://developer.apple.com/documentation/corelocation/cllocationmanager/allowsbackgroundlocationupdates)。`exact check ios` は宣言をチェックするため、すべての Swift 代入を検出することはできません。

```swift
let modes = Bundle.main.object(forInfoDictionaryKey: "UIBackgroundModes") as? [String]
manager.allowsBackgroundLocationUpdates = modes?.contains("location") == true
```

すべてのサンプルが重要な場合は、プロバイダーで有界な `lossless(n)` ストリームまたはバッファを使用してください。サンプルのドロップが許容される場合は、`loss-tolerant(n)` を使用します。`latest-value` ストリームは `CADisplayLink` でフラッシュされますが、これは画面がロックされている間一時停止します。

## アプリ内でリンクを開く

アプリを起動したり既存のセッション内で画面を開いたりできるカスタムリンクのために、`app.json` でアプリルートを宣言します。

```json
{
  "protocol_handlers": [
    { "protocol": "orders-demo", "url": "/open?source=%s" }
  ]
}
```

Contract で `/open` ルートを宣言します。そのルートがアクティブなときに `searchParam(top(nav), "source")` で元のリンクを読み取ります。クエリパラメータはスラッシュ、内部クエリ、およびフラグメントを保持します。パスパラメータはデコードされたスラッシュを拒否します。リンクは外部入力として扱ってください。新しいオペレーションを開始する前に、その内容を検証してください。

認証コールバックは別のスキームに分けてください。リンクによって前のプロセスのオペレーションを再開することはできません。受信したアクティビティ、シーン、またはウィンドウがナビゲーションを所有します。

## ネイティブ編集後に再ビルドする

同じ開発ビルドコマンドと出力ディレクトリを使用してください。アプリが引き続き同じホスト機能を必要とする場合、ビルダーは Swift や Kotlin の編集、またはプロバイダーリストの変更に対してホストを再利用できます。新しいサービス、SDK、コンパイラ、またはターゲットには新しいビルドが必要になる場合があります。ビルドは引き続き現在のアプリをリンクしてパッケージ化します。新しい成果物を起動して変更をテストしてください。

これは、対象となるスタンドアロンの Apple 開発ビルドおよび Android ホストクラスに適用されます。Apple リリースビルドおよび一部のホストの組み合わせでは、フルビルドが維持されます。計測された範囲については、[LLP 1172.008.002](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/llp/1172.008.002-reusing-the-native-host.rfc.md) を参照してください。

[Stocktake の例](/exact-docs-ja/docs/examples/stocktake/) では、モジュールごとに 1 つの共有 Swift プロバイダーと、同じ外部ライブラリを持つ 2 つの Android モジュールを使用しています。`apple/` 内のファイルを変更すると、両方の Apple ターゲットが再ビルドされます。リソース、フレームワーク、およびパッケージ依存関係は、適切なプラットフォームディレクトリの下に配置してください。

## アップデートを確認する

パッケージをリストすると利用可能になります。実行時に使用されるインポートによってそれが選択されます。後のアップデート用にパッケージを含めるには、`app.json` の `link` の下にも完全な ID を記載してください。選択されたパッケージのすべてのパブリックメンバーは、ターゲットのリンクサーフェスに入ります。すべてのグラント（grant）がすでに承認されている必要があります。

iOS では、最後の実行時インポートを削除し、ローカルパッケージをプロジェクトに残すことができます。他にネイティブリンクを必要とするものがなければ、開発ビルドは再び事前ビルド済みテンプレートを使用できます。未使用の `link` エントリとネイティブ設定を削除してください。`modules/` には、宣言されたパッケージディレクトリとオプションの `Package.resolved` ファイルのみを残してください。

ネイティブアップデートの場合は、元の署名済み成果物から `ExactModules.json` を取得してください。そのファイルをリリースベースラインとして保管します。更新されたアプリディレクトリから、その成果物のターゲットに置き換えて次のコマンドを実行します。

```sh
exact module inspect ios --receipt candidate.json
exact push --check --recovery ExactModules.json --candidate candidate.json
```

最初のコマンドは新しいファイルを作成します。2 番目のコマンドはローカルで互換性をチェックします。アプリをアップロードしたり、どちらのファイルの送信元を認証したりすることはありません。異なるアプリ、ターゲット、パブリックコントラクト、実装、または新しいグラント（grant）には、新しいネイティブリリースが必要です。プロトコルハンドラの追加や宛先の変更も同様です。アップデートでは、パッケージを削除したり、すでにリンクされているパブリックな兄弟要素の使用を開始したりできます。

Web では、サイト全体を一括で公開し、開いているページのために以前のハッシュ付きアセットを利用可能な状態に保ってください。ロールバックも公開物全体を一括で行います。
