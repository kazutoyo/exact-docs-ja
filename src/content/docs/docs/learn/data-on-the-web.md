---
title: "Web 上のデータ"
description: "ページをファイル、TypeScript、コレクション、ネットワークリクエストに接続します。"
---
## データレイヤーと `app.ts`

アプリロジックは `Contract -> .ts -> Rust` の段階に沿って記述します。

- **宣言的な HTTP 読み取りとミューテーション:** Contract 内に `source` ブロック（`url`、`method`、`body json`、`header`）を記述し、`resource` や `mutation`（`send`）から呼び出します。
- **永続的なローカル行:** origin コレクションポートを持つホストでは、Contract の `collection` と `write` を使用します。静的公開については、[Web 上のオフラインデータ](/exact-docs-ja/docs/learn/data-on-the-web/#offline-data-on-the-web) を参照してください。
- **TypeScript (`app.ts`):** 宣言された Contract ソースごとに 1 つの名前付き純粋関数をエクスポートします。ヘルパーの共有には `import { label } from "./effects/label"` のような名前付き相対インポートを使用してください。Web では `effects/label.ts`、存在しない場合は `effects/label/index.ts` に解決されます。静的 Web ビルドでは、アプリ内のインポートされたすべての `.ts` ファイル（1 ファイルあたり最大 256 KiB）をチェックし、そのグループをブラウザー用 ES モジュールとして公開します。`import type { Name } from "./types"` や `import("./types").Name` など、型インポートのみを通じて参照される相対ファイルはシグネチャチェックの対象になりますが、公開はされません。HTTP ミューテーションや認証済みリクエストには宣言済みの Contract ソースを使用してください。キー付きリソースでは、各項目に対して同じエクスポートを呼び出せます。たとえば、`resource answers = read(id) for id in ids as shape string` は `read(id)` を呼び出し、`ids` の順序で応答を返します。

TypeScript ツールがインストールされている場合、`exact check web` と静的公開では、`contract build` と同じ生成済みソース宣言に対して選択された `app.ts` ファイルをチェックします。`greet(name)` のような呼び出しでは、`name` と `suffix` の両方を必須とするエクスポートを使用できません。2 番目の引数を渡すか、エクスポート側でオプショナルにしてください。エディターのチェックでは渡された Contract バッファーが使用されます。ツールが利用できない場合、`web.ts-check-skipped` によってシグネチャチェックがスキップされたことが報告されます。その場合でも、パブリッシャーはインポート、エクスポート、純粋性をチェックします。

### Web サインイン後に API を呼び出す

`https://app.example.org` のページでベアラートークンを必要とする API を呼び出す場合は、`https://app.example.org` 上のバックエンド経由で API を公開してください。`auth.web.kind` を `cookie-session` に設定し、`session`、`signIn`、`signOut` の各パスを指定します。バックエンドはトークンを保持し、`HttpOnly`、`Secure`、`SameSite=Lax` のセッション Cookie を設定します。ブラウザーはその Cookie をページ自身のオリジンへ送信します。バックエンドはセッションを検証し、上流の API を呼び出す際に Bearer ヘッダーを付与します。

```contract
type Profile = { name: string }

source me() -> Profile:
  url "https://app.example.org/api/me"
```

`account` という名前のリソースで `exactAccount()` を読み取り、`me()` リソースを `account.state == "signed-in"` でゲート制御してください。マニフェストだけではリクエストは匿名のままになります。書き込みは宣言済みのソースとミューテーションを使って同じバックエンドへ送信してください。Web パブリッシャーは `{secret:…}` のソースヘッダーを拒否します。

ライブ状態のドキュメント全体のすべてのルートがセッションを共有します。ルート化されたアカウントページは下書きをメモリ上に保持し、`persist` を拒否します。同一オリジンのすべてのソースと両方のアカウント POST に [ログインミドルウェア](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/web/tests/auth-cookie/login.mjs) を使用してください。このミドルウェアは API を呼び出す前に予約済みの `Exact-Login` ヘッダーを Cookie と照合し、受け入れられたすべての応答で同じログインであることを確認します。ルートを持たないページでも [バックエンド契約](/exact-docs-ja/docs/reference/app-json/data-build-and-run/#web-cookie-sessions) に従ってください。[アカウントマニフェスト](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/web/tests/auth-cookie/app.json)、[Contract での読み取りと書き込み](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/web/tests/auth-cookie/app.contract)、および [2 ルートの例](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/web/tests/auth-cookie/routed.contract) も参照してください。

### Exact 2 のデータモジュールを移植する

各 Contract ソースに対応する名前付きエクスポートを `app.ts` に用意してください。たとえば、`hello(n)` の呼び出しは `export function hello(n: number)` を選択します。共通の計算処理はローカルの TypeScript モジュールに移動してください。Web ではこれらのモジュールが ESM になります。モバイルの TypeScript ツールチェーンはアプリロジックを ibex3 向けの `.ibc` にコンパイルします。

ミューテーションは、名前付き TypeScript エクスポートから純粋な結果を要求することもできます。たとえば、`send saved = formatDraft(draft)` はアクションのコミット後に `export function formatDraft(draft)` を呼び出します。応答はミューテーションの宣言された shape に一致する必要があります。成功すると、ミューテーションはそのリソースを更新し、`then` アクションを実行します。

リソースまたはミューテーションの TypeScript エクスポートがスローまたは拒否（reject）された場合、エラーの `code` データプロパティがスペースを含まない 1〜64 文字の印字可能 ASCII 文字列（たとえば `"E_CONFLICT"`）であれば、それが `Failure` の `code` になります。それ以外の場合、コードは `"error"` になります。読み取るには `match failure(saved) { case some(x) => x.code, case none => "" }` を使用します。

宣言済みの HTTP ソースが 200〜299 以外のステータスを返した場合、JSON ボディのトップレベルに空でない文字列 `reason` があれば、それが `Failure` の `reason` と `code` の両方になります。それ以外の場合、`reason` は `""`、`code` は `"error"` になります。`{"reason":"duplicate_post"}` を含む 409 応答では、両方が `"duplicate_post"` になります。ソースの `pointer` は失敗時のボディには適用されません。

認証済みの各書き込みを古い `answer` ディスパッチャーから宣言済みの HTTP ソースへ移行してください。ソースがメソッド、URL、ヘッダー、ボディを所有します。アクションはミューテーションを送信し、その `refreshes` 句で再読み込みする読み取り対象を指定します。Web 上の楽観的ローカル変更は Contract の状態（state）への書き込みとして表現し、ミューテーションの待機中および失敗時の状態（state）を UI で処理してください。

キー付き読み取りでは、宣言済みの HTTP ソースまたは純粋な TypeScript エクスポートを使用できます。メンバーは並べ替えられても同一性を保持します。キーを削除するとそのメンバーは解放され、キーが再び追加されたあとに遅延応答が値を上書きすることはありません。ファイルアクセスやネイティブ操作には、それぞれ専用のホストケーパビリティ（capability）が必要です。

`app.json` が `clipboard.write` グラント（grant）を宣言している場合、Web アクションでは引き続き `copyText(value)` を使用できます。

新しいタブを開くには `openURL(url)` を、ブラウザーにリンクの共有を依頼するには `share(title=, text=, url=)` を使用します。どちらも有効なユーザージェスチャーが必要です。URL は HTTP または HTTPS を使用するか、単一の `/` で始まる必要があります。Web ホストは、URL 内の認証情報、ファイル共有、および `openURL` の完了ハンドラーを拒否します。

### 信頼できるブラウザーソース

ソースでブラウザー API が必要な場合は、`app.json` に `"modules": ["app-sources"]` を指定してオプトインしてください。これにより、モジュールにはページの完全なオリジン権限が付与されます。信頼できるコードのみを公開し、モジュールとそのアセットにはシークレットを含めないでください。

`modules/web` ディレクトリがない場合は、`app.ts` から各ソースの関数をエクスポートします。パブリッシャーは TypeScript ツールでシグネチャをチェックし、選択されたエクスポートを esbuild でバンドルします。関数はモジュールの状態（state）を共有でき、`await import('./helper')` で必要に応じてヘルパーを読み込めます。公開設定は `app.json` で `"env": ["API_BASE_URL"]` のように宣言し、`import.meta.env.API_BASE_URL` として直接読み取ります。ビルドは環境変数、`app.json` の隣の `.env.local` または `.env` から最初に見つかった値を採用します。値がない場合は `undefined` になります。

個別の Web 実装を提供するには、`modules/web/index.mjs` から `implementation()` をエクスポートし、各アプリソースのメソッドを含むオブジェクトを返します。このエントリは `app.ts` より優先されます。

ソースメソッドが引数のみから結果を計算し、副作用を持たない場合にのみ `fn.pure = true` を設定してください。アプリモジュールが読み込まれると、ホストはマークされた通常の読み取りをコミット前に実行し、ロールバック時にその結果を破棄できます。ページ分割された読み取りおよびミューテーションは引き続きコミット後に開始されます。これら 3 つの呼び出しすべてにおいて、ホストはマークされたメソッドからのストリームや Promise を応答のデコード前に拒否します。マークされていないメソッドは Promise を返せます。

メソッドは位置引数を取り、Promise を返すことができます。Contract は応答の形状（shape）をチェックします。通常の読み取りは応答の `ReadableStream` を返すこともできます。そのリーダーは、ストリームが終了するか、リクエストが変更されるか、ゲートが閉じるか、ページが退避（retire）されるまでライブ状態を維持します。基盤となる接続を解放するには `cancel()` を実装してください。末尾の `with` の値の変更を含め、同じ引数を再取得（refresh）している間、`current(read)` は true のままになります。

ナビゲーション後に 2 つの読み取りの役割が入れ替わる場合でも、コミット済みの応答を新しい読み取りへ渡すことができます。Exact はディスパッチ前に各キーを再度チェックします。プライベートデータを使用する前に、リクエストキーにチームまたはグラント（grant）を含め、応答内の `current(read)` とグラント（grant）を確認してください。リクエストの各連鎖は有限に保ってください。保留中フラグ、ページゲート、または派生値（derive）を介した循環は、引き続き順序チェックで失敗します。[ストリームとファイルのテスト](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/web/tests/app-data-browser.test.mjs)を参照してください。

### Web 上のオフラインデータ

コレクションを移植する前に、アプリディレクトリで `exact check web app.contract --json` を実行してください。ターゲットを指定しないチェックではどちらの Notes 宣言も受け入れられます。ホストによる受け入れ可否は、行がどこに存在するかによって異なります。

| ターゲット | [ローカルフィクスチャ](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/notes/fixtures/local/app.contract)（ローカル行） | [Notes リリース](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/notes/release/app.contract)（アカウント行） |
| --- | --- | --- |
| 静的 Web | 拒否 | 拒否 |
| Android | 拒否 | 拒否 |
| iOS | 適格性検証（Qualification）ビルドのみ | アカウントビルドで許可 |
| macOS | ネイティブホストで許可 | 拒否 |
| Linux | ネイティブホストで許可 | アカウントビルドで許可 |

静的 Web ビルドではコレクションを開けません。`exact check web` と `exact --static-web build` のどちらもコレクションの宣言箇所で `web.input-invalid` を報告し、ビルドはサイトを公開しません。

小さな設定や下書きには、`state draft = "" persist` のようなルートスロットを宣言します。デフォルトのストレージキーにはプランダイジェストが含まれ、JSON 保存上限は 65,536 UTF-16 コード単位です。同一オリジン上の公開（publication）をまたいで引き継ぐには、`web_settings.slots` に `"draft": {}` を列挙し、名前空間（namespace）、バージョン、スロット名を固定してください。リロードをまたいで現在のタブ内に選択を保持するには、`"draft": {"scope": "window"}` を使用します。これはレガシーキーを含め sessionStorage を読み書きします。安定した値はそれぞれ 16 KiB の UTF-8 JSON に収まる必要があります。どちらの形式もスカラー、オプションのスカラー、スカラーリストに対応しています。

localStorage キーを共有する開いたタブ同士は、リロードなしでお互いの変更を取り込みます。キーを削除したり localStorage を消去したりすると、他のタブでは宣言されたデフォルト値に戻ります。無効な値は現在の設定をそのままにします。ページは、読み込んだ値、最後に保存した値、または他のタブから受け取った値と異なる値のみを保存します。保存に失敗した場合、ページは次の受理されたターンで再試行します。

```json
{
  "web_settings": {
    "version": 1,
    "slots": {
      "draft": {},
      "units": { "from": [{ "key": "editor:prefs", "path": ["units"] }] }
    }
  }
}
```

`namespace` のデフォルトはアプリの `app.id` です。各スロットは `persist` として宣言されたルート状態（state）を指定します。`from` エントリは古いページが別のキーで保存した値をインポートし、その `path` はその JSON 値のフィールドを選択します。

数千件のレコードを持つオフライン Web エディターでは、アプリ所有のビューから IndexedDB に行を保存します。`app.json` でビュータグ（たとえば `"modules": ["diary-editor"]`）を宣言し、Contract で `diary-editor` をマウントします。`modules/web/index.js` にビューを実装し、共有される計算ロジックは純粋な TypeScript に保ちます。このモジュールは `abi = 1` と、`create`、`setProps`、`destroy` 関数をエクスポートします。

アプリ固有の安定した名前でデータベースを開き、バージョンアップグレード時に `keyPath: "id"` を指定してオブジェクトストアを作成します。エントリの読み取りには `get(id)` を使用します。挿入や編集の保存には `readwrite` トランザクション内で `put(record)` を使い、編集時は同じ ID を維持します。トランザクションの完了時に成功を報告し、オープン時やトランザクションの失敗はエディターへ通知し、ビューの破棄時にデータベースを閉じます。同じブラウザープロファイルと配信オリジンであれば、公開後もそれらの行を再び開けます。スキーマのアップグレードはビューが所有します。編集を同期する場合は、保留中の各編集をリトライ ID とともに保存し、リトライ時にその ID を再利用してください。ページが一度読み込まれれば、ローカル書き込みはオフラインで動作します。オフライン起動にはキャッシュされたページとアセットも必要です。

### ルーティングされたフォームでの読み取りと保存

画面がリクエストを所有する場合は、宣言的な `outlet` を使用します。ルート（route）の固定された子は、そのルートから渡される引数を伴うリソースを宣言できます。[visits の例](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/web/tests/routes/visits.contract)では、セクションの 2 つのコピーがそれぞれ異なる読み取りを所有しています。「戻る（Back）」操作を行うと、残存するビジット（visit）の値が復元されます。条件付きセクション、手書きのループ、または子ローカルの状態（state）キーには別の所有者が必要です。その読み取りは安定した先祖（ancestor）に配置し、結果を下位へ渡してください。

下書きはエディター内に保持します。「戻る（Back）」後も存続する保存を行うには、ルート（root）からアクションを渡します。[settings の例](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/web/tests/routes/settings.contract)には、4 つの独立した編集、1 つの実行中の操作、および明示的なリロードがあります。各編集とともに読み込んだリビジョンを送信します。リロードは保存済みのスナップショットを更新し、下書きはそのまま残します。強制リフレッシュはリフトされたリソースファミリー全体を対象とするため、この例では一度に 1 つのエディターのみを開きます。

レスポンスが失われると書き込み結果が不明になります。エンドポイントがべき等性をサポートしている場合は、同じ操作キーとペイロードでのリトライを優先してください。この例では代わりに非べき等な追記（append）を試しています。そのサービスは操作番号のスコープを単一セッションに限定し、まだ到達していないリクエストをアトミックに拒否できます。その保証がある場合にのみ Resolve を使用してください。新しいタブやページリロードには新しい名前空間が必要です。永続的なアウトボックス（durable outbox）には、ディスパッチ前の永続化が必要です。

### 整形された応答と順序付き履歴

ライブで編集可能なコンテンツには通常の `text` を使用します。公開後の整形された応答には、サービスから `{ text: string, strong: bool, code: bool }` の順序付きラン（run）を送信できます。Rust のプロデューサーは、1 つの完全なメッセージに対して [`exact_markdown::reply_runs`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/markdown/src/reply.rs) を呼び出せます。サポートされていない書式はリテラルテキストとして返され、2,048 バイトを超えるメッセージは拒否されます。各ランはテキストとして描画してください。フォントやウェイトの選択はビュー側で行います。応答内のリンクはアクションを付与しません。

[history の例](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/web/tests/routes/replies.contract)では、必要に応じてページを取得し、8 件のエントリを保持します。表示されている状態（state）を置き換える前に、エコーバックされたフィードとカーソル、シーケンス順序、ランの上限を検証します。More は次のページを取得します。Snapshot は有効期限切れ後に履歴を明示的に置き換えます。これには履歴 API が必要であり、イベントのみを送信するサーバーを購読することはできません。[ブラウザーテスト](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/web/tests/routed-input-mutation-browser.test.mjs)には、3 つの画面すべてに対するサービスの応答例が含まれています。

エディターバッファーに対しては、`exact check --strict --stdin` がそのバッファーと保存済みインポートに対するプレビュー受け入れ可否をチェックします。Web リリースでは、`exact --static-web build APP --out NEW_DIRECTORY` も実行してください。厳格なプレビューチェックだけでは公開可能性を保証できません。

## 宣言されたストリームを追跡する

[応答ビューアー](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/web/tests/fixtures/live-replies/app.contract)は同一オリジンの GET を追跡します。[app.json](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/web/tests/fixtures/live-replies/app.json) では、`event_streams.event.on_event` がデコードされたイベントごとに 1 回実行されるルートアクションを指定します。`idle_ms` には、バイト間で予想される最長の間隔を設定してください。通信がない接続を維持するには、コメントによるハートビートを送信してください。このスタンドアロン Web ベータ版では、引数、ポインター、Accept オーバーライド、または `keep` を持たないキーなしリソースが必要です。オプションの `on_open` および `on_end` コールバックは引数を取りません。コールバックからリソースを更新することはできません。ストリームと並行してページ分割された履歴を取得するには、`pages` を持つ別のリソースを宣言してください。

この例では、Content-Type が `text/event-stream` の HTTP 200 を送信します。各レコードは空行で終えてください。

```text
data: {"snapshot":true,"text":"Build started"}

data: {"snapshot":false,"text":"**Tests passed**"}

```

不正な形式のイベントを受信すると、このリーダーは停止します。それ以前のコミットは引き続き表示されます。再接続するには明示的に更新してください。欠落を補うには、新しいスナップショットまたは別の履歴リクエストを使用します。この例は 1 つの接続内で順序を保持しますが、リプレイは保証しません。他のターゲットではストリーム宣言が拒否されます。このエントリを確認するには、静的 Web ビルドを使用してください。

## 選択した Markdown ドキュメントをプレビューする

マニフェストで `"web_live_markdown": true` を有効にし、単一の応答には `text event.text markup="markdown"` を使用します。トランスクリプトの場合は、ライブリソースからリストフィールドを直接読み取るか、そのフィールドをリスト props としてコンポーネントに渡します。リソースは `when` ゲートを使って起動を待つことができます。

```contract
for entry in reply.entries key=entry.id:
  column gap=4:
    text entry.id
    if entry.assistant:
      text entry.text markup="markdown" testId=entry.id
    else:
      text entry.text
```

キーには安定した行フィールドを使用してください。リーダーは選択されたテキストのみを整形するため、`**hello**` のようなユーザーメッセージはリテラルのまま保持されます。応答を移動しても再パースすることなく書式が維持されます。

行には数値の `gap` と `padding` を持つ `column` または `row` を使用できます。すべての分岐を通じて Markdown バインディングは単一に保ってください。その隣、あるいは行条件のいずれかの分岐内では、リテラルや行フィールドからのプレーンテキストを表示したり、ボタンやファイル一覧を配置したりできます。たとえば、アプリが選択中の ID を追跡し、各エントリがファイルリストを保持している場合、変更カードは `else` 分岐内でこれらの子要素を使用できます。

```contract
button (selected == entry.id ? "Hide" : "Review") press=choose(entry.id) aria-expanded=(selected == entry.id)
for file in entry.files key=file.name:
  text file.name
```

ボタンはアクション引数として 1 つの行フィールドを受け取ります。そのラベル、`aria-expanded`、`disabled` は状態（state）を読み取れます。ネストされたリストは行から直接読み取り、そのアイテム自身のフィールドでキー付けします。各アイテムはリテラルまたは自身のフィールドからプレーンテキストを表示できます。Markdown テキストにはハンドラーを付けず、外側のリストはフィルタリングやウィンドウ化を行わないままにしてください。事前計算された行であっても、定数プロパティを持つ単一の無条件 Markdown テキストが必要です。

クライアントルーティングされたページは、ボタンやエディターがなくても配信ソースからトランスクリプトを読み取れます。起動を待つにはリソースゲートを使用してください。イベントストリームはスタンドアロンのエントリに保持してください。スナップショット、フラグメント、静的ページ列挙では、引き続きライブリーダーは除外されます。

パブリッシャーは、変化するバインディングがある場合にのみ共有 Rust リーダーを含めます。バンドルされたサーバーは、このページで記録されたスクリプトダイジェストと `'wasm-unsafe-eval'` を使用します。外部ホストでは、記録された `reader_policies` ヘッダーを使用してください。リーダーが利用できない場合は元のテキストがそのまま表示されます。リンク、画像、および 16 KiB または 512 ピースを超える値もリテラルのままになります。フィードには型付きラン（typed runs）を使用してください。

## Markdown ドキュメントを編集する

ソース編集には `textarea markup="markdown"` を使用します。フィールドの `selectionchange` ハンドラーは UTF-16 オフセットを持つ `InputEvent` を受け取ります。`select` ハンドラーは `MarkdownSelection` を受け取ります。ツールバーコマンドを適用するには、フィールドの ID とともに `format("draft", "bold")` を使用します。エディターには WebAssembly が必要で、1 回の編集あたり最大 128 KiB のソースとコマンドテキストを受け付けます。WebAssembly がない場合でも、フィールドはプレーンテキストを受け付けます。エディターはルーティングされたページや静的ページ列挙と公開（publication）を共有できますが、スナップショットとフラグメントからは除外されます。

クライアント上にマウントされたフィールドで Markdown 構文を隠すには、`"web_styled_markdown": true` を設定します。各フィールドはリーダーのスタイルを使用し、値には Markdown を保持したままソースオフセットを報告します。取り消し（Undo）とやり直し（Redo）はそのフィールドに紐づき、新しい値で下書きが置き換えられるとリセットされます。サーバーレンダリングされたフィールドや、プレーンテキスト編集をサポートしないブラウザーでは、ネイティブの textarea が維持されます。

マニフェストの `data` リストに `markdown-paragraphs` を宣言し、フィールドに `data-markdown-paragraphs="true"` を設定すると、Enter キーで新しい段落を開始できます。Shift+Enter は改行を挿入します。リストや引用内では、どちらのキーもブロックを継続します。

`web_live_markdown` を有効にし、静的ページ列挙を行わない場合、エディターページではキー付きの行やルート（route）内で変化するテキストもプレビューできます。以下のオプションのいずれかが有効な場合、リーダーは最大 64 KiB・512 ピースまで受け付けます。`selectionchange` ハンドラーは、テーブルセル内であっても UTF-16 のソースオフセットを受け取ります。

以下のデータキーのいずれかをアプリマニフェストで宣言し、Markdown テキストの属性に `"true"` を設定してください。

- `data-markdown-links` は HTTP、HTTPS、およびルート相対リンクを有効にします。リンクは opener と referrer を渡さずに新しいタブで開きます。
- `data-markdown-tables` は列ヘッダー付きのパイプテーブルを描画します。
- `data-markdown-source-selection` はクリックまたはタップ時にキャレット位置を、マウスドラッグ後に範囲を報告します。選択されたテキストの位置でエディターを開くために使用します。リンクは独自のアクションを保持します。
- `data-markdown-preview` は最初の行のみをプレーンテキストとして表示します。リンクを上書きし、テーブルを見出しのみに縮小します。
