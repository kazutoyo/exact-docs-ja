---
title: "Notes"
description: "Notes アプリでアカウント固有のローカルストレージとオフライン編集を試します。"
---
サインイン機能付き Notes アプリについては、[release](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/notes/release/app.contract) から始めてください。ユーザーはノートの追加、`/notes/:id` での行のオープン、タイトルの編集、およびアカウントのローカルコレクションへの保存ができます。サインアウトするとそのパーティションが閉じます。再度サインインすると再び開きます。各アカウントは独自のノートを持ちます。アップグレード時にも同じデータにアクセスできるよう、アプリは既存のバンドル識別子とコールバックを保持します。

マニフェストはループバック ID プロバイダーを指しています。アカウントテストでは独自のプロバイダーを起動します。以下のコマンドは、それに対してリリースソースを実行し、オフライン再起動後に同じ行を編集して、2 つ目のアカウントをチェックします。

```sh
cargo test -p exact-apple-account-origin --test lifecycle notes_release_edits
```

iOS アカウントホストはこのアプリを受け入れます。Android および静的 Web パブリッシャーには、まだコレクション接続がありません。コールド状態のディテール URL では一覧を表示し、ユーザーにノートを再選択するよう求めることがあります。起動時にキーで任意の行を開く機能と、編集内容をサービスに同期する機能は未対応のままです。

## テスト入力

- [リモートベンチマーク](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/notes/app.contract) は、クロスホストのルーティングおよびリクエストテストを駆動します。その `data/` のレスポンスと `slice.toml` は、Back、リトライ、ドラフトの所有権、および PATCH をカバーします。これらのフィクスチャはサインインから独立しています。
- [ローカルフィクスチャ](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/apps/notes/fixtures/local/app.contract) は、アカウントプロバイダーのないホスト上で永続化、順序付け、および再起動テストを分離して実行します。
