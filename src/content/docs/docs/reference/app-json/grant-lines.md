---
title: "グラント（grant）行"
description: "名前付き TypeScript ソースで動作するグラント（grant）を確認し、データモジュール用グラント（grant）の構文を参照します。"
---
## 名前付き TypeScript ソース

ネイティブ TypeScript ランタイムにおける各名前付き `app.ts` 呼び出しは、新しいモジュール状態（state）で開始されます。`Date` には `clock` を、`crypto.getRandomValues`、`crypto.randomUUID`、`crypto.subtle.digest` には `crypto.random` をグラント（grant）してください。各行は 1 つの文字列リテラル、または式展開を含まないテンプレートリテラルに記述します。

```ts
export const grants = `clock
crypto.random`;
```

名前付き TypeScript ソースを呼び出すアプリでは、`exact check ios`、`exact check android`、`exact check --strict` が、動的に計算されたグラント（grant）文字列、`timers`、または `sqlite.open` を `contract-ts-grants` として検出します。遅延には Contract タスク内で `after(ms, action)` を使用してください。iOS で SQLite を使用する場合は、[アプリ所有のモジュール](/exact-docs-ja/docs/modules/)を通じて操作を公開してください。`net.fetch` 行で `fetch` グローバルを追加することはできません。HTTP リクエストは [Contract ソース](/exact-docs-ja/docs/learn/data-on-the-web/#data-layers-and-appts)として宣言してください。

## データモジュールのグラント（grant）

各行は、ホストがすでに提供している操作を制限するものです。たとえばファイルパスをグラント（grant）しても、`app.ts` 関数にファイル API が与えられるわけではありません。デフォルトの Web ビルドには独自の [TypeScript ソースのルール](/exact-docs-ja/docs/learn/data-on-the-web/)があります。

たとえば、iOS のリクエストでは、すでに Keychain にある追加のシークレットを読み取ることができます。グラント（grant）は `app.ts` で宣言します。

```ts
export const grants = "secret.keep device.key";
```

アプリが代わりに Rust データクレートを使用する場合は、`data/src/lib.rs` の `grants()` からリテラルを返してください。データモジュールのパーサーは空行と `#` で始まる行をスキップし、いずれかの行のパースに失敗するとセット全体を拒否します。

| 行 | ターゲット | 操作 |
|---|---|---|
| `net.fetch https://api.example.com` | `http` または `https` オリジン（スキーム、ホスト、および省略可能なポート。パスなし） | そのオリジンへの `fetch`。 |
| `net.fetch https://*.example.com` | 少なくとも 2 つのラベルを持つドメインの最左ラベルとしての `*` | そのドメイン配下のすべてのホストへの `fetch`。 |
| `net.fetch https:` | スキームのみ | そのスキームのすべてのオリジンへの `fetch`。 |
| `net.fetch local-network` | `local-network` という単語 | ローカルネットワーク上のデバイスへの `fetch`。 |
| `net.websocket wss://feed.example.com` | `ws` と `wss` を使った同じ 4 形式 | ソケットの宛先を制限します。デフォルトの Web およびネイティブ TypeScript ソースには WebSocket クライアントがありません。単方向の Web フィードには [Server-Sent Events](/exact-docs-ja/docs/learn/data-on-the-web/#follow-a-declared-stream) を使用してください。 |
| `net.dns-sd _wled._tcp` | DNS-SD サービスタイプ | ローカルネットワーク上でのそのサービスの検出。 |
| `net.listen unix:/tmp/app` | `unix:` または `unix:<absolute path prefix>` | デスクトップホスト上で `exactListen` を使用した Unix ドメインソケットでのリッスン。 |
| `fs.read app:/`, `fs.write doc:/` | 絶対パス、`app:/`、`doc:/`、`home:/<folder>`、または `fs.read` のみ `bundle:/`（スペースを含むパスは JSON クオート） | そのパス配下のファイルの読み取りまたは書き込み。`home:/` にはその下のフォルダが必要です。 |
| `doc.keep` | なし | 選択した `doc:/` ドキュメントを起動間で保持します（`recentDocuments` と `forgetDocument`）。 |
| `sqlite.open doc:/notes.db` | `fs.write` と同様のパス | SQLite データベースを開きます。 |
| `env.read HOME` | 環境変数名、またはログインシェル変数用の `login:<NAME>` | その変数の読み取り。 |
| `secret.keep session` | 1〜64 文字の小文字英字、数字、`.`、`_`、または `-` からなる名前。`.` 以外の文字を少なくとも 1 つ含め、予約済みプレフィックス `exact.presence.` を避けてください | プラットフォームのキーチェーンへのシークレットの保存。[ユーザープレゼンス](/exact-docs-ja/docs/reference/app-json/grant-lines/#require-user-presence)を要求することもできます。 |
| `secret.hold ssh.password` | `secret.keep` と同様のシークレット名 | 現在の起動中のみ揮発性シークレットを保持します。`secret.keep` と同じ名前を共有することはできません（`secret-name-twice`）。 |
| `storage.kv drafts` | 1〜64 文字の小文字英字、数字、`.`、`_`、または `-` からなり、`.` 以外の文字を少なくとも 1 つ含むスコープ | そのスコープ配下のキーバリューストア。 |
| `process.spawn /usr/bin/tar` | 絶対パス、`bundle:/`、`home:/`、または `app:/` パス（裸の名前空間や `doc:/` は不可）、あるいは `PATH` 上のプログラムに対する `path:<name>` | そのプログラムの起動。 |
| `surface.read world`, `surface.write world` | キャンバスサーフェス名 | 指定したサーフェスのキャプチャまたは復元。 |

| `device.camera cameraPurpose` | デバイス名と、その用途を表す文字列テーブルのキー | カメラへのアクセス。[デバイスグラント](/exact-docs-ja/docs/reference/app-json/device-grants/)を参照してください。 |
| `auth.session https://accounts.example.com` | オリジン、または `https://*.domain` | 指定したオリジンでシステムブラウザを経由したサインイン。 |
| `auth.callback com.example.app:/oauth` | 正確なコールバック URI | サインインコールバックの受信。 |
| `auth.passkey example.com` | 証明書利用者（relying-party）ID | `auth.passkey` を要求するモジュールインターフェースのパスキー操作。 |
| `browser.automation` | なし | これを要求するモジュールインターフェース向けのパーティション分割された Web ビューの操作。 |
| `payment.apple-pay merchant.com.example.shop`, `payment.google-pay` | Apple Pay はマーチャント ID、Google Pay はターゲットなし | これらを要求するモジュールインターフェース向けのプラットフォーム決済シート。 |

`exact check` は、アプリがランナー制御のデバイス（`exactMIDI()`、`requestMIDIAccess`、または `sendMIDI` を通じた `device.midi`）に対応する行なし、または文字列テーブルに用途キーがない状態で到達した場合に警告を出します（`grant-device-missing`）。また、アプリが `process.spawn` 行なしで `@exact/child-process` 経由でプログラムを起動した場合や、インターフェースが指定する行なしでパーミッションを要求するネイティブモジュールを呼び出した場合も警告を出します（`grant-missing`）。各警告には追加すべき行が示されます。なお、チェックが通過してもすべてのグラント（grant）行が検証されるわけではありません。

## ユーザープレゼンスの要求

保存されたシークレットを保護するには、`secret.keep session user-presence` のように名前の後にポリシーを 1 つ追加します。`user-presence`、`biometry-any`、`biometry-current-set`、または `device-credential` から選択してください。

ポリシーの後ろに `optional` を追加すると、シークレットを保護するかどうかをユーザーが選択できるようになります。プラットフォーム固有のオプションは最後に記述してください。

- Apple はアクセス可能性オプションとして `apple.accessible=whenPasscodeSetThisDeviceOnly` または `apple.accessible=whenUnlockedThisDeviceOnly` を受け付けます。その他のオプションには `apple.orWatch` と `apple.orCompanion` があります。
- Android は `android.strongBox` を受け付けます。
