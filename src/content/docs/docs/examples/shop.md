---
title: "Shop"
description: "コレクション、検索、商品詳細、カートを備えたショップアプリを操作し、ファイルからそのリクエストに応答します。"
---
Alder & Spindle は、ホームページ、ページネーションされたコレクション、検索、商品ページ、およびカートを備えた衣料品ショップです。独自のストアフロント API を通じて宣言されたソースからすべての画面を読み取るため、サーバーなしで動作します。期待されるレスポンスは `data/` フォルダ内のファイルです。

## アプリの表示内容

| タブ | ルート | 表示内容 |
| --- | --- | --- |
| Home | `/` | コレクションチップ、注目のコレクション、すべてのコレクション、およびベストセラー |
| Home | `/collection/:handle` | ソートチップと無限スクロールページングを備えたコレクションの商品（ページに新しい行が追加されない場合は **Load more** ボタンを表示） |
| Home | `/product/:handle` | 商品のバリエーション、**Add to cart**、およびおすすめ |
| Search | `/search` | クエリまたは商品コードに対するページングされた結果 |
| Cart | `/cart` | 数量ボタンと小計を含むカートの行 |

コレクションと商品は Home タブのスタックで開きます。古いパス `/collections/:handle` と `/products/:handle` はそれらにリダイレクトされます。存在しない商品では **Retry** 付きのエラーが表示されます。

## ソースとレスポンス

`app.contract` は API を一度宣言し、各リクエストに対してソースを宣言します。すべてのリクエストは、何も応答しないプレースホルダーアドレスである `https://shop.example/api` への JSON `POST` です。

```contract
api shopApi:
  url "https://shop.example/api"
  method "POST"
  header "Content-Type" "application/json"
  body json

  source home(operationName: string, query: string, variables: NoVariables) -> HomeData:
    pointer "/data"
```

7 つのソースは `home`、`collection`、`search`、`product`、`createCart`、`addLines`、および `updateLines` です。それらのレスポンスは `data/` にあり、ホームページ、4 つのコレクションページ、4 つの検索ページ、3 つの商品（うち 1 つは存在しない商品）、および 5 つのカートレスポンスが含まれます。カタログには 85 点の商品があり、そのうち 81 点が "jacket" に一致します。`generate_data.py` はこれらのファイルを書き込み、`generate_data.py --check` は欠落、編集、または予期しないファイルを報告します。

## サンプルを実行する

`apps/shop` をチェックアウトの外にコピーし、コピー先で作業してください。`exact check` は Web、iOS、macOS、Android、および Linux 向けにアプリを許可します。

```sh
exact check app.contract
exact check ios app.contract
```

セッションでアプリを開き、`data/` のレスポンスで最初のリクエストに応答します。`exact requests` は各リクエストをそのチケットとともに一覧表示します。

```sh
exact open /
exact requests
exact answer 1 --body data/home.json
exact show home-scroll
exact close
```

`exact show home-scroll` は、"Alder & Spindle" からコレクション名を経て **Best sellers** とその 10 点の商品まで、ホームページのテキストを出力します。後続の各画面は独自のリクエストを発行するため、同じ方法で応答してください。

Web サイトをビルドするには、次を実行します。

```sh
exact --static-web build . --out site
```

サイトはリクエストを `https://shop.example/api` に送信します。ブラウズするには、そのアドレスで `data/` のレスポンスを配信するか、テスト内でそれらに応答してください。

## 商品コードを入力する

Search タブで `jkt-12` などの商品コードを入力して送信します。`app.json` の `packages` で宣言された 2 つのアプリ所有モジュールが、それを `JKT-12` の検索に変換します。

| モジュール | 目的 |
| --- | --- |
| `local/item-entry` | 入力されたテキストを `entered(value)` として送出するプロンプト付きビュー |
| `local/item-code` | `normalize(value)` がテキストをトリムして大文字に変換するサービス |

各モジュールには iOS、macOS、Android、Web、および Linux 向けの実装があります。[アプリ所有のモジュールを構築する](/exact-docs-ja/docs/modules/) を参照してください。
