---
title: "iOS での 2 本指入力"
description: "iOS のゲームワールドで 1 つのビュー内の 2 点タッチを読み取り、一方の親指で操作しながらもう一方でジャンプできるようにします。"
---
iOS 上のゲームワールドは、デフォルトで 1 つのポインターのみを読み取ります。ワールドは同じ UIKit ビュー内で 2 つのタッチ接触（contact）をオプトインでき、プレイヤーが片方の親指で操作し、もう片方の親指でジャンプできるようになります。

## ワールドサーフェスをオプトインする

`app.json` の `worlds` は、各 Contract キャンバスサーフェスを対応する Rust ワールドクレートにマッピングします。このサーフェスを `apple.twoFingerWorlds` の下にも列挙してください。`arena` という名前のサーフェスの場合は次のようになります。

```json
{
  "worlds": {
    "arena": "my-game"
  },
  "apple": {
    "twoFingerWorlds": ["arena"]
  }
}
```

各エントリは `worlds` で宣言されたサーフェス名を指定する必要があり、1 回のみ記述できます。JSON スキーマ検証（`exact check` および `exact build ios`）は重複エントリを拒否し、iOS ネイティブビルド（`exact-apple-tool`）は `worlds` に存在しないサーフェス名を指定したエントリを拒否します。その他のサーフェスは単一のプライマリポインターを維持します。

## ティック内でタッチ接触を読み取る

ゲームのティック内で、`input.player(player).contacts()` はこのティックで到着した順に `(ContactSlot, &Pointer)` のペアを返します。`ContactSlot` は `First` または `Second` で、各 `Pointer` には `phase`（`Down`、`Move`、`Up`、または `Cancel`）と 1/64 ポイント単位の `position` が含まれます。

```rust
use exact_game_core::{ContactSlot, Input, Player, PointerPhase, World};

fn tick(w: &mut World, input: &Input, _: &()) {
    let mut controls = w.resource_mut::<Controls>();
    for (slot, p) in input.player(Player(0)).contacts() {
        let held = matches!(p.phase, PointerPhase::Down | PointerPhase::Move);
        match slot {
            ContactSlot::First => {
                controls.steering = held;
                controls.position = p.position[0];
            }
            ContactSlot::Second => {
                controls.jump_held = held;
                controls.jumps += u32::from(p.phase == PointerPhase::Down);
            }
        }
    }
}
```

各親指に固定の操作を割り当てるには、`Down` の位置から操作対象を選択し、同じスロットが `Up` または `Cancel` を報告するまでその選択を保持します。アプリが非表示になったり、割り込みを受けたり、フォーカスを失ったり、セーブが行われたりすると、保持されている各スロットは次のティックでキャンセルされます。オプトインしていないサーフェスでは `pointers()` を通じてプライマリポインターを読み取り、`contacts()` は何も返しません。

## デバイスなしで記録およびテストする

iOS ビルドツール（`exact-apple-tool`）は、いずれかのサーフェスがオプトインしている場合、アプリのワールドアーカイブを `--cfg=exact_game_two_contacts` 付きでコンパイルするため、固定ティックの記録には両方の接触情報が保持されます。Apple ホストのないビルドでこれらの記録を読み取ったり、`contacts()` を呼び出すテストを実行したりするには、Cargo に同じ構成フラグを渡してください。

```sh
RUSTFLAGS=--cfg=exact_game_two_contacts cargo test
```

この指定がない場合、`contacts()` は何も返しません。
