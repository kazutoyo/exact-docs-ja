---
title: "ルート"
description: "ルートエラー（重複・シャドウイング・無効なパターン、ルートが供給できない親パラメーター、最初のタブのルート（root）、未知のルート、計算されたパス）を解説します。"
---
## `route-duplicate`

```contract
routes nav:
  home "/"
  home "/other"
component App:
  view:
    text "home"
```

```text
3:3 [route-duplicate] duplicate route home
```

## `route-shadowed`

```contract
routes nav:
  home "/"
  person "/people/:person"
  newPerson "/people/new"
component App:
  view:
    text "home"
```

```text
4:3 [route-shadowed] an earlier pattern fully shadows newPerson
```

## `route-parent-param`

```contract
routes nav:
  home "/":
    post "/post/:post":
      edit "/edit"
component App:
  view:
    text "home"
```

```text
4:7 [route-parent-param] edit cannot supply its parent's parameters
```

## `route-pattern`

```contract
routes nav:
  home "/"
  wildcard "/posts/*"
component App:
  view:
    text "home"
```

```text
3:3 [route-pattern] invalid pattern for wildcard
```

## `route-no-match`

```contract
routes nav:
  home "/"
  notfound
component App:
  action visit:
    nav = open(nav, "/missing")
  view:
    text "home"
```

```text
6:21 [route-no-match] no route matches `/missing`
```

## `route-root`

```contract
routes nav:
  tab search "/search"
component App:
  view:
    text "search"
```

```text
2:3 [route-root] the first tab's root must be `/`, or declare `notfound`
```

## `route-unknown`

```contract
routes nav:
  home "/"
component App:
  action visit:
    nav = push(nav, path("missing"))
  view:
    text "home"
```

```text
5:21 [route-unknown] unknown path route `missing`; available routes: `home`
```

## `route-template`

```contract
routes nav:
  home "/":
    post "/post/:post"
component App:
  action visit(id: string):
    nav = push(nav, `/post/${id}`)
  view:
    text "home"
```

```text
6:21 [route-template] a computed location is `path("route", …)`, which encodes each parameter (a `/` or `%` in a template's would make another location): write `path("post", id)`
```
