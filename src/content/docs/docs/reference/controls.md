---
title: "各ホスト上のコントロール"
description: "ボタン、スイッチ、セレクト、スライダーに対して各ホストがどのネイティブコントロールを描画するか、およびその命名方法を確認します。"
---
Contract ではコントロールを `button`、`select`、`input type="range"` のように HTML 名で記述します。必要に応じて `role="tablist"` のような ARIA ロールを追加してください。ホストは、コントロールを描画できるようになる前の段階からそのコントロールを受け入れることがあります。次の表は、`exact check <host>` がサポートする 5 つのホストについて、受け入れと描画の双方の結果を示したものです。Web ホストが各要素に対して出力する HTML と CSS については、[Web 要素とスタイル](/exact-docs-ja/docs/reference/elements/)を参照してください。

## 各ホストが描画するコントロール

| コントロール | Web | iOS | macOS | Android | Linux |
| --- | --- | --- | --- | --- | --- |
| ボタン（`button`） | 対応 | 対応 | 対応 | 対応 | 対応 |
| テキストフィールド（`input`） | 対応 | 対応 | 対応 | 対応 | 対応 |
| テキストエリア（`textarea`） | 対応 | 対応 | 対応 | 対応 | 対応 |
| スイッチ（`input type="checkbox" switch`） | 対応 | 対応 | 対応 | 未実装 | 対応 |
| チェックボックス（`input type="checkbox"`） | 対応 | 拒否 | 対応 | 未実装 | 対応 |
| ラジオボタン（`input type="radio"`） | 拒否 | 拒否 | 拒否 | 未実装 | 拒否 |
| ピッカー（`select`） | 対応 | 対応 | 対応 | 未実装 | 対応 |
| スライダー（`input type="range"`） | 対応 | 対応 | 対応 | 未実装 | 対応 |
| 日付または時刻（`input type="date"`、`type="time"`） | 対応 | 対応 | 対応 | 未実装 | 対応 |
| 日付と時刻（`input type="datetime-local"`） | 対応 | 拒否 | 拒否 | 未実装 | 拒否 |
| カラー（`input type="color"`） | 対応 | 未実装 | 拒否 | 未実装 | 未実装 |
| ファイル（`input type="file"`） | 拒否 | 対応 | 拒否 | 拒否 | 対応 |
| プログレスバー（`progress value=…`） | 対応 | 対応 | 対応 | 未実装 | 対応 |
| スピナー（`progress`） | 対応 | 対応 | 対応 | 未実装 | 対応 |

「拒否」は `exact check` がそのコントロールを拒否することを意味し、「未実装」は `exact check` が受け入れるものの、まだネイティブウィジェットを描画しないことを意味します。各ホストは、表で「対応」となっているコントロールを次のように描画します。

- **Web:** `<button>`、`<input>`、`<textarea>`、`<input role="switch">`、`<select>`、および `<progress>`。
- **iOS:** `UIButton`、`UITextField`、`UITextView`、`UISwitch`、`UIMenu` 付き `UIButton`（ピッカー）、`UISlider`、`UIDatePicker`、`UIDocumentPickerViewController`、`UIProgressView`、および `UIActivityIndicatorView`。
- **macOS:** `NSButtonCell`、`NSTextField`、`NSTextView`、`NSSwitch`、`NSButton` チェックボックス、`NSPopUpButton`、`NSSlider`、`NSDatePicker`（日付または時刻）、描画されたバー（プログレス）、および `NSProgressIndicator`（スピナー）。
- **Android:** テキストフィールドとテキストエリアには `EditText`、ボタンにはキャンバス描画を使用します。「未実装」と記載されているコントロールでも、TalkBack はコントロールのロールと状態（state）を読み上げます。
- **Linux:** `GtkButton`、`GtkEntry`、`GtkTextView`、`GtkSwitch`、`GtkCheckButton`、`GtkDropDown`、`GtkScale`、`GtkProgressBar`、および `GtkSpinner`。日付または時刻ボタンは、カレンダーまたは時・分リスト付きの編集可能フィールドを開きます。ファイルボタンは `GtkFileDialog` を開きます。

## ボタン

`button` はホストのデフォルトの外観を使用します。`width`、`margin`、`opacity`、`flex-grow` などのスタイルを指定してもその外観は維持されます。`background-color`、ボーダー、または角丸を指定すると、指定したスタイルを描画するプレーンなボックスになります。`appearance="none"` は、それらのスタイルを指定しなくてもプレーンなボックスにするよう指定します。`appearance="auto"` はデフォルトの外観を指定しますが、背景色と同時に指定すると `exact check` に拒否されます（`lower-button-style-attr`）。

```contract
component App:
  state count = 0
  action add:
    count = count + 1
  action addFive:
    count = count + 5
  action reset:
    count = 0
  view:
    column gap=8 padding=16:
      text `Count: ${count}`
      button "Add one" press=add
      button "Add five" press=addFive background-color="-exact-secondary-background" border-radius=8 padding=12
      button "Reset" destructive=true press=reset
```

このアプリは、Web、iOS、Android、macOS、Linux で `exact check` に合格します。「Add one」と「Reset」はホストのボタンを使用し、「Add five」はプレーンなボックスになります。

`destructive=true` は、削除や破棄を行うボタンであることを示します。Web ではテキストがシステムの赤色で描画され、Linux ではボタンに GTK の `destructive-action` スタイルが適用されます。iOS、macOS、Android のアラートのアクションおよび iOS のメニュー項目では、各プラットフォームの破壊的アクション用スタイルが適用されます。

`buttonStyle` は iOS のボタン構成名のいずれかを指定します：`plain`、`gray`、`tinted`、`filled`、`borderless`、`bordered`、`bordered-tinted`、`bordered-prominent`、`glass`、`prominent-glass`、`clear-glass`、`prominent-clear-glass`。iOS は 12 種類すべてを描画します。iOS 26 より前のバージョンでは、4 つの glass スタイルは `bordered` または `bordered-prominent` として描画されます。macOS は glass スタイルのみを描画し、Android はそれらに塗りつぶし（fill）を適用します。両プラットフォームとも、残りの 8 種類では独自のボタンを維持します。Web は `buttonStyle` を受け入れますが無視し、Linux は拒否します。`buttonStyle` と `background-color` の併用はすべてのホストで拒否されます（`lower-button-style`）。

## スイッチ、ピッカー、ラジオボタン

オンまたはオフを切り替える設定にはスイッチを使用してください。iOS はプレーンなチェックボックスを拒否します。複数の選択肢から 1 つを選ぶ場合は `select` を使用してください。Web、iOS、macOS、Linux は `input type="radio"` を拒否します。Android は受け入れますが、まだ描画はしません。

```contract
component App:
  state wifi = false
  state plan = "free"
  action setWifi(v: bool):
    wifi = v
  action choosePlan(v: string):
    plan = v
  view:
    column gap=8 padding=16:
      input type="checkbox" switch checked=wifi change=setWifi aria-label="Wi-Fi"
      select value=plan change=choosePlan aria-label="Plan":
        option "Free" value="free"
        option "Team" value="team"
      text `Plan: ${plan}`
```

このアプリは、Web、iOS、Android、macOS、Linux で `exact check` に合格します。`select` は直接または `for`、`if`、`match` を通じて `option` のみを保持し、`option` は `select` 内に属する必要があります（`lower-option-parent`）。

### Web における状態（state）にバインドされた属性

Web ホストは、状態（state）からテキスト、コントロールの `value` や `checked`、画像のソース、`aria-invalid` を更新します。`exact check web` は、`disabled=(count >= 3)` のように状態（state）にバインドされた `disabled`、`aria-selected`、`aria-checked`、`aria-pressed` を拒否します（`web.static-required`）。iOS、Android、macOS、Linux はこれらを受け入れ、また `disabled=true` のようなリテラル値はすべてのホストで受け入れられます。

すべてのホストでパスさせるには、リテラル値を使ってコントロールを 2 つ記述し、`if` でどちらか一方を選択します。次のセクションのタブバーではこの方法を使っています。

## タブとセグメント選択

タブバーは、`button role="tab"` ボタン（それぞれに `aria-selected` を指定）を並べた `row role="tablist"` と、コンテンツ用の `role="tabpanel"` で構成します。セグメント選択は、`button role="radio"` ボタン（それぞれに `aria-checked` を指定）を持つ `role="radiogroup"` です。同じように `if` を使って記述すれば、セグメント選択はすべてのホストでパスし、ラジオボタンの代わりとして使用できます。

```contract
component App:
  state tab = "day"
  action pick(v: string):
    tab = v
  view:
    column gap=8 padding=16:
      row role="tablist" aria-label="Range":
        Tab(label="Day", selected=(tab == "day"), choose=pick("day"))
        Tab(label="Week", selected=(tab == "week"), choose=pick("week"))
      column id="panel" role="tabpanel":
        text (tab == "day" ? "Today" : "This week")

component Tab:
  props:
    label: string
    selected: bool
    choose: action
  view:
    if selected:
      button role="tab" aria-selected=true aria-controls="panel" press=choose:
        text label
    else:
      button role="tab" aria-selected=false aria-controls="panel" press=choose:
        text label
```

このアプリは Web、iOS、Android、macOS、Linux で `exact check` に合格します。

- Web では、矢印キーで `tablist` のタブ間のフォーカスを移動します（左右キー、または `aria-orientation="vertical"` 指定時は上下キー）。
- Linux では、矢印キーでグループ内の次または前の `tab` または `radio` ボタンに移動して押下します。
- macOS では、`tablist` または `radiogroup` に対応するロールを持つネイティブボタンが 2 つ以上含まれており、グループとボタンのいずれも独自の背景・ボーダー・キーアクション・ホバーアクションを持たない場合、`NSSegmentedControl` になります。

Exact は、`listbox` や `toolbar` などその他のグループロールには矢印キーの操作を提供しません。グループまたはそのメンバーに `keydown` アクションがない限り、`exact check` は `lower-role-keys` の警告を出します。

## スライダーとプログレス

`input type="range"` は HTML のルールに従います。デフォルトでは `min` が 0、`max` が 100 であり、`min` より小さい `max` は `min` になります。`step` のデフォルトは 1 で、`step="any"` を指定するとステップ制限が解除されます。値は `min` と `max` の間に収められ、`min` から最も近い `step` の位置に丸められます。`value` が指定されていないレンジは中間点を表示します。

`value` を持つ `progress` はバーになり、`value` がない場合はスピナーになります。`max` は 0 より大きい数値が指定されない限り 1 になり、`value` は指定されない限り 0 になって、0 から `max` の間に収められます。

```contract
component App:
  state volume = 50
  action setVolume(v: number):
    volume = v
  view:
    column gap=8 padding=16:
      input type="range" min=0 max=100 step=5 value=volume input=setVolume aria-label="Volume"
      progress value=0.4 aria-label="Upload"
      progress aria-label="Loading"
```

このアプリは、Web、iOS、Android、macOS、Linux で `exact check` に合格します。レンジとプログレスバーは、与えられた幅いっぱいに広がります。`width="auto"` を指定するか、コンテンツに合わせて縮小する親要素内に置くと、代わりに固有の幅が使われます。`select` は、それを保持する要素より広くはなりません。

## アクセシブルな名前とロール

`exact check` は、すべてのホストにおいて名前のないコントロールを拒否します。コントロールとは、ボタン、リンク、テキストフィールド、チェックボックスまたはスイッチ、ラジオボタン、スライダー、日付・時刻ピッカー、ファイルピッカー、`select` とその各 `option`、および `role="tab"` のようなウィジェットロールを持つ要素を指します。その名前は次のうち最初に該当するものになります：

1. 空でない `aria-labelledby`。
2. 空でない `aria-label`。
3. ボタン、リンク、`option`、またはコンテンツから名前付けされるロールの場合：内部のテキスト、または内部にある `alt` 付き画像。

`placeholder` は名前にならず、シンボル自身の名前も同様です。そのため、`image "symbol:add"` のみを保持するボタンには `aria-label` が必要です。`aria-hidden` を持つコントロールには名前は不要です。[`lower-control-unnamed`](/exact-docs-ja/docs/reference/diagnostics/compiler/#lower-control-unnamed) は何によっても名前付けされていないコントロールを報告し、[`lower-control-image-unnamed`](/exact-docs-ja/docs/reference/diagnostics/compiler/#lower-control-image-unnamed) は画像のみを表示するコントロールを報告します。

Linux は `aria-labelledby` を拒否するため、Linux 向けに出荷するアプリでは `aria-label` でコントロールに名前を付けてください。Linux は `aria-valuetext` と `aria-activedescendant` も拒否します。

`role` は ARIA ロールでなければなりません。`exact check` は `role="buton"` のようなスペルミスを拒否します（`lower-unknown-role`）。iOS と macOS は一部のロールを拒否します：

| ロール | 拒否されるホスト |
| --- | --- |
| `article`、`combobox`、`figure`、`img`、`meter`、`navigation`、`note`、`region`、`search`、`toolbar`、`tooltip`、およびボタン上の `slider` | iOS および macOS |
| `listbox`、およびボタン上の `menuitem` または `option` | iOS |

次のロールはすべてのホストでパスします：`alert`、`group`、`heading`、`list`、`listitem`、`progressbar`、`radiogroup`、`separator`、`status`、`tablist`、`tabpanel`、およびボタン上の `button`、`checkbox`、`link`、`radio`、`switch`、`tab`。

## コントロールのアクセントカラー

コントロールまたはその周囲の要素に指定した `accent-color`、あるいはアプリの [Forma デザイン](/exact-docs-ja/docs/learn/forma/)の `AccentColor` トークンによって、コントロールのアクセントカラーが設定されます。一部のホストでは、macOS のスイッチやスライダーのように、特定のコントロールでプラットフォームのアクセントカラーが維持されます。`exact check` は、アプリが出荷対象とするホスト（`app.json` の `host` 配下のキー）に対してのみ、それぞれ `forma-unreachable` の警告を出します。

```contract
component App:
  state on = false
  action setOn(v: bool):
    on = v
  view:
    column gap=8 padding=16 accent-color="-exact-system-green":
      input type="checkbox" switch checked=on change=setOn aria-label="Wi-Fi"
      input type="range" min=0 max=10 value=5 aria-label="Level"
```

`app.json` に `"host": {"ios": {"minimumOS": "17.0"}, "macos": {"minimumOS": "14.0"}}` を記述すると、このアプリは Web、iOS、Android、macOS、Linux で `exact check` に合格し、macOS がスイッチとスライダーをシステムのアクセントカラーで描画する旨の警告が出ます。`host` キーがない場合、`exact check` は警告を出しません。

## コンテンツヘルパー

`exact:content` は、Exact に同梱されているアプリのコンテンツ向け Contract コンポーネントのライブラリです。`use` を使ってパーツを名前でインポートし、丸括弧とすべての prop を指定して呼び出します。prop にはデフォルト値がないため、省略するオプションには `none` を渡してください。

```contract
use EmptyState from "exact:content"

component App:
  state count = 0
  action add:
    count = count + 1
  view:
    column flex=1:
      if count == 0:
        EmptyState(symbol="symbol:sparkles", title="No habits yet", message="Add one to start a streak."):
          button "Add a habit" press=add
      else:
        text (count == 1 ? "1 habit" : `${count} habits`)
```

このアプリは、Web、iOS、Android、macOS、Linux で `exact check` に合格します。`EmptyState` は中央配置のシンボル、タイトル、メッセージを描画し、その下にインデントした `button` を配置します。このライブラリの他のパーツである `Badge`、`StatBar`、`RowText`、`AnswerTile`、`SummaryCard`、`RingProgress`、`DoneMark`、`RoundButton` は、まだすべてのホストで `exact check` に合格するわけではありません。
