---
title: "セキュリティの設計思想"
description: "脅威モデル、信頼境界、現在稼働しているセキュリティ制御、および今後の計画を確認します。"
---
Exact は、宣言的 UI（Contract）および型付きアプリケーションロジックを、共有の Rust エンジン、ネイティブプラットフォームホストによって適用される保持シーン（retained scene）、および Web 上の最小限のコンパイル済み DOM 出力へとコンパイルします。

このページでは、Exact のセキュリティ設計の背後にある原則を示し、攻撃者モデルと信頼境界を定義し、現在稼働している制御とまだどのホストにもリンクされていないクレート、およびロードマップ上の設計を区別したうえで、Exact が形式検証と自動テストをどのように組み合わせているかを説明します。脆弱性情報の開示手順については、[Expo のセキュリティポリシー](https://expo.dev/.well-known/security.txt)を参照してください。

## 原則

1. **攻撃対象領域を縮小します。**
   最も強力な制御とは、そもそもリンクされないコードです（[`rules/RULES.md`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/rules/RULES.md)）。すべてのオプショナルなサブシステムは独立したリンク単位となっています。ネイティブアプリは実際のプラットフォームビュー上に Rust コアを搭載して出荷され、組み込みブラウザエンジン、JavaScript JIT、サーバーサイドスクリプトランタイムは含まれず、未使用時には JavaScript VM やアップデートクライアントもリンクされず、開発用フックも別のリンク単位に分離されます。

2. **あらゆる場所でケーパビリティ（capability）セキュリティを強制します。**
   権限は明示的に保持して受け渡すものであり、暗黙的（ambient）に存在することはありません。ビューは純粋な型付き宣言であり、I/O や作成者がアクセスできる生 HTML シンクを持たず、スキーマから生成された境界を越えてやり取りされます。外部 I/O は `grants/` においてデフォルト拒否とされ、JavaScript より下層で強制され、プロセス全体の可変状態（state）を一切持たずにセッション単位でスコープが限定され、ランナーが発行する非同期のケーパビリティ（capability）によってゲート制御されます。Exact は、リソース制限付きでロックダウンされた VM 内の独自 Rust 製 JavaScript エンジン `ibex3`（[`expo/ibex3`](https://github.com/expo/ibex3) で開発）上で TypeScript を実行し、パッケージ単位のオブジェクトケーパビリティバインディングと失効機構の立ち上げを進めています。

3. **証明できるものはすべて証明します。**
   コアとなる意味論や検証器の性質を数学的に記述できる箇所では、テストのみに頼るのではなく Lean 4 で証明を行います。Contract には、型健全性、トランザクション則、ローワリング、およびコンポーネント展開を証明する機械検証済みの Lean 4 形式意味論があり（[`semantics/README.md`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/semantics/README.md)）、Exact 2 からコピーされた式 VM には Charon/Aeneas 抽出による証明があります（[`semantics/vm-extract/README.md`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/semantics/vm-extract/README.md)）。また、[`expo/ibex3`](https://github.com/expo/ibex3/tree/main/formal/aristotle) では、Lean 4 モデルと並行して Harmonic の **Aristotle** を使用し、コードレベルのリリースバイナリ検証監査を実行しています。

4. **証明できない領域すべてに対して AI と自動化を積極的に活用します。**
   形式証明の対象外となるすべての領域は、決定論的な自動化と AI レビューによって継続的に検証されます。これには、Lean 4 オラクルに対する差分テスト（`engine/core-difftest/`、`semantics/`）、実行可能なコントラクトモデルおよびホストレスのスケジュールエクスプローラー（[`model/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/model/README.md)、[`explore/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/explore/README.md)）、`delivery/` における 84 件のミューテーション型シード欠陥パッチ（[`delivery/tests/seeds/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/delivery/tests/seeds/README.md)）、AI によるコード作成と複数ファミリーの AI によるコード変更レビュー、そして自動化されたマージキュー検証ゲートが含まれます。

---

## Exact におけるセキュリティの考え方

アプリケーションフレームワークは通常、レイヤーの積み重ねによってセキュリティ上の負債を蓄積します。デスクトップでは組み込みブラウザエンジンに JIT コンパイラと OS スクリプトランタイムが重なり、Web では DOM 全体へのスクリプト実行モデルと手動で維持されるヘッダーが使われ、モバイルではネイティブマニフェストやサードパーティモジュールが散在します。各レイヤーが脆弱性の対象領域を広げ、セキュリティの担保が時間とともに陳腐化するアプリごとのチェックリストへと押しやられてしまいます。

Exact はセキュリティに 2 つの軸でアプローチします。すなわち **アーキテクチャ**（攻撃対象領域を縮小し、暗黙的権限を排除する）と **保証（assurance）**（コアとなる不変条件を数学的に証明し、それ以外のすべてを継続的にテストする）です。

- **Pay-for-what-you-use 方式のリンク単位。** 静的な Web ページはスクリプトを一切含まない HTML にコンパイルされます。JavaScript ロジックを持たないネイティブアプリは JavaScript VM をリンクしません。OTA（over-the-air）配信を使用しないアプリはアップデーターをリンクしません。未使用の機能はバイト数も攻撃対象領域もゼロになります。
- **型付き境界とセッション分離。** 境界を越えるレコードは単一のスキーマから生成され、非同期処理の完了通知はセッション・世代・所有者・クラスを識別するランナー発行のケーパビリティ（capability）経由でのみ受け入れられます。また、可変状態（state）（ファイルシステムルート、ファイルロック、シークレットリース）はセッション所有となり、プロセス全体のグローバル変数は一切持ちません。
- **配信とツール群にまたがる単一の信頼モデル（`trust/`、`delivery/`）。** リリースバンドルとツールチェーンのダウンロードは、`#![forbid(unsafe_code)]` を指定した TUF 由来のルートチェーン検証器を共有します。
- **実装状況の明確な開示。** Exact は現在活発に開発中の初期プレビューです（[README.md](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/README.md)）。セキュリティ評価においては、稼働中のホストが現在強制している制御、ツリー内でビルドおよびユニットテスト済みだがまだリンクされていない機能、そしてロードマップに残っている項目を正確に把握することが不可欠です。

---

## 攻撃者モデルと信頼境界

### スコープ内の攻撃者

1. **偶発的なアプリケーションバグ。** 未エスケープのビューデータ、安全でない URL スキーム、オープンリダイレクト、パストラバーサル、過剰な権限を持つマニフェスト、または本番用フラグの設定漏れ。
2. **侵害された純粋 JS 依存関係。** アプリケーションの TypeScript からインポートされた悪意ある、または乗っ取られたパッケージが、グラント（grant）されていないファイルの読み取り、リストにないオリジンへのデータ持ち出し、動的コード評価、あるいは暗黙的な OS API の悪用を試みるケース。
3. **悪意あるネットワークピアおよび信頼できないコンテンツ。** 内部エンドポイントへクロスオリジンの `3xx` リダイレクトを返すリモート API、データから UI への境界を越える不正なペイロード、または UI に描画される信頼できない Markdown およびリンク（モデルが生成したテキストを含む）。
4. **侵害されたアップデート配信元またはオンラインのリリース署名鍵。** 改ざん・リプレイ・ダウングレード・権限昇格を行うバンドルを配信する攻撃者、またはオンラインの targets 署名鍵を窃取した攻撃者。
5. **開発ツールに対する localhost およびクロスオリジン攻撃。** ローカルの Studio サーバーに対して DNS リバインディング、CSRF、またはシンボリックリンクトラバーサルを試みる悪意ある Web ページ。

### スコープ外（Exact ではなく OS または外部レビューによって強制）

1. **同一プロセス内の C/C++ または `unsafe` FFI におけるメモリ破壊。** ネイティブホストは **単一の OS プロセス** 内で動作し、プラットフォーム SDK、C/C++ ライブラリ（SQLite や JavaScript エンジンのネイティブ部分など）、および限定された `unsafe` Rust FFI 境界（`filesystem/`、`fs/`、`secrets/`、`apple/auth/`、`js/ibex/`、ネイティブホストシム）をリンクします。プロセス内でのメモリ破壊を悪用した攻撃は Rust のグラント（grant）チェックを回避するため、OS サンドボックスが最終的なフォールバック境界となります。
2. **悪意あるファーストパーティネイティブコード。** アプリにリンクされたカスタム Rust クレート、Swift/Kotlin モジュール、またはネイティブビューのエスケープハッチはプロセス全体の権限で実行されます。
3. **侵害されたホスト OS または特権を持つローカル攻撃者。** 侵害されたカーネルや root ユーザーからデータや鍵を保護することは Exact では不可能です。

### 信頼境界

| 境界 | 想定される保護 | 強制メカニズム |
|---|---|---|
| **ビューレイヤー（Contract）** | ビューレイヤーの XSS、生 HTML インジェクション、型付けされていないデータの UI への到達 | 純粋な静的 Contract ビュー、スキーマ生成境界、閉じた型適合、純粋 Rust 製 Markdown パーサー（`markdown/`） |
| **アプリケーション I/O（`grants/`）** | グラント（grant）されていないネットワーク外部送信、リダイレクト経由の SSRF、パストラバーサル、シンボリックリンク/TOCTOU エスケープ | データシームおよびモジュールドア全体で Rust により強制されるデフォルト拒否の `grants/`。ビルドツール向けの `filesystem/` およびアプリホストには未リンクの `fs/` における dir-fd と Windows ハンドル相対ファイル走査 |
| **JavaScript 実行** | 動的コード評価、暗黙的な OS/ランタイムアクセス、パッケージ間のケーパビリティ（capability）漏洩 | ビルド時の静的チェック（`js/admit/`、暫定）。`js/ibex/` はヒープと実行時間を制限し、組み込みオブジェクトを凍結し、`eval` と `Function` を無効化し、現在のホストでは生のファイル・ネットワーク・環境キャリアを一切公開しません。`js/ibex/` 内のケーパビリティ・グラント（grant）キャリアはツリー内でテスト済みでホストとの接続待ちであり、`ibex3` におけるパッケージ単位のオブジェクトケーパビリティ隔離はロードマップ上にあります |
| **Web ドキュメント境界** | スクリプトインジェクション、インラインスクリプト実行、無許可ワーカー | 最小限のコンパイル済み DOM + ドキュメントごとの SHA-256 `script-src` および `worker-src` CSP（`web/src/chunk_policy.rs`）。グラント（grant）由来の `connect-src` を計画中 |
| **ネイティブ OS プロセス** | 侵害されたアプリコードによるユーザーファイル、ハードウェア、または他アプリへのアクセス | プラットフォームの OS サンドボックス（iOS/Android アプリサンドボックス、有効化時の macOS App Sandbox）。**デスクトップ Linux および Windows には OS プロセスサンドボックスなし** |
| **署名付き配信とツールチェーン（`trust/`、`delivery/`）** | 改ざんされたアーティファクト、ロールバック、フリーズ/リプレイ、グラント（grant）拡張 | `#![forbid(unsafe_code)]` を指定した TUF 由来のルートチェーン検証（`toolchain/` で有効）。バイナリグラントエンベロープ（`BinaryEnvelope`）を備えた `delivery/` は、Apple（iOS および macOS）、Android、Linux、Web アプリにおけるオプショナルなリンク単位です |

---

## このコミット時点におけるセキュリティ制御の状況

Exact は現在活発に立ち上げ中の段階にあるため、セキュリティ制御は次の 3 つの明確なティアに分類されます。

| ティア | サブシステム | 正確なステータス |
|---|---|---|
| **1. 現在のホストまたはツールで稼働中** | `grants/`、`filesystem/`、`session/`、`markdown/`、`web/src/chunk_policy.rs`（`script-src`、`worker-src 'none'` / `'self'`）、`trust/` + `toolchain/`、`studio/server/`、`js/admit/`、`js/ibex/`（VM 制限、組み込みオブジェクトの凍結、`eval`/`Function` 無効化）、`secrets/`（Linux、`apple/auth/`、auth/OAuth ドア、`engine/js-carrier/`、`local-auth`）、`delivery/`（Apple、Android、Linux、Web でオプショナル） | 現在実行されるコード内で強制されています。下記のスコープ制限に注意してください（たとえば、`js/admit/` は暫定的な静的チェックであり、アプリが `delivery/` をリンクするのはオプトインした場合のみです）。 |
| **2. ツリー内で実装・テスト済み、どのホストにも未リンク** | `fs/`（`exact-fs`）、`js/ibex/` のケーパビリティ（capability）・グラント（grant）キャリア（`CapSecSession`）、`BuildAuthority`（`plan/analysis/src/delivery.rs`）、`secrets/` の Windows 資格情報マネージャーバックエンドと Android バックアップ除外 XML チェッカー、`web/src/chunk_policy.rs` の `worker-src blob:` および `build_document_csp_with_connect`、`semantics/vm-extract/` | それぞれのクレート内でビルドおよびテストされていますが、現在の本番ホストからの呼び出し元はゼロです。`semantics/vm-extract/` が対象とするのは Exact 2 からコピーされた VM（どのホストもリンクしていません）であり、`engine/core-eval/` は対象外です。 |
| **3. 計画中または立ち上げ中** | `ibex3` でのパッケージ単位のオブジェクトケーパビリティ（capability）隔離、本番ビルドにおける開発専用ネットワークグラント（grant）の拒否、Android Keystore 認証情報バックエンド、グラント（grant）由来の Web `connect-src` / `default-src` / `Permissions-Policy`、カバレッジガイド付きファジング | `ibex3` は [`expo/ibex3`](https://github.com/expo/ibex3) で開発されており、完全な Test262 および未改変の JavaScript SDK スイートに対する検証はまだ完了していません。 |

---

## コアアーキテクチャと稼働中の制御

### メモリ安全性と最小リンク単位

- **安全な Rust コア。** `plan/`、`kernel/schema/`、`kernel/style/`、`motion/`、`route/`、`markdown/`、`session/`、`trust/`、`delivery/`、およびコンパイラライブラリクレートを含むコアクレートは `#![forbid(unsafe_code)]` でコンパイルされます。`unsafe` Rust は薄いプラットフォーム FFI 境界（`filesystem/`、`fs/`、`secrets/`、`apple/auth/`、`js/ibex/`、ネイティブホストアダプター、GPU シム）のみに制限されています。
- **単一プロセスの実態。** ネイティブホストはプラットフォームフレームワークや C/C++ ライブラリとともに 1 つの OS プロセス内で実行されます。Rust がメモリ破壊を防ぐのは `#![forbid(unsafe_code)]` クレート内部に限られ、リンクされた C/C++ 依存関係や FFI シム内部までは防げません。
- **ゼロ HTML のビューレイヤーと安全な Markdown。** Contract ビューは純粋かつ非再帰的な宣言であり、作成者がアクセスできる生 HTML シンクを持ちません。信頼できない Markdown（モデルが生成した応答を含む）は純粋な `#![forbid(unsafe_code)]` Rust（`markdown/src/lib.rs`）でパースされ、生 HTML は DOM 要素としてパースされるのではなく不活性なテキストとして扱われます。

### 現在のケーパビリティ（capability）強制（`grants/`、`session/`）

- **デフォルト拒否のグラント（grant）（[`grants/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/grants/Cargo.toml)）。** コンパイラ（`contract/cli/`）、`plan/kernel-helpers/`、データシーム（`data/seam/`）、`secrets/`、`toolchain/`、パッケージドア（`modules/door/`、`background`、`oauth`）、および `js/ibex/` 内の未リンクのケーパビリティ（capability）キャリアで使用されます。外部 I/O には明示的なグラント（grant）が必要です。`grants/` は `local-network` およびオプショナルな `development` ループバック権限をパースしますが、本番ビルドで開発専用のネットワークグラント（grant）を自動的に拒否する処理はまだ接続されていません。
- **構文的な URL マッチング範囲。** ネットワークグラント（grant）は、パース済みのオリジンタプル（`scheme`、正規化された `host`、`port`）、明示的なサブドメインワイルドカード、または明示的なスキームに一致し、`local-network` からはリテラルのクラウドメタデータエンドポイントが除外されます。ホスト名マッチングは解決済み IP のピン留めではなく構文的マッチングであり、トランスポートがホップを検証する場合にリダイレクト経由のクロスオリジン SSRF をブロックしますが、トランスポート層での IP チェックなしではそれ単体で DNS リバインディングの TOCTOU ウィンドウを排除するものではありません。
- **隔離されたファイルシステム走査。** ビルドツール（`cli/`、`contract/cli/`、`toolchain/`、`web/`）は [`filesystem/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/filesystem/Cargo.toml) を介してパスを開きます。これはパスをコンポーネントごとに検証し、Unix では `O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC | O_NONBLOCK` で所有ディレクトリファイル記述子を開き（`filesystem/src/directory.rs`）、Windows では再解析ポイントを拒否するハンドル相対の `NtCreateFile` チェックを行います（`filesystem/src/directory_windows.rs`）。[`fs/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/fs/Cargo.toml) は同じ Unix dir-fd モデルと Windows ハンドル相対モデル（`fs/src/fs.rs`、`fs/src/app_fs_unix.rs`、`fs/src/app_fs_windows.rs`）を基盤として仮想名前空間（`app:`、`doc:`、`home:`、`bundle:`）、グラント（grant）許可、選択済みドキュメントリース、およびセッション所有の `FsRoots` と `LockTable` を追加しますが、まだどのホストにもリンクされていません。
- **開発用フックの分離。** Apple の開発用リスナーは別のリンク単位（`apple/development/`）に置かれており、Apple のリリースビルドでは開発用フックが除外されます（`-D DEVELOPMENT`）。`BuildAuthority::PRODUCTION` と `BuildAuthority::development_linked()`（`plan/analysis/src/delivery.rs`、テストまたは `dev-authority` フィーチャでゲート制御）はツリー内で実装およびユニットテスト済みであり、ホストからの呼び出しを待っている状態です。

- **強化されたローカル Studio サーバー（[`studio/server/src/main.rs`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/studio/server/src/main.rs)）。** ループバックの `Origin` および `Sec-Fetch-Site` が存在する場合にチェックを強制し（重複ヘッダーおよびクロスサイトリクエストを拒否）、すべての `POST` にセッションごとのランダムなベアラートークン（`Authorization: Bearer <token>`）を必須とし、静的ファイルを `O_DIRECTORY | O_NOFOLLOW | O_CLOEXEC` でコンポーネントごとに走査します。

### Web CSP の現状と計画（`web/src/chunk_policy.rs`）

- `web/src/chunk_policy.rs` の両方のドキュメントビルダーは、各インラインスクリプトを SHA-256 ハッシュで指定し、`object-src 'none'`、`base-uri 'none'`、および `frame-ancestors 'self'` を設定します。分割パブリケーション（split publication）は `worker-src 'none'` を出力し、ライブ Markdown リーダービルドは（Web ソースワーカーが宣言されている場合に）`worker-src 'self'` または `worker-src 'none'` に加えて `'wasm-unsafe-eval'` を出力します。
- `worker-src blob:`（`links_verified_workers`）分岐および `build_document_csp_with_connect`（明示的な接続先オリジン）は `web/src/chunk_policy.rs` に存在してユニットテスト済みであり、本番接続待ちです。グラント（grant）から `connect-src`、`default-src`、および `Permissions-Policy` を導出する機能も計画されています。

---

## 署名付き配信と認証情報ストレージ

### 統合された信頼モデルと署名付き配信（`trust/`、`delivery/`）

- **`toolchain/` で有効、アプリホストではオプショナル。** [`trust/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/trust/src/lib.rs)（`#![forbid(unsafe_code)]`）は現在 `toolchain/` 内の署名付きツールチェーンメタデータを検証します。[`delivery/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/delivery/src/lib.rs)（`#![forbid(unsafe_code)]`）は `trust/` 上に構築され、アプリアップデートを担います。ホストはこれをオプショナルにリンクします。iOS および macOS の `apple/delivery/`、Android セッションの `delivery` フィーチャ、Linux ホストの `signed-updates` フィーチャ、そしてオプトインの Web ビルド（`web/src/delivery.rs` がビルド時に `delivery.json` を検証し、グラントエンベロープおよびロールバックのチェックを備えた WebCrypto Ed25519 TUF 検証器である `web/src/delivery.js` を添付します）が該当します。Windows およびターミナルホストは `delivery/` をリンクしません。
- **設計上の保証:**
  - 上限付きのメタデータサイズ（`ROOT_LIMIT`、`TARGETS_LIMIT`、`TIMESTAMP_LIMIT`）、制限された鮮度ウィンドウ、単調増加のシーケンス下限、およびオフライン閾値ルートローテーションを備えた TUF 由来のルートチェーン検証（`verify_root_chain`、`verify_release`）。
  - Unix 上でのアトミックな dir-fd 世代ステージング（非 Unix 環境ではパスおよびシンボリックリンクメタデータのチェック）、クラッシュループの検出とロールバック（`BootId`、`CrashMarker`）、および署名済みネイティブバイナリが許可する範囲を超えてグラント（grant）を拡張するアップデートを拒否する不変のバイナリグラントエンベロープ（`BinaryEnvelope`）。
- **署名鍵の侵害モデル:** オンラインの targets 署名鍵が侵害された場合、攻撃者はバイナリの既存グラントエンベロープの範囲内で完全な実行権限（グラント（grant）されたオリジン、シークレット、およびローカルユーザーデータへのアクセス）を獲得します。オフラインの閾値ルート鍵により復旧が分離されているため、運用者は新しいバイナリを出荷せずに侵害された targets 鍵をローテーションおよび失効させることができます。OTA アップデートを必要としない高保証アプリは、delivery リンク単位を完全に省略できます。

### プラットフォームの認証情報ストレージ（`secrets/`）と保存データ

- **[`secrets/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/secrets/src/lib.rs):** 型付き認証情報トレイト（`TypedBackend` および `LeasedBackend`）を定義し、`UnavailableBeforeFirstUnlock` とシークレットの不在（`Ok(None)`）を型付きエラーで区別します。現在、`secrets/` は明示的にログ記録される `0600` ファイルフォールバック付きの Linux Secret Service ストア（`host/linux` の `account` フィーチャ下でオプショナルにリンク）を提供し、`apple/auth/`、`apple/account-origin/`、`engine/js-carrier/`、`auth/door/`、`auth/oauth/`、および `modules/packages/local-auth` のバックエンドを担っています。デバイスの初回ロック解除後に開き、他デバイスへコピーされない Apple Keychain ストアは独立したリンク単位 `apple/auth/` であり、サインインを行うアプリによってのみリンクされます。`WindowsCredentialBackend`（`TypedBackend` のみ、`secrets/src/windows.rs` 内、`host/windows/` からは未リンク）および Android バックアップ除外 XML バリデーター（`secrets/src/lib.rs` 内、`android/` には未接続）はツリー内でのテストのみであり、`secrets/` や `android/` にはまだ Android Keystore バックエンドが存在しません。
- **ローカルの保存データ:** SQLite または `app:/data` に保存されるアプリケーションデータは、アプリケーション層では暗号化 **されません**。保存時の機密性は OS のフルディスク暗号化とプラットフォームのファイル保護に依存します。認証情報やトークンは通常のアプリファイルやログではなく、OS の認証情報保管庫（`secrets/`）に保存してください。

---

## JavaScript の隔離と `ibex3`

- **暫定的な静的チェック（`js/admit/`）:** `js/ts-build/` はビルド時に `js/admit/` を実行します。これは実行時隔離への置き換えが予定されている静的なトークン禁止リストに依存しているため、単独のセキュリティ境界ではなく暫定チェックとして扱ってください。
- **現在の `ibex3` キャリア（`js/ibex/`）:** ネイティブホスト（Apple、Android、Linux、およびターミナル）は `js/ibex/` を通じて `ibex3` 上でアプリの TypeScript を実行します（`host/windows/` は `js/ibex/` をリンクしません）。現在、`IbexAppCarrier` は VM 封じ込めとして、ヒープ上限（デフォルト 64 MiB）、ウォールクロックタイムアウト（デフォルト 2,000 ms、0 に設定時は 5,000 万命令の fuel バックストップ）、組み込みオブジェクトの凍結、および `eval` と `Function` の無効化を強制しています。実行中のホストにはケーパビリティ（capability）リゾルバーがアタッチされておらず、生のファイル、ネットワーク、環境、またはネイティブモジュールのキャリアをアプリの JavaScript に直接公開しません（プレリュードの `console`、`crypto`、Web Events、オプショナルな `Intl`、および宣言された `local/*` プラン呼び出しのみ）。グラント（grant）チェック付きのケーパビリティ（capability）キャリア（`CapSecSession`、`ExactFsCarrier`、`ExactHttpCarrier`、`ExactEnvCarrier`、`ExactNativeModuleCarrier`）は `js/ibex/` 内に存在し、クレートのテストに合格しており、ホストとの接続待ちです。
- **`ibex3` におけるオブジェクトケーパビリティ（capability）モデル:** [`expo/ibex3`](https://github.com/expo/ibex3) の[ケーパビリティセキュリティ RFC](https://github.com/expo/ibex3/blob/main/llp/0006.005-capability-security-model.rfc.md) では次を定義しています:
  - **ロックファイル固定の `PackageId` ごとのコンパイル時レキシカルケーパビリティバインディング:** パッケージは明示的な `exact:*` 仮想インポート（またはオプトインの `inject_globals`）を通じてのみケーパビリティ（capability）を受け取り、パッケージ間のインポートエッジ許可リストとパス封じ込めが適用されます。
  - **偽造不能・減衰可能・失効可能な `HostCap` ハンドル:** すべてのホストエフェクトは、ホストが発行した明示的なハンドルを経由し、ホスト所有の世代付き `CapTable` に支えられ、ホストコミット前に同期的な `RevocationEpoch` チェックを受けます。
  - **強化された組み込みオブジェクトとランタイムコンパイラ不在:** `lockdown_intrinsics` は基本オブジェクトを凍結し、`Function.prototype.constructor` は `ForbiddenGlobal` をスローし、レガシーなグローバル `RegExp.$1–$9` チャネルは存在せず、本番ランタイムバイナリには JavaScript パーサーやコンパイラが一切リンクされません。
- **率直なトレードオフ: 独自 VM のリスク。** 実戦で鍛えられたサードパーティ製 JavaScript エンジンをカスタム VM（`ibex3` は独自のガベージコレクタ、`mmap` メモリケージ、`.ibc` バイトコード検証器、および C ディスパッチループを備えます）に置き換えることは、既存エンジンの CVE への対処を、**新たなカスタム VM のメモリ安全性リスク**と引き換えることを意味します。`ibex3` が本番アプリで信頼できない、あるいはサードパーティの JavaScript 依存関係を実行する前にこのリスクを解消するには、完全な Test262 および SDK 準拠、バイトコード検証器・GC・組み込み関数の継続的なカバレッジガイド付きファジング、サニタイザおよび GC ストレステスト（`ASan`/`UBSan`）、重要な検証器および値の不変条件の形式検証、そして外部サードパーティによるセキュリティレビューが必要です。

---

## 形式検証（Lean 4、Charon/Aeneas、および Aristotle）

Exact では、**言語/VM の正当性証明** と **セキュリティ制御の証明** を明確に区別しています。

### このリポジトリで Lean 4 により機械検証されている内容

- **Contract 言語セマンティクス（[`semantics/README.md`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/semantics/README.md)）:** 機械検証済みの Lean 4 による操作的・ビッグステップ・公理的セマンティクスの定義と証明、型健全性（`StepSound.lean`、`BootSound.lean`）、トランザクション則、IEEE-754 binary64 丸め、コンパイラのローワリング、およびコンポーネント展開を含みます。これらは**言語およびコンパイラの正当性**を証明するものであり、`grants/`、`fs/`、`trust/`、`delivery/`、あるいは Web CSP を証明するものでは**ありません**。
- **抽出された式 VM（`semantics/vm-extract/`）:** Exact 2 からコピーされた Rust 式 VM（`semantics/vm-extract/src/machine.rs`、現在はどのホストもリンクしていません）を Charon と Aeneas を介して Lean 4 に抽出し、証明ファイル内に `sorry` を含まず標準的な Lean 公理のみを用いて `Contract/Vm.lean` に対するリファインメントを証明します。ここで重要な境界が 2 点あります。
  1. この抽出は `machine.rs` をモデル化された `Val`/`Host` 型でインスタンス化するものであり、パニックの不在を証明するものでは**ありません**。[`copied/semantics.toml`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/copied/semantics.toml) において、`vm-extract` はピン留めされた `CHARON` バイナリを必要とし、存在しない場合は利用不可（`exit 77`）と報告します。
  2. Exact 独自の評価器（`engine/core-eval/`）はコピーされた `machine.rs` とは別個のものであり、Charon/Aeneas による抽出ではなく差分テスト（`engine/core-difftest/`）によって検証されています。

### `expo/ibex3` における Harmonic Aristotle 監査

兄弟リポジトリである [`expo/ibex3`](https://github.com/expo/ibex3) では、`expo/ibex3` の Lean 4 オラクル（`formal/IbexFormal/`）とあわせて Harmonic の **Aristotle** を使用し、x86-64 リリースバイナリのコードレベル検証監査を実行しています。監査結果は [`formal/aristotle/`](https://github.com/expo/ibex3/tree/main/formal/aristotle) 配下にアーカイブされています（`expo/ibex3` コミット `4aad5cc` にピン留め）。

- **`ibex3-value-encoding`（`crates/ibex-value`）:** 7 件中 6 件の性質を証明しました。1 件の非正規即値（`SmallValue(47)`）を反証し、1 件のポインタアライメント問題（`HeapPtr32(1)`）を検出しており、いずれも修正済みで `main` 上でリグレッションテストが行われています。
- **`ibex3-aot-loop-fuel-v3`（`crates/ibex-aot`）:** 3 件中 3 件の具体的な部分正当性およびゼロ UB の証明に加え、200 万件のランダム化差分ケースを実施しました。2 件の指摘事項は `main` で修正済みです。
- **`ibex3-bc-verifier-v3`（`crates/ibex-bc`）:** 6 件中 6 件のコア安全性性質を証明しました。3 件の具体的なベリファイア境界バグ（`code_within_code_section`、`exception_handler_try_end_boundary`、`name_str_in_bounds`）を反証し、3 件すべて修正済みで `main` 上でリグレッションテストが行われています。

これらの Aristotle 実行結果は **`expo/ibex3` における特定時点のアーカイブ済みリリースバイナリ監査**であり、このリポジトリにおける継続的な CI ゲートではありません。

---

## 証明できない領域のための AI と自動化

### 決定論的検証と敵対的テストスイート

- **Lean 差分テスト（`semantics/`、`engine/core-difftest/`）:** スクリプト化およびランダム化されたプログラム全体で、出荷される Rust 実行系と Lean 4 セマンティクスオラクルを比較します。
- **実行可能モデルとホストレスエクスプローラ（[`model/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/model/README.md)、[`explore/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/explore/README.md)）:** 実クロックや UI スリープを使用せずに、スケジュール、キャンセル、および非同期インタラクションを決定論的に探索します。
- **84 個のシード欠陥変異パッチ（[`delivery/tests/seeds/`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/delivery/tests/seeds/README.md)）:** 84 個の具体的なセキュリティリグレッション（署名チェックのバイパス、シンボリックリンクや FIFO のオープン、単調性や鮮度下限の欠落、グラント（grant）エンベロープの弱体化など）を意図的に `delivery/` に注入し、テストスイートがすべての欠陥を捕捉することを検証します。
- **残存するギャップ: カバレッジガイドファジング。** バイナリデコーダ、Markdown/CSS パーサ、ファイルシステムパス処理、および `ibex3` の `.ibc` ベリファイアと GC を対象とした継続的な `cargo-fuzz` / libFuzzer ハーネスは、本番ベータ版までに埋めるべき優先課題です。

### エンジニアリングワークフローとサプライチェーンガバナンス

Exact は、**AI による作成と複数モデルファミリーの AI によるレビュー**というエンジニアリングモデルで開発されています。AI エージェントがコード変更を記述し、複数のモデルファミリーにまたがる独立したブラインドパネルがアーキテクチャ、セキュリティ、および実装の変更をレビューします。Exact では意図的に `CODEOWNERS` を使用せず、すべてのコミットに対する人間の承認も要求していません。その代わり、マージの安全性は、自動化されたローカルおよびマージキューゲート、決定論的検証スイート、形式モデル、そしてシード欠陥チェックに依存しています。

Exact を評価または採用する組織は、この開発モデルを直接考慮する必要があります。

- **厳密なコミットにピン留めする。** Exact にはまだバージョン付きリリースや LTS タグがありません。特定の git リビジョンにピン留めし、ピンを進める前に差分をレビューするか、独自の検証ゲートを再実行してください。
- **ビルドをローカルで検証し、OS サンドボックスを強制する。** フレームワークのチェックアウトをピン留めされたソース依存関係として扱い、信頼境界を越えて可変ビルドキャッシュを共有しないようにし、OS サンドボックスを提供するすべての出荷ターゲットでそれを有効にしてください。

---

## アーキテクチャの比較

| 比較軸 | 組み込みブラウザ型デスクトップシェル | DOM ファースト JS Web スタック | ブリッジ型クロスプラットフォームランタイム | 手組みのネイティブプラットフォームアプリ | **Exact** |
|---|---|---|---|---|---|
| **レンダリング / JIT 対象面** | 同梱ブラウザエンジン + JS JIT + OS スクリプティングランタイム | ユーザーのブラウザ | ネイティブビュー + JS エンジン/ブリッジ | ネイティブプラットフォームツールキット | **保持型 Rust シーン + ネイティブプラットフォームビュー（`#![forbid(unsafe_code)]` コア）** + TypeScript 用の JIT なし `ibex3`、Web では最小限の DOM |
| **プロセス分離** | マルチプロセスサイト分離 + OS サンドボックス | ブラウザサイト分離 | 単一プロセス（OS サンドボックス） | 単一プロセス（OS サンドボックス） | **単一ネイティブプロセス**（モバイルおよびサンドボックス化 macOS では OS サンドボックスあり、Linux/Windows では OS サンドボックスなし） |
| **ケーパビリティ（capability） / アンビエント権限** | 最新のデフォルトはレンダラを分離するが、preload/IPC バグにより OS ランタイム全体が露出 | ブラウザオリジンサンドボックス | リンクされたネイティブモジュール経由で露出 | OS 全体へのアクセス（OS サンドボックスで制限） | **Rust で強制されるデフォルト拒否の `grants/`**、現時点では生のホスト I/O キャリアを持たないロックダウン済み `ibex3` VM、`ibex3` におけるパッケージ単位のオブジェクトケーパビリティ（capability）隔離（ロードマップ） |
| **ビューインジェクション / XSS** | DOM + 生 HTML エスケープ | DOM（デフォルトでエスケープ、生 HTML 用の回避策あり） | JS で駆動されるネイティブビュー | ネイティブビュー | **純粋で静的な Contract ビュー**、スキーマ生成境界、生 HTML シンクなし、安全な Rust Markdown |
| **Web CSP 衛生** | 手動 CSP | 手動 CSP および機能ヘッダ | 該当なし | 該当なし | **現時点でドキュメント単位の `script-src` + `worker-src` を自動生成**、グラント（grant）由来の `connect-src` および `Permissions-Policy` を計画中 |
| **検証と敵対的テスト** | 大規模ファジング + バグバウンティ + 迅速なセキュリティ対応 | ユニット / 統合テスト | ユニット / 統合テスト | コンパイラの型安全性 + テスト | **Lean 4 セマンティクス** + `vm-extract`（コピー VM） + `ibex3` の **Aristotle** 監査 + Lean 差分テスト + ホストレスエクスプローラ + **84 個のシード欠陥変異** |
| **本番環境の開発ツール** | devtools / inspect フラグの除去が必要 | 開発バンドルの除去が必要 | 開発サーバ / メニューの除去が必要 | ビルド設定の条件分岐 | **開発リスナーを別リンク単位に分離**（`apple/development/`、`-D DEVELOPMENT`）、`BuildAuthority` はツリー内に実装済みでホスト接続待ち |
| **更新と信頼** | フルバイナリ / アーカイブアップデータ | Web オリジンの再デプロイ | JS バンドルアップデータ | プラットフォームストアまたは外部アップデータ | **`toolchain/` で `trust/` が有効、`delivery/`（TUF ルートローテーション + グラント（grant）エンベロープ）は Apple、Android、Linux、Web アプリでオプション** |
| **成熟度と監査** | 成熟しているがブラウザの CVE 件数が多く迅速なパッチ適用が必要 | 成熟 | 成熟 | プラットフォームの標準手法 | **アーリープレビュー、1.0 未満、外部第三者監査は未実施、`ibex3` の独自 VM にリスクあり** |

---

## 既知の境界と 1.0 未満における留意事項

1. **未リンクおよびオプションのセキュリティクレート。** `fs/`、`js/ibex/` のケーパビリティ（capability）・グラント（grant）キャリア（`CapSecSession`）、`BuildAuthority`、および `secrets/` 内の Windows/Android 向けコンポーネントはツリー内に実装・テスト済みですが、アプリのホストにはまだリンクされていません。`delivery/` は Apple、Android、Linux、および Web ではオプションです。署名付き OTA 配信に依存する前に、アプリのビルドにそれらが組み込まれているか確認してください。
2. **不完全な Web CSP。** デプロイ時には、グラント（grant）に合わせて `default-src`、`connect-src`、`Permissions-Policy` を設定してください。また、生成されたポリシーを持たないドキュメントにはフレーミングルールを設定してください。
3. **単一プロセスネイティブ TCB（Trusted Computing Base）と独自 VM のリスク。** ネイティブアプリはリンクされた C/C++ ライブラリやプラットフォームフレームワークと単一のアドレス空間を共有し、`ibex3` は外部監査を受けていない新しい独自 VM です。デスクトップの Linux および Windows ホストには OS プロセスサンドボックスがありません。
4. **ネイティブのエスケープハッチ。** カスタムの Rust、Swift、または Kotlin コードは Exact のグラント（grant）チェッカの外部でプロセス権限をもって実行されます。手組みのネイティブアプリと同じ基準でレビューしてください。
5. **形式証明の適用範囲。** Lean 4 による証明は、Contract 言語・コンパイラの正当性、および Exact 2 からコピーされた VM（モデル化された `Val`/`Host` を用い、パニック不在証明はなし）を対象としています。`engine/core-eval/` およびセキュリティを強制するクレート（`grants/`、`fs/`、`trust/`、`delivery/`、`secrets/`）は、形式証明ではなくテストによって検証されています。`expo/ibex3` の Aristotle 実行結果は特定時点のアーカイブ済みリリースバイナリ監査であり、継続的な CI ゲートではありません。
6. **1.0 未満の成熟度とガバナンス。** Exact は MIT ライセンスのオープンソースであり、バージョン付きリリースや LTS セキュリティバックポートを行わずに AI 作成・AI レビューによる変更を通じて `main` 上で急速に変化しており、**外部の第三者セキュリティ監査をまだ受けていません**。

---

## 脆弱性の報告

セキュリティ脆弱性について公開 Issue を作成しないでください。[https://expo.dev/.well-known/security.txt](https://expo.dev/.well-known/security.txt) の開示手順に従い、Exact に関する報告である旨を明記してください。
