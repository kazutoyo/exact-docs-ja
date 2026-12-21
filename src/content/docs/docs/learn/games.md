---
title: "ゲームを作成する"
description: "Rust でゲームを作成し、1 ティックずつシミュレーションしてその挙動を検証します。"
---
以下の各 Rust コードブロックは、`game/guide/src/lib.rs` 内の名前付きマーカー間の正確なテキストです。これらのブロックを順に読み、1 つの小さなゲームとして理解してください。guide クレートはこれらをまとめてコンパイルし、シナリオおよび直接チェックを実行して、ソースマーカーと異なるブロックがあればセクション名を示して拒否します。

## バージョン固定された Bun

- **Bun をインストールする。** `<version>` をエンジンルートの `package.json` にある `bun@` の後の番号に置き換えます。Bash では `curl -fsSL https://bun.com/install | BUN_INSTALL="$HOME/.bun-<version>" bash -s "bun-v<version>"` を実行します。Windows では、[Bun リリース](https://github.com/oven-sh/bun/releases) からお使いのプロセッサに対応する Windows ZIP をダウンロードし、`bun.exe` を `%USERPROFILE%\.bun-<version>\bin\bun.exe` に展開します。
- **バージョン固定されたバンドラーをインストールする。** ページビルドには `package.json` に記載された正確なバージョンの `rolldown` が必要です。エンジンルートから、Bash では `"$HOME/.bun-<version>/bin/bun" install --frozen-lockfile`、Windows PowerShell では `& "$env:USERPROFILE\.bun-<version>\bin\bun.exe" install --frozen-lockfile` を実行します。以下の Bun コマンドでも同じ実行ファイルを使用してください。

## 新しいゲーム

- **ゲームを作成する。** エンジンのチェックアウトから、チェックアウト外の出力先を指定して `bun game/dev/game.mjs new <dir>` を実行します。デフォルトのスターターは 2D です。日当たりのよい中庭（sunlit courtyard）を使用するには `--starter 3d` を追加します。ディレクトリ名には小文字の英字、数字、および単独のハイフンを使用してください。コピー先には独自のクレート名とページ名、ロジック番号、ワークスペース、およびロックが生成されます。そのマニフェストはエンジンのコミットを固定し、`engine` リンク経由で依存関係を指定します。エンジンワークスペースを共有する `game/` 配下のフィクスチャを作成するには `--member` を使用してください。
- **作業内容をチェックする。** ゲームのディレクトリから `./game test [filter]` を実行するとホストなしのテストが走り、フィルターに一致するものがない場合は名前一覧が表示されます。`./game prove` は `tests/game.rs` による駆動のネイティブ実行と Wasm 実行を比較します。`./game inspect` は開始フレームと安定後のフレーム、または `--shot NAME:TICKS[:INPUT]` と `inspect/*.script` のショットを `target/inspect/` にキャプチャし、ライティング、クリッピング、ピクセル変化を報告します。同じ入力のショットに対してホストを再利用するには [`--grouped`](/exact-docs-ja/docs/learn/games-3d/#compare-several-shots-from-one-replay) を追加します。`./game ship` はテストと証明を実行し、`page-records.json` に照らして stable 版と nightly 版のページをビルドして、公開用ディレクトリを出力します。カスタムページの場合は、[`page.mjs` にスクリプトとスタイルを列挙します](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/web/README.md#include-files-in-a-custom-page)。各リリースを Chromium で描画するには [`--webgpu hardware` または `--webgpu software`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/web/README.md#check-a-release-in-chromium) を追加します。`./game guide` はリンクされたエンジンのガイドを出力します。
- **エンジンを切り替える。** `./game engine --at <path>` は記録されたコミットのチェックアウトをリンクします。固定先を変更するには、まず `git -C engine checkout <commit>` でターゲットをチェックアウトし、次に `./game engine "$(git -C engine rev-parse HEAD)"` を実行します。このツールはチェックアウト、プロファイル、パッケージフィールド、ロック、およびツールチェーンを確認し、`target/<commit>/` 配下で `test` と `prove` を実行します。これらが失敗した場合、マニフェスト、ロック、ツールチェーンファイルが復元されます。以前のチェックアウトを再リンクするか、そのコミットを復元してください。古いチェックアウトでは独自のツールが実行されます。素の Cargo コマンドでは、リンク先にある古いコードやシェーダーが再利用されることがあります。検証済みのチェックアウトで直接ビルドするには、`pin=$(git -C engine rev-parse HEAD) && cargo build --release --locked --target-dir "target/manual-$pin"` を使用してください。

## 1. ゲームの構造

`Args` はホストまたはシナリオから供給されるデータです。`registration` は、ワールドが存在する前にスキーマ、ティックレート、ケーパビリティ（capability）、および一時停止フィールドを確定します。`setup` は初期ワールドを 1 回書き込みます。`tick` は `World`、`Input`、および `Args` を受け取ります。その権限範囲は保存された状態（state）と、保存された状態（state）から再構築された決定論的キャッシュであり、保存されたコンポーネントおよびリソースに書き込むことができます。`present` は `Read` のみを受け取って見た目（looks）を宣言し、シミュレーションを変更することはできません。`view` も `Read` を受け取りますが、接続された 1 つのビューアーのカメラと、そのビューのみから見えるワールド空間の見た目（looks）の保持セットを設定します。人が目にするものは `present` またはそのビューセットで宣言する必要があり、コンポーネントから推論されることはありません。

```rust
use exact_game_core::*;

pub struct GuideGame;

impl Game for GuideGame {
    type Args = GuideArgs;

    fn registration() -> Registration {
        guide_registration()
    }

    fn setup(world: &mut World, args: &GuideArgs) {
        guide_setup(world, args);
    }

    fn tick(world: &mut World, input: &Input, args: &GuideArgs) {
        guide_tick(world, input, args);
    }

    fn present(read: &Read, present: &mut Present, settings: &Settings) {
        guide_present(read, present, settings);
    }

    fn view(read: &Read, view: &mut ViewTick) {
        guide_view(read, view);
    }
}
```

発生しうるエラー：各リストの登録は 1 回だけ行ってください。重複すると「the list `NAME` is registered twice」として拒否されます。

## 2. 状態（state）

保存されたコンポーネントはエンティティに属し、リソースはワールド全体で 1 つの保存値であり、ルック（look）は表示専用で、キュー（cue）は出力です。生成された `list()` を登録します。`spawn` でバンドルを生成し、`insert` と `remove` で 1 つのコンポーネントを追加・削除し、`despawn` でエンティティを削除します。クエリはエンティティ順で実行されます。

借用またはクエリガードは、ドロップされるまで有効なまま残ります。`Copy` コンポーネントの場合、`for_each_with::<C>` は各コールバックに 1 つのライターと `OtherRows<C>` を貸し出します。`get(entity)` は別の行をコピーし、`iter()` は検索のために他の行を走査します。ループ内のそれ以前の書き込みは即座に可視になります。ライターを保持したまま読み取るには、そのリーダーを関数に渡してください。古い世代や存在しない行は `None` を返し、現在の行へのアクセスは「read it through the writer」として拒否されます。同じコンポーネントを読み取るために `&World` を受け取る関数をまたいで任意の `get_mut` ガードを保持することは許可されません。代わりに貸し出されたリーダーを渡し、同じ行はライター経由で読み取ってください。非 `Copy` コンポーネントではガード付きアクセスが維持されます。ID や値を収集してそのクエリを終了し、2 回目のパスで書き込んでください。ルートの `WorldPose` はその `Transform` であるため、いずれかのエンティティの `WorldPose` の読み取りは `Transform` も保持します。したがって、`WorldPose` を読み取ったりフィルタリングしたりしながら `Transform` に書き込むクエリ、`Transform` に書き込むループ内での `WorldPose` の読み取り、および `WorldPose` の借用またはクエリが有効な間に行われる `Transform` への書き込みはいずれも不可となります。これらはすべて、両方のカラムと両方の行番号、およびそこに適用できる修正方法とともに拒否されます。まずワールドポーズを読み取って値を保持し（`let at = w.require::<WorldPose>(e).0;`、または `&WorldPose` のクエリを収集する）、その後に書き込んでください。`Transform` に書き込むクエリ上の `.with::<WorldPose>()` フィルターはすべての行を保持するため削除してください。`.without::<WorldPose>()` フィルターはどの行も保持しないため、クエリは何も書き込みません。密な走査（dense traversal）は書き込むすべての行を保持するため、どのフィルターを用いても `WorldPose` のクエリから分離できません。先に一方を終了してください。

```rust
use exact_game_audio::{self as audio, Audio, Samples, SoundId, Source, Voice};
use exact_game_clips::{self as clips, Clip, Key, Kind, Library, Mode, Playing};
use exact_game_collide::{self as collide, Collider, Shape as ColliderShape};
use exact_game_core::math::{Pose, Vec2, Vec3};
use exact_game_physics_kinematic::{self as kinematic, touching, Character};
use exact_game_spatial::{self as spatial, Extent, Filter, Grid, Layers, Within};

const ACTOR_LAYER: u32 = 1;
const DOT_LAYER: u32 = 2;
const CHIME: CueKind = CueKind::named("guide.chime");
const HUM: SoundId = SoundId::named("guide.hum");

#[derive(Clone, Copy, Debug, PartialEq, Data)]
pub struct GuideArgs {
    pub paused: bool,
    pub dots: u16,
    pub wasteful_query: bool,
}

impl Default for GuideArgs {
    fn default() -> Self {
        Self {
            paused: false,
            dots: 8,
            wasteful_query: false,
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Data)]
pub struct Actor {
    velocity: Vec2,
    voice_started: Tick,
}

#[derive(Clone, Copy, Debug, PartialEq, Data)]
pub struct Dot;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Data)]
pub struct GuideClock {
    ticks: u64,
}

components! {
    saved: [Actor, Dot],
    resources: [GuideClock],
    cues: [CHIME],
}

struct GuideGrid;
impl Grid for GuideGrid {
    const CELL: f32 = 2.0;
    const COARSE: u32 = 32;
}

struct GuideLimits;
impl kinematic::Limits for GuideLimits {
    const PAIRS: usize = 32;
}

fn guide_registration() -> Registration {
    let registration = Registration::new()
        .hz(60)
        .pause("paused")
        .list(list())
        .list(exact_game_2d::list())
        .list(exact_game_audio::list())
        .list(exact_game_clips::list())
        .computed::<Library, GuideArgs>(|_| animation_library())
        .list(exact_game_tiles::list())
        .paged::<exact_game_tiles::Layer>()
        .list(exact_game_render_core::list());
    kinematic::register::<GuideLimits>(collide::register::<GuideGrid>(registration))
}

fn at(x: f32, y: f32) -> Pose {
    Pose {
        translation: Vec3::new(x, y, 0.0),
        ..Pose::IDENTITY
    }
}

fn actor(world: &World) -> Entity {
    world.query::<&Actor>().iter().next().unwrap().0
}

fn guide_setup(world: &mut World, args: &GuideArgs) {
    assert!(
        args.dots > 0,
        "dots must be positive; fix: request at least one dot"
    );
    let bob = world.resource::<Library>().id("bob").unwrap();
    world.insert_resource(GuideClock::default());
    world.insert_resource(tile_level());
    touching::begin(world);
    world.spawn((
        Actor {
            velocity: Vec2::ZERO,
            voice_started: Tick(0),
        },
        Transform(at(0.0, 0.0)),
        Collider::new(ColliderShape::Capsule {
            radius: 0.3,
            half_height: 0.0,
        })
        .on(ACTOR_LAYER),
        Character::new(0.3, 0.6).in_plane(Vec3::Z),
        Playing::new(bob, Mode::Loop),
    ));
    for index in 0..args.dots {
        let x = f32::from(index % 8) * 0.2 - 0.7;
        let y = f32::from(index / 8) * 0.2 + 0.5;
        world.spawn((
            Dot,
            Transform(at(x, y)),
            Extent {
                half: Vec3::splat(0.05),
            },
            Layers(DOT_LAYER),
            Collider::sensor(ColliderShape::Sphere { radius: 0.05 })
                .on(DOT_LAYER)
                .touches(ACTOR_LAYER),
        ));
    }
}

pub fn sounds() -> Audio {
    Audio::new().sound(
        "guide.hum",
        Source::Samples(Samples::mono(48_000, vec![0, 6_000, 0])),
    )
}

pub fn two_pass_update(world: &mut World) {
    let entities: Vec<_> = world
        .query::<&Actor>()
        .iter()
        .map(|(entity, _)| entity)
        .collect();
    for entity in entities {
        let x = world.require::<Transform>(entity).0.translation.x;
        world.require_mut::<Actor>(entity).velocity.x = x;
    }
}

pub fn end_a_guard_before_another_read(world: &mut World, entity: Entity) -> Vec3 {
    let mut actor = world.require_mut::<Actor>(entity);
    actor.velocity = Vec2::ZERO;
    drop(actor);
    world.require::<Transform>(entity).0.translation
}

pub fn follow_other_actors(world: &World, target: Entity) {
    world.for_each_with::<Actor>(|entity, mut actor, others| {
        if entity != target {
            actor.velocity = others.get(target).unwrap().velocity;
        }
    });
}

pub fn remove_dot(world: &mut World, entity: Entity) {
    if world.has::<Dot>(entity) {
        assert!(world.despawn(entity));
    }
}
```

発生しうるエラー：競合が起きると、両方の箇所が出力されます（例：「`Actor` of entity 0v0 is written by the borrow at game.rs:10, so it cannot be read at game.rs:11」）。重複する可能性のある 2 つのクエリでは、「end the first, or add `.without::<…>()` so the two cannot overlap」と表示されます。

## 3. 乱数、時間、および決定論

`world.tick()`、`world.hz()`、およびキー付きの `roll` または `roll_n` を使用します。ロールキーは判断内容を表す安定した記述であり、エンティティと序数によって用途を区別します。ロールはワールドのシード、目的、キー、序数、およびティックによって特定されます。`roll` と `roll_n` はワールドの現在のティックを受け取り、`roll_at(tick, key, purpose)` と `roll_n_at` はイベントが予定されているティックを受け取るため、イベントを遅れて処理するゲームでも本来のティックと同じ乱数値を引けます。シミュレーションハッシュの対象は、ティック、レート、シード、乱数ミックス、引数、エンティティ割り当て、保存されたコンポーネントおよびリソース、保留中の入力、発行済み出力のダイジェスト、そして保存されたケーパビリティ（capability）の状態（state）です。ルック（looks）、カメラ、設定、派生キャッシュ、壁時計時刻、メモリアドレス、スレッド、およびホストの数値演算はこれに含まれません。意図的に状態をラップさせる場合は `wrapping_add` などの演算を使用する必要があり、リリースビルドでも意図しないオーバーフローがチェックされます。

ティックは時計、乱数ソース、ファイルシステム、ネットワーク、スレッドスケジュール、メモリアドレス、`TypeId`、またはパディングを読み取ってはなりません。これらの入力にフォールバック API は存在しないため、タイムスタンプ付き入力、引数、または保存された状態（state）として渡してください。離脱中の時間はプレイされません。復元時または非表示からの復帰時に、ページホストがワールドに経過時間を伝え、あるティックで受け付けられてリプレイ用に記録され、そのティックがそれをシミュレートします（LLP 1183.000 F8）。

```rust
fn guide_tick(world: &mut World, input: &Input, args: &GuideArgs) {
    let entity = actor(world);
    let tick = world.tick();
    let wobble = world.roll_n(entity, "guide.actor.wobble", tick.0 as u32);
    world.resource_mut::<GuideClock>().ticks = tick.0.wrapping_add(1);
    steer_actor(world, entity);
    apply_input(world, input, entity, wobble);
    count_nearby(world, args, entity);
    move_and_contact(world, entity);
    let (_crossed_top, _height) = advance_animation(world, entity);
    send_outputs(world, input, entity);
}
```

失敗時の挙動：すべてのプロファイルで意図しない整数オーバーフローがチェックされ、「attempt to add with overflow」と報告されます。上限付きティックをまたいで経過プレイ時間を追跡するタイマーについては、[実行可能なレベルタイマー](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/session/examples/elapsed_level.rs)を参照してください。リポジトリのルートから `cargo run --manifest-path game/Cargo.toml -p exact-game-session --example elapsed_level` を実行してください。

## 4. 入力

ティックあたりの符号付きホイール行数を取得するには、`WheelTravel` を `bind_axis` でバインドします。デフォルトのスケールでは、下方向に 100 CSS ピクセルスクロールすると `[0.0, -6.25]` になります。次のティックでは、軸は保持されている値に戻ります。ゲームは `PointerMotion` を `bind_axis` でバインドします。デバイス単位あたりの軸単位として `AxisConfig::new(0.0, sensitivity)` を指定するか、デフォルトのスケール 1 を使用します。セッションはキャプチャ中の移動量を合計し、1/64 単位で 1 回丸めて、1 ティック分の保持レベルに加算します。右方向と上方向で軸の値が増加します。`WheelUp`、`WheelDown`、`WheelLeft`、または `WheelRight` を `bind_action` でバインドし、`pressed` を読み取ります。16 論理ピクセルがホイール 1 行分に相当します。ページは `movementX` と `movementY` を CSS ピクセル単位で読み取り、右と下を正とします。プラットフォームがプレイヤーの加速設定を維持するよう、通常のポインターロックを要求します（`unadjustedMovement` のデフォルトは false です）。macOS では AppKit が移動量をポイント単位で報告します。Windows では Raw Input が相対デバイスのマウスカウントを報告します。Wayland はサーフェス座標で未加速のデルタ値を供給します。X11 では XInput2 が生のバリュエーター（valuator）デルタ値を供給します。どちらのホストも Y をそのまま渡します。モーションバインディングはこれを 1 回反転させ、上方向を正とする軸を生成します。そのため、同じ手の動きでもスケールが同じなら異なる角度で回転することがあります。ゲームはホストごとのバインディングで異なる `AxisConfig::scale` を設定できます。Grey box では両方で同じスケールを使用しています。

操作スキームごとに 1 つの `Bindings` テーブルを作成し、ゲームの `IDENTITY` の横に `pub fn bindings() -> Bindings` として 1 度だけ宣言します。ウィンドウの `Options` はこれを `Some(bindings())` として受け取り、ページのエクスポートでも同様に使用されます。バインディングを指定しないゲーム（`None`）はデバイス入力を受け取りません。空のバインディングを `Some` で渡した場合はポインター接触を受け取りますが、アクションはバインドされません。ホストはデバイスイベント（`code` によるキー、ホストのピクセル単位のポインター、ゲームパッドのボタンと軸、フォーカス）をセッションに渡し、セッションがバインディングを適用します。それらの入力の意味は次のティックで取り込まれ、フォーカスを失うと保持されているすべての入力が解放されます。また、再バインド（`Session::rebind`）を行うと、適用されたティックにおいて以前のバインドから外れた入力が解放されます。再バインドはワールドではなくホストに属するため、ゲームの設定と一緒に保存し（ネイティブでは `to_text` と `Bindings::parse` を使用）、ゲーム開始時にそれで再バインドします。ロード、復元、巻き戻し、および再生モードへの移行時にはデバイスルールが解除されます。復元されたワールドはアクションを解放し、軸をゼロにし、接触をキャンセルします。その後、ライブホストが現在のバインディングに従って押されたままのキーやボタンを再び押下状態にします。キャプチャには新たなジェスチャーが必要です。`pressed` と `released` はエッジ、`held` はレベルであり、`axis` は 2 成分を返します。素早いタップには `pressed` を使用してください。`Player(0)` は単に最初のプレイヤーにすぎないため、参加するすべてのプレイヤーをバインドしてください。

キーには W3C の `KeyboardEvent.code` 名を使用し、ポインターボタンには `MouseLeft`、`MouseRight`、`MouseMiddle`、`MouseBack`、または `MouseForward` を使用します。標準ゲームパッドは `Gamepad*` 名を使用します。デバイスページでは、`export_devices!` の横で `gamepad: true` と `exact_game_web::export_gamepad!();` を組み合わせてください。Grey box と同様に、ページスキーマ内で `exact_game_web::devices::Physical::shape()` から `gamepadShape` をエクスポートします。`Control::ALL` には受け付けられるすべての名前が一覧表示されます。拒否された場合は、`KeySpace` に対して `Space` のように最も近いスペルが提案されます。

アクションや軸と並べて生の接触イベントを読み取るには `input.player(player).pointers()` を使用します。これは現在のティックのイベントを順番に返します。各イベントには `Down`、`Move`、`Up`、または `Cancel`、`view` ID、1/64 ポイントの整数単位で表された位置とビューサイズ、およびオプションの量子化されたワールドレイが含まれます。下の `pointer_in_points` が行っているように、2 つの整数座標を 64 で割るとポイント単位になります。座標は指定されたビューを基準としており、ピクセルスケールによって変化しません。UIKit ゲームでは、1 つのサーフェス上で 2 つの独立した接触を読み取ることもできます。[iOS での 2 本指入力](/exact-docs-ja/docs/learn/two-finger-input/)を参照してください。

ワールドに送信される値（購入する種、売却するアイテムなど）はアクションではなくメッセージです。ホストは `Sim::send(topic, value)`（シナリオでは `Step::message`）で型付きの値を送信し、ティックは送信順に `input.messages()` を読み取ります。1 ティック内に 2 つ送信された場合は両方とも適用されます。`.pause("paused")` は `Args` のブール値フィールド名を指定します。これが true の間はティックが実行されず、保持されていた入力の解放のみが反映され、出力は待機状態となり、ティックのバックログも蓄積されません。

```rust
use exact_game_input::{AxisConfig, Bindings, Composite};

pub fn bindings() -> Bindings {
    let mut bindings = Bindings::new();
    let axis = AxisConfig::new(0.0, 1.0).unwrap();
    bindings
        .bind_composite(Player(0), "move", Composite::wasd(), axis)
        .unwrap();
    bindings.bind_action(Player(0), "chime", "Space").unwrap();
    bindings
        .bind_action(Player(0), "chime", "MouseLeft")
        .unwrap();
    bindings.validate().unwrap();
    bindings
}

fn apply_input(world: &mut World, input: &Input, entity: Entity, wobble: u64) {
    let [x, y] = input.player(Player(0)).axis("move");
    let nudges = input.messages().iter().filter(|m| m.topic == "guide.nudge");
    let lift: f32 = nudges.filter_map(|m| m.value::<f32>().ok()).sum();
    let _pointer = pointer_in_points(input);
    let jitter = if wobble & 1 == 0 { -0.01 } else { 0.01 };
    world.require_mut::<Actor>(entity).velocity = Vec2::new(x + jitter, y + lift);
}

pub fn pointer_in_points(input: &Input) -> Option<(u32, PointerPhase, Vec2, Vec2)> {
    input
        .player(Player(0))
        .pointers()
        .last()
        .map(|pointer| pointer_values(pointer, 64.0))
}

fn pointer_values(pointer: &Pointer, units: f32) -> (u32, PointerPhase, Vec2, Vec2) {
    let [x, y] = pointer.position;
    let [width, height] = pointer.view_size;
    let point = Vec2::new(x as f32 / units, y as f32 / units);
    let size = Vec2::new(width as f32 / units, height as f32 / units);
    (pointer.view, pointer.phase, point, size)
}
```

絶対座標ドラッグ中のホイールズームには `export_devices!(bindings(), wheel)` を使用します。`WheelUp` などの方向バインディングは、カーソルを表示したままキャンバス上でのホイール移動量を消費し、ページ内の他の場所では通常どおりスクロールできます。キャプチャされた視点操作には `export_devices!(bindings(), motion)` を、視点操作とホイールの両方を使う場合は `export_devices!(bindings(), pointer)` を使用してください。キャンバスをクリックするとキャプチャが要求されます。再開コントロールはそのジェスチャー中に `game.grabPointer()` を呼び出すことができます。ゲームの一時停止コントロールを表示するには、ページオプション `onPointerLockLost` を使用します。Grey box ではデバイス単位あたり 0.0025 ラジアン、I・J・K・L キーでティックあたり 0.03125 ラジアンを使用しています。WASD キーと矢印キーはプレイヤーの向きに対して相対的に歩行します。移動・視点操作・ボタンの同時使用については、[タッチコントロール](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/web/README.md#simultaneous-touch-controls)を参照してください。

## 5. 描画される内容

押さえておくべき重要な点は、`present` が保存された原因から完全な外観を宣言するということです。`present` には `Read` と設定が渡され、ゲームの `Args` は渡されません。`Args` から必要な値は、セットアップ時にリソースへ書き込んでおきます。

単純なボックスや球体を描画するには、[ネイティブビューを照らす](/exact-docs-ja/docs/learn/games-3d/#light-a-native-view)を参照してください。ライティングされたモデル（LLP 1183.007）では `assets! { pub FOX: Model = "models/fox.glb"; }` と `ModelLook::of(FOX)` を使用します。`.material(index).base(rgba).emissive(rgb).metallic(m).roughness(r)` は、そのインスタンスがもともと持つペイロード内で、指定された 1 つのマテリアルを上書きします。ジオメトリを埋め込み、PNG 画像を相対パスで参照するバイナリ glTF をエクスポートしてください。静的なノード配置はマテリアルごとにフラット化されます。`ModelAssets::socket` は名前付きトランスフォームを共有メタデータとして保持します。ホストは `ModelAssets::new(shelf, catalogue)` を作成し、プロデューサーを追加する前にそのクローンを `Solids::models` へ渡し、ライティング対応のビューと `Post::builtins().lit()` を使用します。モデルには `group "orchard"` を含む `.import` ファイルを配置します（デフォルトは `start` です）。登録後、`assets.group("orchard", bound)` は `wanted` を通じてレコードダイジェストを要求します。`record` でそれらを供給してから `step` を呼び出し、最後のステップを含む毎ステップの後に `renderer.upload()` を発行してください。上限値（bound）は最低 256 バイトです。モデルのグループが到着するまで、そのルックは代替表示である `.stand_in(Solid::new(shape, material))`（プロデューサーの最初の 256 個のシェイプのいずれか）を描画し、指定がない場合はパートごとにマゼンタの立方体を描画します。プロデューサーが毎フレーム選択するため、グループの到着時にデータが書き換えられることはありません。パスにはオーナーが描画する箇所にのみバッチが渡されます。別のグループがすでに書き込んだ画像は再度書き込まれず、プールの同じレイヤーに 2 つの画像を配置するカタログは両方の名前を挙げて拒否されます。ベースカラーとエミッションには sRGB ミップ配列が使用されます。法線、メタリック・ラフネス（青と緑）、オクルージョン（赤）にはリニアミップ配列が使用されます。法線はマテリアルの法線スケールとメッシュの UV に従います。オクルージョン強度は画像が環境光をどの程度減衰させるかを制御します。ルックはマテリアル係数を上書きし、5 つの画像スロットすべてを保持します。ベイク処理では `gltf::bake_at(bytes, path, hz)` を通じてスキンやノードアニメーションも受け付けます。`BakedModel::clips` がシミュレーション用クリップを供給し、`asset::animation::AnimatedModel` がプレゼンテーション用カーブを借用します。アニメーション名は `ClipId` と長さによって対応付けられます。ルートモーションは `animations[i].extras.exact.rootMotion`（スキニングされていないすべてのバインドノードと影響を与えるジョイントを含む 1 つのシーンルートノード）で、マーカーは `extras.exact.markers`（秒単位の `time` と `name`）で宣言します。`exact_game_clips_indexed::sample_nodes` はローカルポーズを書き込み、`asset::skeleton::compose` はモデル行列と逆バインドパレットを呼び出し元のスライスに書き込みます。スキニングや剛体ノードの移動には `Solids::animated_models(assets, instance_capacity, matrix_rows_per_instance)` を使用します。このビルダーまたは `socket_models` 用の行数を算出するには、ベイク済みの各モデルを `AnimatedModel::read` で開き、全モデルの中で最大の `node_count() + joint_count()` を採用します。モデルがより多くの行数を必要とする場合、`ModelArrival::step` は `Refused::AnimationRows`（`E0840`）を返します。返されたプロデューサーを追加してその `AnimationState`（その `assets()` ハンドルがアニメーション付きグループの到着を開始します）を保持し、`animation_list()` を登録して、`ModelLook` の横に `Animate::from(&FrameClips::read(library, Playback::Playing(playing)))` を出力します。フレーム位相は前のティックの再生を進め、位相 1 では現在の状態（state）をそのまま使用します。新しいオーナーは次のティックまで最初の状態（state）を保持します。あるフレーム位相におけるノード行列を読み取るために、返された `AnimationState` を保持してください。フェードには `Playback::Fading` を、ブレンドには `Playback::Blending` を使用します。無効なクリップのペアはエラーコードを報告し、レストポーズを維持します。携行されるモデルやライトには、`animated_models` の代わりに `Solids::socket_models` を使用し、`socket_list()` を登録して、そのルックの横に `AtJoint::new(host_entity, "hand")` を出力します。`.offset(pose)` は明示的なジョイントローカルのオフセットを適用し、アタッチメントのオーナー自身のポーズは無視されます。`.in_view(id)` でアタッチメントと同じビューを指定しない限り、ホストはワールドに属します。ワールドホストはビューアタッチメントを保持できますが、ワールドアタッチメントはビューホストを読み取れません。チェーン、循環参照、存在しないホスト、および見つからない名前は `A-socket-*` コードを報告して何も描画しません。到着中のホストは準備が整うまでアタッチメントを非表示にします。アタッチメント自体が `Animate` を出力することもできます。ホストモデルが変更されると名前は再解決され、カラー、太陽深度、レポート、およびローカルライトがその合成済みフレーム位置を共有します。携行されるライトの場合は、登録前に `socket_models(...)`、続いて `socket_lamps()` の順に呼び出します。ソケットと並べて通常の `lamps()` を使用した場合や、`socket_models` より前にランプを有効にした場合は拒否されます。ソケットなしのローカルライトには、`Solids::lamps()` を有効にして `exact_game_3d::lamp_list()` をリストに加え、スコープのポーズ（インスタンス上の `Place`）で `Lamp::new(colour, candela, range)` または `Spot::new(colour, candela, range, inner, outer)` を宣言します。コーンはマイナス Z 方向を向き、角度はラジアン単位です。各ビューは最も近い 256 個のローカルライトを使用します。デフォルトではシャドウを落としません。シャドウを有効にするには、`lamp_list()` とともに `local_shadow_list()` を登録します。`lamps()` または `socket_lamps()` の後、かつプロデューサーをレンダラーに追加する前に `solids.local_shadows(LocalShadows::new())` を呼び出してください。シャドウを落とすべき各 `Spot` または `Lamp` の横に `.look(LampShadow)` を追加します。デフォルトのアトラスは 16 タイルを保持します。`Spot` には 1 タイル、`Lamp` には 6 タイルが必要です。

ページまたはセッションは、`Session::shelve_with(catalogue, add)` を通じてゲームのモデルグループを到着させます。`add` には `Adding` が渡され、これはプロデューサーの追加のみを行い（新しいデバイス世代とそれに伴い変化するターゲットフォーマットはセッション側が管理します）、プロデューサーを追加する前にゲームが描画するモデルが欠けているカタログを拒否して、ゲームの `Arrives` を返します。その `step` にはホストの `Session::layer_bound` が許可するバイト数（未設定時は 1 メビバイト）が与えられ、そのステップで書き込まれるすべてのグループに対してそのバイト数を消費します。ホストはセッションのガード付き呼び出しである `Session::arrives` を通じてレコードを渡します。このようなシェルフでは `wanted`、`record`、および `absent` は拒否されます。すべてのグループが書き込まれ、アップロードによってデバイス上に配置されるまで、セッションはティックを実行せずフレームも表示しません（Plant Life の `src/host.rs` および `src/art.rs`）。別のモデルとジオメトリを共有するモデルは、その元のモデルのマテリアルを上書きして描画する方が効率的です（1 モデルにつき 1 バッチになります）。アートが生成されるページは、生成元を `page.mjs`（`made`）で指定します。ファイルが欠落している場合のベイクの拒否でも同様のメッセージが出ます。Plant Life のページは `bun game/fixtures/plant-life/build.mjs` によってゼロからビルドされます。

スプライトは領域、サイズ、ティント（tint）、レイヤー、描画順（order）、ブレンド、ピボット、および反転を指定します。`Atlas::new(size, grid, rgba)` は画像を均一なセルに分割します。下の `Atlas::flat` は 2 列で 4 つのセルを作成します。シェイプには `circle`、`ring`、`arc`、`rounded_box`、`line`、および `capsule` コンストラクタに加え、塗りつぶし、輪郭線、レイヤー、描画順、ブレンドがあります。`Text` には配置、行間、グリフセット、および同じ描画スタイルが追加されます。`Number` には桁数、ゼロ埋め、小数点以下桁数、パーセント、分秒フォーマットが追加されます。1 つのプロデューサー内の描画順序は、ブレンドクラス、レイヤー、オーダーモード、オーダー値、そして安定したオーナー／パートのタイブレークの順に決まります。半透明のカラーには `Blend::Alpha` を使用してください。

プロデューサーをまたぐ場合、`layer` は不透明およびカットアウトのルックを深度によって順序付けます。同じワールド `z` 座標では、どちらのプロデューサーが描画したかやどちらが先に追加されたかに関係なく、より高いレイヤーが手前に来ます。レイヤー -127 から 127 までが区別され、ビューの 2 つのクリップ平面上では同率になります。つまり、正のレイヤーであってもルックがニア平面を超えることはなく、ニア平面上またはそのすぐ内側にあるルックはその位置で上のレイヤーと同率として描画され、ファー平面上にあるルックはすべてのレイヤーが深度 0 で描画されます。平行投影ビューで 1/8 単位以上離れている場合、および透視投影ビューでカメラからの距離の 1/16,500 より大きく離れている場合、ルックはレイヤーに関係なく `z` 順序を維持します。`order` はプロデューサーをまたぎません。同じレイヤーかつ同じ `z` にある 2 つのプロデューサーのルックは、プロデューサーが追加された順に描画されます。ブレンドされるルック（`Blend::Alpha`、`Blend::Add`、および不透明に設定されていない `Text` と `Number`）は深度をテストしますが書き込みは行わないため、より手前にあるか同じ `z` でより高いレイヤーにある不透明またはカットアウトのルックが（どのプロデューサーのものであっても）それらを隠し、それ以外の場合はプロデューサーが追加された順に描画されます。

組み込みのテキストセットは等幅の 5x7 印字可能 ASCII です。改行は `\n` でのみ行われ、先頭・中央・末尾の配置はルックのアンカーを基準とします。存在しない文字はセットの置換セルを使用し、ルックレポートに記録されます。`Text` はインラインで最大 128 UTF-8 バイトを保持します。シェーピング、文字の並べ替え、ローカライズは行いません。長文や他の文字体系のテキストは、ワールドに固定されたアプリノードに配置してください。

編集時にはセルまたは位置が変更された各グリフと、境界または文字数が変更された場合のサマリーが書き込まれます（最大でも結果テキストの文字数プラス 1 回です）。同じ送り幅の文字を置換する場合は 1 つのグリフのみを書き込みますが、先頭への挿入、プロポーショナル送り幅の変更、カーニングペアの変更、または中央揃え行の長さ変更を行うと、後続部分または行全体が移動する場合があります。変更されていないテキストは何も書き込みません。

ゲーム側で用意する `GlyphSet` は、RGBA 画像に加えて文字ごとの 1 つのセル、有限の送り幅、ペンオフセット、さらにラインハイトとベースライン、置換文字、およびオプションのソート済みペアカーニングテーブルで構成されます。登録は `Sprites::glyph_set` を通じて行います。フォントファイルの変換やラスタライズはエンジン内ではなく外部ツールで行います。

ファイルからの画像（LLP 1183.006）は `assets!` 内で 1 度宣言します。`pub KEEPER: Picture = "art/keeper.png";` は `assets/` 配下の画像を指定し、`pub SIGN_BOARD: Rectangle = "art/sign.png#board";` はその中の名前付き矩形を指定します。ファイルの横に置かれた設定（`art/sign.png.import`）で画像を切り出します。`grid 4 1`、または 1 行ごとに `rect "board" 0 0 24 12 pivot 12 12`（ピボットは矩形の左上からのピクセル単位）を記述し、`filter linear` または `nearest` でサンプリング方法を選択します（デフォルトはマニフェストの設定です）。画像の設定にない矩形名は、最も近い候補名を示してベイク時に拒否されます。レイヤー分けされたアニメーションについては、[Aseprite シートとそのタグのインポート](/exact-docs-ja/docs/learn/aseprite/)を参照してください。

`Sprite::of(KEEPER).frame(n)` は、計算済みアトラスのセルと同様に、スプライトの `pivot`（未設定時は中心）を基準に行方向に数えたグリッドのセルを表示します。`Sprite::of(SIGN_BOARD)` は、設定で指定されたピボットを基準に名前付き矩形を表示します。`Rectangle` はゲームの Rust コードが保持するデータであり、コンポーネントが保持でき、セーブデータにはその画像と名前のキーが保存されます。シーンやテーブルのテキストでは `path#name` として名前を指定しません。その後リネームされた矩形は欠損扱いとなり、古い名前を指定した宣言はベイク時に拒否され、保存済みのものは画像名を示す開発時警告とともにプレースホルダーを描画します。`Sprites::new(atlas).pictures(&shelf)` でプロデューサーを追加します。どちらのサンプリング方法の画像も計算済みアトラスも 1 つの順序付きバッチになり、linear 矩形は独自の境界を持つため、端が隣接ピクセルをサンプリングすることはありません。画像がまだ到着していない、またはフレームがシート範囲を超えているルックは、リリースビルドでは何も描画せず、開発ビルドではマゼンタの矩形を描画します。シート範囲を超えたフレームは、開発ビルドで画像名とフレーム番号を示して 1 度警告を出します。待機中のスプライトや保持タイルはすでにポーズ、描画順、サブスクリプションを持っており、シェルフの準備が整った後の次の同期では、present が実行されなくても画像ペイロードのみが更新されます。最初のルックより前にスプライト画像が準備されるプロデューサーでは、`pictures_with::<false>`（保持アトラスの場合は `kept_with::<false>`、タイルの場合は `Tiles::of_with::<false>`）を使用して待機を省略できますが、それより早いタイミングのスプライトのルックは拒否されます。

設定に `tiles` または `glyphs` を併記してベイクされた画像は、ファイルのサイズのままプロデューサー固有のテクスチャとして丸ごと保持され、`pub GROUND: Texture = "art/tiles.png";` のように `Texture` として宣言されます。ベイクではそのようなファイルを指定した `Picture`（スプライトでは描画できないため）と、それ以外のファイルを指定した `Texture` が拒否されます。`Tiles::of(&shelf, GROUND)` は `Tiles::new` が `Atlas` を受け取るのと同じ箇所で同じセル構成として受け取ります。画像を小さく再ベイクする前のセーブデータなどでセル範囲を超えたタイルは、プレースホルダーを描画します。1 つのプロデューサーが 1 つのルックを描画するため、2 つ目のアトラスでは `Tiles::of(&shelf, WALLS).drawing::<Walls>()` のように独自のルックを描画します（ここで `Walls` は `TileLayer` を保持し `TileLook` を実装します）。`Sprites::glyph_picture(&shelf, LETTERS, set)` は、画像ピクセル内にセルを持つ `GlyphSet` を追加します。任意の数のセットで 1 つの画像を共有でき、1 つのプロデューサーは最大 4 つの画像から描画できます。各画像はプロデューサーが追加された順序にかかわらずそのプロデューサーの 1 つの配列になり、2 つのプロデューサーが保持する画像は両方に書き込まれて 2 つの配列になります。ベイクの台帳で両方がカウントされるよう、`tiles` または `glyphs` の横に `keepers 2` と記述してください。開発ビルドでは、プロデューサー追加時に設定に記載のないキーパーは拒否されます。これらは `start` の画像とともに到着し、最初のフレームはそれらの到着を待ちます。`game/fixtures/easel` にそれぞれの例が示されています。

ピクセルアートグリッドは `ViewId` ごとにアタッチされ、デフォルトではオフになっています。`PixelArt::new([320, 180]).integer_scale(bars)` はサーフェスの最大の整数倍を選択して中央に配置します。`.snapping()` は描画時にカメラとルックの配置を仮想グリッド上に丸めます。`.parallax(layer, factor)` はそのプロデューサーのレイヤーに対してカメラの平行移動をスケーリングします（`1` がワールド座標系、`0` がビューに固定）。`Sprites::pixel_art(options.clone())` でパスを登録し、各ピクセルアートビューに対して `options.attach(&mut renderer, view.id())` を呼び出してください。ワールドポーズや補間は変更されず、同じワールドの通常ビューでは通常の投影が維持されます。キャッシュされた背景上でシートをライブ編集するには、[Metal スプライトエディタ](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/native/examples/atlas/README.md)を実行してください。

ビューはフルスクリーンエフェクトを `view.post` を使って実行順に宣言します。ゲームで使用するエフェクト型のみを登録してください。`exact_game_post::list()` と `Post::new().effect::<Vignette>()` で `Vignette` が組み込まれ、他の組み込みエフェクトを使用する場合は `grade_list`、`tone_map_list`、および `outline_list` で登録します。エフェクトはリニアライトカラーを受け取り、リニアライトカラーを返します。ポストラッパーはチェーンの入口と出口で区分的 sRGB 変換を 1 回ずつ行うため、恒等変換のチェーンではすべてのカラーバイトが正確にそのまま返されます。`Outline` はデプスオンリーパイプラインを提供するジオメトリを読み取るため、スプライトのみのビューにはそのような深度がなく、変化しません。登録されたエフェクトのパイプラインバリアントは、ビューが最初にそれを描画するフレームで作成されるため、多くのエフェクトを持つチェーンでも少ないチェーンと同じ速さで起動します。代わりに `Renderer::materialize_pipelines()` を呼び出すと、最初のフレームですべてのバリアントが作成されます。

点灯したランタンの周囲に光の輪（ハロー）を出すには、ゲームの登録に `bloom_list()` を、ポストプロデューサーに `.effect::<Bloom>()` を追加します。`Grade` と `ToneMap` の前に `view.post(Bloom { threshold: 0.9, intensity: 0.22, radius: 1.8 })` を呼び出してください。threshold は明るい入力を選択し、intensity は加算される光の強さをスケーリングし、radius はビューの高さに対する割合（パーセント）を指定します。常にポストプロデューサーを通して描画するページは、`post!(lit; builtins, Bloom)` と 1 度だけ宣言し、`Renderer::for_post` でレンダラーを構築できます。これにより、通常のビルダーが 2 本のフレームパスをリンクするところを、ページは 1 本のフレームパスにまとめることができます。

毎ティックごとにルックを書き換える代わりに、原因が発生したタイミングで `Track` を 1 度だけ書き込みます。現在、トラックを直接受け取る組み込みルックフィールドは `audio::Voice.gain` と `audio::Voice.pitch` のみで、`gain_track` と `pitch_track` で設定します。組み込みの `Sprite`、`Shape`、および `Number` にはトラック対応フィールドはありません。カスタムルックはトラックを保持できますが、そのプロデューサー側で評価する必要があります。`looks:` の代わりに `tracks: [Flash(alpha, scale), Glow(0)]` のようにトラックフィールドを宣言してください。マクロはすべてのビルドで、それらの最も遅い有限の期限を返す `Look::until` を生成します。フィールドリストが空の場合や終了時刻がティック範囲を超える場合は `None` を返します。たとえば `tracks: [Flash(alpha, scale; tint)]` のように、セミコロンの前にトラックを、後に通常フィールドを記述してすべてのフィールド名を列挙してください。フィールドを省略すると名前付きでコンパイルエラーになり、トラック型は両方のプロファイルでチェックされます。完全修飾型パスが一致し、両方のセクションに記載された型は 1 度だけ出力されます。通常の `looks: [Still]` 宣言は空の実装と `None` の期限をそのまま維持します。

スコープ呼び出しはその順番（turn）によって識別されます。すべての present においてすべてのスコープを同じ順序で呼び出し、条件分岐はスコープの内部に置き、エンティティごとのスコープには `each` を使用してください。開発ビルドでは場所やコンポーネントの変更が拒否され、すべてのビルドでコンポーネントまたは呼び出し回数の変更が拒否されます。復元およびロード時にはシーケンスが最初からやり直されます。`each::<C>` は、供給された行、メンバーシップ、設定、または記録された読み取りが変化したときにそのオーナーに対して再実行されます。`out.resource` はリソースの読み取りを記録します。`read.before(tick)` はクロックが期限より前かどうかを返し、その期限に達したときにスコープを起こします。複数回読み取った場合は最も早い将来の期限が保持されます。有限時間のルックや次の量子化アニメーションステップにはこれを使用し、画像が毎ティック変化する場合には `tick()` を使用してください。`global` も同様に、記録された読み取りのいずれかまたは設定が変化したときに再実行されます。すべての present で無条件に再実行されるのは `each_always` のみです。スコープが実行されていない間に行われた読み取りは present 全体に属するため、変更があるとすべてのスコープが再実行されます。1 つのスコープがそのオーナーに対して宣言するすべてのルックを所有します。同じオーナーの同じルックを 2 つのスコープから宣言しないでください。

組み込みの `Text` と `Number` は、オーナーのローカル `y = 0` にベースラインを配置します。`size` は 8 行分のラインハイトであり、大文字と数字は 7 行分を占めます。テキストは `Alignment` に従ってペン位置を揃え、数値は送りの基準を右端に配置します。

```rust
use exact_game_2d::{
    Alignment, Atlas, Blend, Number, Order, PixelArt, Shape as DrawShape, Sprite, Sprites, Text,
};
use exact_game_render_core::Place;

pub fn sprites() -> Sprites {
    Sprites::new(guide_atlas())
        .shapes()
        .numbers()
        .text()
        .pixel_art(pixel_art())
}

pub fn guide_atlas() -> Atlas {
    Atlas::flat(
        1,
        2,
        &[
            [120, 210, 255, 255],
            [255, 210, 90, 255],
            [90, 140, 210, 255],
            [20, 24, 32, 255],
        ],
    )
}

pub fn shape_examples() -> [DrawShape; 6] {
    [
        DrawShape::circle(0.2, [255; 4]),
        DrawShape::ring(0.2, 0.03, [255; 4]),
        DrawShape::arc(0.2, 0.03, 0.0, 1.5, [255; 4]),
        DrawShape::rounded_box(Vec2::splat(0.2), 0.04, [255; 4]),
        DrawShape::line(Vec2::new(0.3, 0.1), 0.03, [255; 4]),
        DrawShape::capsule(Vec2::new(0.3, 0.1), 0.03, [255; 4]),
    ]
}

pub fn text_and_number_options() -> (Text, [Number; 2]) {
    let text = Text::new("READY\nSET", 0.3, [255; 4])
        .alignment(Alignment::Center)
        .line_gap(0.05)
        .layer(3)
        .order(Order::Y)
        .blend(Blend::Alpha);
    let decimal = Number::new(1234, 0.3, [255; 4])
        .digits(6)
        .zero_pad(true)
        .decimals(2)
        .percent(true);
    let clock = Number::new(125, 0.3, [255; 4]).minutes_seconds(true);
    (text, [decimal, clock])
}

pub fn pixel_art() -> PixelArt {
    PixelArt::new([320, 180])
        .integer_scale([20, 18, 28, 255])
        .snapping()
        .parallax(-10, 0.0)
}

fn guide_present(read: &Read, present: &mut Present, _: &Settings) {
    present.each::<Actor>(read, |_, actor, out| {
        out.look(Sprite::cell(0, Vec2::splat(0.6)).layer(2));
        out.look(Voice::new(HUM).gain_track(Track {
            value: 0.2,
            target: 0.5,
            start: actor.voice_started,
            phase: Default::default(),
            ticks: 30,
            curve: Curve::EaseOut,
        }));
    });
    present.each::<Dot>(read, |_, _, out| {
        out.look(
            DrawShape::circle(0.05, [255, 210, 90, 180])
                .blend(Blend::Alpha)
                .order(Order::Y),
        );
    });
    present.global(|out| {
        let clock = out.resource::<GuideClock>(read);
        out.instance("counter")
            .look(Number::new(clock.ticks as i64, 0.3, [255; 4]))
            .look(Place(at(-1.0, 1.0)));
        out.instance("counter-label")
            .look(Text::new("TICKS", 0.3, [255; 4]).alignment(Alignment::End))
            .look(Place(at(-1.1, 1.0)));
    });
    tile_picture(read, present);
}
```

失敗時の挙動：不透明ブレンドで半透明色を指定すると、「Shape fill has alpha below 255 with Blend::Opaque: choose Blend::Alpha」と表示されます。未宣言のスコープ読み取りがあると、「the look `NAME` of OWNER differs when every scope runs: its scope reads something it does not declare; read a resource through `out.resource`, or use `each_always`」と表示されます。

### パーティクル

`exact_game_fx::list()` を登録し、`Sprites::new(atlas).particles_with(EFFECTS, options)` を組み込みます。`effects! { hz: HZ; ... }` でゲームのティックレート定数を指定すると、コンパイル時にコンテンツの検証とパックが行われ、ランタイムのコンパイラとパッカーが取り除かれます。`hz` を省略した場合は、組み込み時に指定されたレートでコンパイルされます。コンテンツは `effects! { pub SPARKS = Effect::burst(24).life(36).speed(2.0, 5.0).size(0.18, 0.0).additive(); }` のように宣言します。所有者のプレゼンテーションスコープ内で保存された発生原因（cause）を読み取り、`Emit::burst(SPARKS).at(bell.rang_at).layer(5)` を宣言してください。プレゼンテーションが発生したティックを発生原因として使ってはいけません。Lantern Field の鐘（bell）では、ページとウィンドウの両方でこの経路を確認できます。`Effect::picture(first_cell, frames)` は寿命全体にわたってアトラスセルを順番に割り当てます。ピクチャを指定しない場合は、半径の 0.35 までが不透明で縁に向かってフェードする円形のドットになります。`Effect::frames(&[Frame::Rect([x, y, width, height]), Frame::Picture { picture, frame }])` は明示的な領域を選択し、`Frame::Cell(cell)` もシーケンスに含められます。明示的なフレームを持たない定数テーブルでは領域解決が除外されます。リングエントリ予算（budget）をゼロにすると履歴実装が除外され、その状態で密度変更を行うと拒否されて所有者が報告されます。

ローカルストリームには `Effect::rate(72.0).life(90).sphere(1.0)` と `Emit::stream(EMBERS).density(fire.fuel).extent(fire.radius)` を使用します。密度（density）の範囲は 0..1 で、発生したパーティクルはそのティック時点の密度を保持します。`extent` は発生元の体積をスケーリングするもので、速度やサイズはスケーリングしません。同時生成されるすべてのパーティクルが収まるスロット予算を指定してください。Lantern Field では 24 スロットとゼロ個のリングエントリを使用していますが、密度を動的に変える場合はリングエントリが必要です。アドミッションは所有者単位で丸ごと受け入れるか、省略（omitted）として名前を報告します。無効（dead）なスロットを含め、すべてのエフェクトスロットは 6 頂点を処理します。デフォルトのアドミッション上限は 16,384 ですが、この上限自体が頂点を確保するわけではありません。ゲームに必要な範囲でより小さい予算を選択してください。復元（restore）はレンダラーの読み取り前に反映されます。バーストおよび一定密度のローカルストリームは宣言から再現され、保持された密度履歴は復元深度の範囲内で再現されます。ロードまたはフォークは別の履歴を開始し、それ以前の生成には初期密度を与えます。`Sprites::particles_reported_with(EFFECTS, options)` は CPU レポートもリンクし、表示時刻における生存中の各パーティクルのサイズ、色、発生時刻を描画順に出力します。描画専用の組み込みではこれは省略されます。この種別は組み込みによってのみリンクされ、シェーダーはコンパイル時に圧縮されます。LLP 1183.010 のセクション 3 に、この種別のバイト上限とそれで得られる機能が記載されています。

### ライティング付き 3D

ライティング付き 3D ワールドでは、`exact_game_3d::Solids` を `exact_game_post::post!(lit; builtins, AmbientOcclusion, ContactShadows, Bloom)` と組み合わせ、`renderer.light(ViewId(0))` を呼び出します。シーンで使う機能だけを有効にしてください。たとえば、12 タップ IGN Vogel ディスク PCF・レシーバー平面デプスバイアス・10% カスケードクロスフェードを備えた 3 カスケード太陽光シャドウ用の `solids.shadows(Shadows::new().quality(ShadowQuality::High))`、プロシージャル・トライプラナー PBR の `SurfacePattern`（`Stone`、`Brick`、`Planks`、`Shingles`、`Stucco`、`Cobble`、`Grass`、アニメーションする `Water`）・太陽光空の `Atmosphere::clouds`・風揺れ・地平線の夕焼けグロー・フレネルリム・プロシージャルグリッド・クリアコート・線形フォグ・サーフェス FX（`effects_list()`）用の `solids.effects()`、逆光を受けた葉（`Material::translucency`）用の `solids.translucency()`、クラスタ化された `Lamp`/`Spot` ライト（`lamp_list()`）用の `solids.lamps()`、GPU 評価の `Glow` トラック（`glow_list()`）用の `solids.glows()`、HDRI 空と反射ライティング用の `solids.ibl(EnvironmentMap)`、そして 3D パーティクル用の `Particles3D` / `Emitter3D`（`particles_list()`）などです。

平面的なボックスや勘に頼った lux/EV 数値の代わりに、厳選されたプリセットと建築形状を使用してください。`Shape::{beveled_cuboid, wedge, gable_roof, arch, extrude_polygon, lathe, heightfield, grass_tuft}` は単位法線付きの面取り形状や有機的なジオメトリを生成し、`Lighting::{golden_hour, day, overcast, twilight, night}()` は 1 回の呼び出し（`lighting.present_with_atmosphere(out)`）でキャリブレーション済みの `Sun`、`Fill`、`Environment`、`Atmosphere`（雲を含む）を出力します。また、`LookPreset::{golden_hour, daylight, twilight, night}(lighting.exposure).contact_shadows(ContactShadows::sun(...)).apply(view)` は、ホライズンベース GTAO の `AmbientOcclusion`、スクリーンスペースの `ContactShadows`、`Grade`、`Bloom`、`ToneMap::filmic()`、`Vignette` をリニア HDR 順に適用します。実行可能なライティング付き 3D レシピについては[空間物理とピクチャ](/exact-docs-ja/docs/learn/games-3d/#make-a-3d-scene-look-great)を、そのまま実行できる中庭スターターについては `game/starter/3d`（`--starter 3d`）を参照してください。ジオメトリ、マテリアル、カメラフレーミング、またはライティングを変更した後は、`./game inspect`（必要に応じて `--shot name:ticks[:script]` や `inspect/*.script` 配下のスクリプトを指定）を実行し、輝度・クリッピング・差分のレポートを確認したうえで、`target/inspect/` に保存された PNG を目視確認してから完了としてください。

## 6. カメラ

カメラの動きはビューに属するものであり、セーブデータには含まれません。一時停止中にウィンドウサイズが変更された場合でも正しく処理できるよう、`Game::view` 内で `view.size_pixels()` を使って[ビューごとに静的背景をカリング](/exact-docs-ja/docs/learn/games-3d/#cull-static-scenery-per-view)してください。カスタムプロデューサーを使えば、[近景ビューと遠景ビューで 1 つのメッシュを共有](/exact-docs-ja/docs/learn/games-3d/#share-one-mesh-between-near-and-distant-views)したり、[HUD を鮮明に保ったままワールドの解像度を下げる](/exact-docs-ja/docs/learn/games-3d/#lower-the-world-resolution-and-keep-the-hud-sharp)こともできます。静的モデルの大規模なライブラリを扱う場合は、[ビルド時にメッシュを可逆圧縮でパッキング](/exact-docs-ja/docs/learn/games-3d/#pack-static-meshes-for-delivery)してみてください。

カメラを直接設定するには `view.camera` を呼び出します。[Approaching Storm のデタッチされたカメラ](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/fixtures/storm/README.md)では、`./game inspect --example review` を使って同じティックで複数領域をキャプチャしています。状態（state）を持つリグを使う場合は `view.rig` を呼び出します。`Follow` リグにはオフセット、デッドゾーン、スムージング、先読み（look-ahead）、および境界を設定できます。`cut_camera` は現在の変更をまたぐ補間をスキップします。各ビューアーは自身のリグとカメラ履歴を独立して所有します。

`view.look` と `view.instance` はそのビューに保持されているオーバーレイを置き換えます（以下の `view-label` がその例です）。ここでの「オーバーレイ」とは、スクリーンスペースのプロデューサーが描画しない限り、同じカメラを通して描画されるビュー固有のルックを指します。任意の 2D またはライティング付き 3D ビューの上にカメラから独立したスクリーンスペース HUD を表示するには、`exact_game_2d::hud_list()` を登録し、`Post`（`Post::builtins()` または `Post::new().lit()`）と並べて `Sprites::screen_hud()` を追加します。`HudRect`、`HudSprite`、`HudText`、`HudNumber` は、左上 `(0, 0)` から右下 `(size_points.width, size_points.height)` までの論理ポイント座標を使用し、トーンマップ後かつ深度なしで `"post.hud"` に描画されます。セーフエリア配置には `HudAnchor::place(view.size_points(), view.safe_area(), box_size, offset)` を、任意でシザリングには `.clip([x, y, w, h])` を使用します。（くっきりとした仮想ピクセルゲーム向けに、`PixelArt` のパララックス 0 レイヤーも引き続きサポートされています。）

```rust
use exact_game_camera::Follow;

fn guide_view(read: &Read, view: &mut ViewTick) {
    let target = read
        .query::<&Actor>()
        .iter()
        .next()
        .map(|(entity, _)| entity);
    if let Some(target) = target {
        view.rig(|| {
            Follow::new(target, Lens::orthographic(6.0))
                .offset(Vec3::new(0.0, 0.0, 10.0))
                .dead_zone(Vec2::splat(0.15))
                .half_life(4.0)
        });
    } else {
        view.camera(Camera::new(at(0.0, 0.0), Lens::orthographic(6.0)));
    }
    if read.tick() == Tick(1) {
        view.cut_camera();
    }
    view.instance("view-label")
        .look(Text::new("VIEW", 0.2, [255; 4]).layer(-10))
        .look(Place(at(-2.7, 1.5)));
}
```

起こりうるエラー：不正なリグのジオメトリは構築時に失敗します。デッドゾーンが単位矩形の範囲外にある場合、「dead zone fractions must be in 0.0..=1.0」というエラーが出ます。

## 7. どこに何があるか

知っておくべき最も重要な点は、空間クエリのコストが「結果として返る要素数」だけでなく、「クエリが到達するすべてのセルの占有要素数」にかかるということです。

ゲームの実際の密度において、一般的なクエリ半径やコライダーサイズに近い値になるよう `Grid::CELL` を選んでください。セルが大きすぎると密集した要素を余計に走査することになり、小さすぎると 1 回のリクエストで多数のキーにまたがることになります。`COARSE` は非常に広いボックスを共有の粗粒度リストへ移します。`Layers` はビット集合であり、`Filter::layers(mask)` は共通するビットのみを残し、`.except(entity)` は指定した所有者を除外します。

通常はバッチ形式の `within_each`、`in_box_each`、`nearest_each`、`ray_each`、`ray_first_each` を使用してください。リクエストごとに結果用ベクタを 1 つ渡します。単一リクエスト用の `*_into` 形式もベクタを再利用しますが、`within` などの簡易形式はメモリ確保を行います。ゲーム用のバッファは `world.with_scratch::<T, _>(|world, scratch| ...)`（`T: Scratch + Default`）で保持してください。各ティックの最初の使用時に `clear` が呼ばれ、同じティック内のそれ以降の使用では内容を共有します。使われなかったスクラッチはクリアされません。コールバック内ではエラー伝播やワールドへのクエリが可能です。バッファごとに異なるラッパー型を使ってください。同じ型のネストは拒否されます。

スクラッチはセーブ、ハッシュ化、キャプチャの対象にならず、プレゼンテーションからも参照できません。`clear` は、あるティックが以前のティックから読み取ってしまう可能性のある内容をすべて消去する必要があります。`SchoolScratch` のように、すべての使用箇所で読み取り前に必ず上書きされる場合に限り、バッファに内容を保持できます。確保済みのキャパシティは維持されます。保存すべき原因データ（cause）はスクラッチではなくコンポーネントやリソースに置いてください。空間インデックスは独自の再構築証明を持つ独立した派生ケーパビリティ（capability）のまま維持されます。

開発時には、`sim.prove_scratch(n)` によって、セーブとロードを行い、派生（derive）およびケーパビリティ（capability）の状態（state）を再構築してからスクラッチを `Default` にリセットして作成したリファレンスと、毎ティック比較できます。これには検証対象のティックごとにセーブ・ロード 1 回、2 回目のティック実行、ハッシュ計算 2 回分のコストがかかるため、開発用シナリオではそのコストを許容したうえで有効にしておけます。`Settings { prove_scratch: true, ..Settings::default() }` は進行中にこの検証を行い、シナリオ側では `.prove_scratch()` でオプトインします。不一致が起きると、最初のティック番号とそこで使用されたすべてのスクラッチ型が出力されます（複数使用されていた場合、レポートは原因の型までは特定しません）。これらの制御機能は配信ビルドには含まれません。

開発ビルドでは、読み取りハンドルを保持してクエリの前後に `view.work()` を呼び出すことで、行、セル、ラン、エントリ、選択数、および拡張回数のスナップショットを取得できます。リセットやミューテーションの権限は一切公開されておらず、配信ビルドには含まれません。

```rust
#[derive(Default)]
struct NearbyScratch {
    requests: Vec<Within>,
    found: Vec<Vec<Entity>>,
}
impl Scratch for NearbyScratch {
    fn clear(&mut self) {
        self.requests.clear();
        // within_each overwrites each used result list; preserve their capacities.
    }
}

fn count_nearby(world: &mut World, args: &GuideArgs, entity: Entity) {
    world.propagate();
    collide::refresh(world);
    let center = world.require::<WorldPose>(entity).0.translation;
    let request = Within {
        center,
        radius: 4.0,
        filter: Filter::layers(DOT_LAYER).except(entity),
    };
    let batches = if args.wasteful_query {
        usize::from(args.dots)
    } else {
        1
    };
    world.with_scratch::<NearbyScratch, _>(|world, scratch| {
        scratch.requests.resize(batches, request);
        scratch
            .found
            .resize_with(scratch.found.len().max(batches), Vec::new);
        let found = &mut scratch.found[..batches];
        spatial::of(world).within_each(&scratch.requests, found);
    });
}
```

起こりうるエラー：正でない値または有限でないセルサイズを指定すると、「a grid's cell is a positive, finite number of world units」で失敗します。

## 8. 移動と接触

知っておくべき最も重要な点は、コライダーが空間を記述する一方で、キネマティック層がキャラクターを移動させ、トリガーペアを記憶するということです。

エンティティに `Transform` と `Collider` を付与します。センサーは移動を遮らず、その `on` マスクと `touches` マスクによってトリガーの対象となるかどうかが決まります。`walk` はルートの `Character` をこのティックの移動量だけ連続的に移動させ、接地・衝突・めり込みの事実（facts）を返します。セットアップ時に `touching::begin` を 1 回呼び出し、毎ティック `touching::update` を 1 回呼び出してください。保存される `Touching` リストは「直前の更新時に重なっていたペア」を表し、返されるコンタクトは `Began` または `Ended` を示します。`touching::update_with` に渡される `Heightfield` は高さデータそのものではなくグリッドと `version` によって識別されます。高さが変わったときは必ずゲームが保存する状態（state）から `version` を更新してください。開発ビルドでは更新ごとに最大 4,096 サンプルのウィンドウを読み取り、同じ `version` のまま高さが変更された場合はエラーとして拒否します。

`Contact` は `low`、`high`、`phase` を持ち、保存される `touching::Pair` は `low` と `high` を持ちます。エンティティは順序付けられており、「self」と「other」という区別ではありません。`Character` のカプセルはそのエンティティの平行移動（translation）位置を中心としており、底面は `translation.y - height / 2`、また `skin` は `walk` がサーフェスとの間に保つ隙間を表します。

直接判定を行う場合はバッチ版の `raycast_each`、`overlap_each`、`overlapping_each`、`sweep_each` を使用してください。フィルターでレイヤー、除外対象、センサーの扱いを指定できます。

```rust
fn move_and_contact(world: &mut World, entity: Entity) {
    let velocity = world.require::<Actor>(entity).velocity;
    let motion = Vec3::new(velocity.x, velocity.y, 0.0) / world.hz() as f32;
    let _walked = kinematic::walk(world, entity, motion);
    let changes = touching::update(world);
    for contact in changes.iter() {
        let _pair = (contact.low, contact.high);
        if contact.phase == collide::Phase::Began {
            world.require_mut::<Actor>(entity).voice_started = world.tick();
        }
    }
    for pair in world.resource::<touching::Touching>().pairs() {
        let _pair = (pair.low, pair.high);
    }
}
```

起こりうるエラー：不正なキャラクターデータがあるとエンティティ名が出力され、「a radius above zero, a height of at least twice its radius, a slope from zero to below a right angle, a step and a snap of at least zero, a skin above zero and below its radius, and a plane, if any, of a finite normal that is not zero」と要求されます。

## 9. ステアリング

知っておくべき最も重要な点は、ステアリングが計算するのは「目標の速度と向き」だけであり、それをどう適用するかはゲーム側が決めるということです。

速度、旋回レート、ティックレートを指定して `Limits` を構築し、必要に応じて XY 平面または XZ 平面を選択します。ビヘイビアには seek、arrive、flee、pursue、evade、wander、follow、avoid があります。すべての提案を合算したい場合は重み付きブレンド（weighted blend）を、最初に意味のある提案を採用したい場合は優先度ブレンド（priority blend）を使用してください。`school` は呼び出し側が出力を適用する前にすべてのメンバーの姿勢を読み取るため、メンバー全体のエンティティスライスと同じ長さの出力スライスを渡してください。

```rust
use exact_game_steer::{
    arrive, blend_priority, school_each, wander, Limits as SteerLimits, Plane, SchoolRule, Steer,
};

fn steer_actor(world: &mut World, entity: Entity) {
    world.propagate();
    let pose = world.require::<WorldPose>(entity).0;
    let limits = SteerLimits::new(2.0, 4.0, world.hz()).in_plane(Plane::Xy);
    let goal = arrive(pose, Vec3::new(1.0, 0.0, 0.0), 0.8, 0.1, limits);
    let roam = wander(
        pose,
        |n| world.roll_n(entity, "guide.actor.wander", n),
        limits,
    );
    let chosen = blend_priority(pose, &[goal, roam], 0.01, limits);
    world.require_mut::<Actor>(entity).velocity = Vec2::new(chosen.velocity.x, chosen.velocity.y);
}

pub fn steer_school(world: &mut World, movers: &[Entity], output: &mut [Steer]) {
    let limits = SteerLimits::new(2.0, 4.0, world.hz()).in_plane(Plane::Xy);
    let rule = SchoolRule::new(2.0, 8, limits)
        .with_weights(1.5, 0.5, 0.25)
        .with_filter(Filter::layers(ACTOR_LAYER));
    school_each(&spatial::of(world), movers, &rule, output);
}
```

起こりうるエラー：到着半径が不正な場合、「arrive: `slow_radius` (…) must be 0 or greater than `reached` (…); set `slow_radius` above `reached` or to 0.0」と出力されます。

## 10. クリップとトラック

知っておくべき最も重要な点は、ティックがその結果を必要とする場合に限り、アニメーションを保存される時間（saved time）に置くということです。別々のクロックを持つ 2 つのクリップについては、[走りにジェスチャーを重ねる](/exact-docs-ja/docs/learn/games-3d/#layer-a-gesture-over-a-run)を参照してください。

ティック側が認識するクリップはコンテンツリソース `Library` に格納され、名前ハッシュで識別されて保存される `Playing` によって進行します。そのライブラリのダイジェストは各セーブのコンテンツ ID に含める必要があります。`advance` は通過したマーカーをエンティティごと、次いでランごとにグループ化し、移動順序はランの中でのみ保たれます。クロスフェードでは遷移元ランのマーカーが遷移先より先になり、エンティティの通常ランはブレンドスペースのランより先になります。ライブラリ経由で `clip` を解決して `marker` で `clip.markers()` をインデックス参照し、`advance_animation` が行うようにランをサンプリングして `Sampled::get::<T>(channel)` を呼び出してチャンネル値を取得してください。任意のルートチャンネルはエンティティを移動させます。プレゼンテーション専用のクリップはアート扱いとなるため、`Library` の外に置いて `sample` または `Cursor` でサンプリングしてください。`Track` と `Spring` はティックごとの数値積分を行わず閉形式で評価され、`Track::retarget` はちょうどティックとティックの間から開始されます。

```rust
fn animation_library() -> Library {
    let bob = Clip::build("bob", 30)
        .channel(
            "height",
            Kind::Number,
            vec![Key::linear(0, 0.0f32), Key::linear(30, 1.0f32)],
        )
        .marker(15, "top")
        .finish()
        .unwrap();
    let dip = Clip::build("dip", 30).marker(1, "start").finish().unwrap();
    Library::new(vec![bob, dip], vec![]).unwrap()
}

fn advance_animation(world: &mut World, entity: Entity) -> (bool, f32) {
    let crossed = clips::advance(world);
    let library = world.resource::<Library>();
    let crossed_top = crossed
        .iter()
        .any(|crossed| library.clip(crossed.clip).markers()[crossed.marker as usize].name == "top");
    let height = world
        .require::<Playing>(entity)
        .sample(&library, 0.0)
        .get::<f32>("height")
        .unwrap();
    (crossed_top, height)
}

pub fn crossfade_marker_order(world: &mut World, entity: Entity) {
    let (bob, dip) = {
        let library = world.resource::<Library>();
        (library.id("bob").unwrap(), library.id("dip").unwrap())
    };
    let mut from = Playing::new(bob, Mode::Loop);
    from.seek(14 * clips::ONE as u32);
    from.set_rate(2 * clips::ONE);
    world.insert(entity, from);
    let mut to = Playing::new(dip, Mode::Loop);
    to.set_rate(2 * clips::ONE);
    clips::fade(world, entity, to, 4, Curve::Linear);
    let crossed = clips::advance(world);
    let library = world.resource::<Library>();
    let names: Vec<_> = crossed
        .iter()
        .map(|crossed| {
            library.clip(crossed.clip).markers()[crossed.marker as usize]
                .name
                .clone()
        })
        .collect();
    assert_marker_order(&names);
}

fn assert_marker_order(names: &[String]) {
    assert_eq!(names, ["top", "start"]);
}

pub fn presentation_track(start: Tick) -> Track<f32> {
    Track {
        value: 0.0,
        target: 1.0,
        start,
        phase: Default::default(),
        ticks: 12,
        curve: Curve::EaseInOut,
    }
}
```

起こりうるエラー：長さゼロのクリップは「clip `NAME`: a length of 0 ticks; make it 1 to 65535」として拒否されます。

## 11. ティックから出力されるもの

出力が外部へ送出されるのは確定（confirm）された後だけです。`emit(topic, value)` は永続的な型付きメッセージを作成し、`cue(kind, source, value)` は一時的なイベントを記述します。投機的なティックでは `confirm` によって送出可能になるまで両方が保持されます。`Delivery` カーソルはそれぞれのポリシーに従い、履歴ごとに 1 回ずつこれらを消費します。継続的なエフェクトにはルック（look）を使用してください。サウンドの場合、単発音には `audio::play` が `exact.audio.play` キューを発行し、継続音は `Voice` ルックで記述し、リスナーの配置には `Listener` ルックを使用します。

`SoundId::named` は名前をハッシュ化し、`Audio::sound` はそれを `Samples`、`Oscillator`、または `Noise` にマッピングします。`assets/` 配下の WAV は 16 ビットサンプルへベイクされます。圧縮音声はベイク前に WAV へ変換してください。`sfx/bell.wav` に対して可逆パッキングを試すには、`assets/sfx/bell.wav.import` に `pack-pcm` だけの行を追加します。この設定の有無で Brotli 圧縮後のサイズを比較してください。滑らかなトーンは小さくなることが多い一方、ノイズは増大する場合があります。どちらの形式も 1 サンプルあたり 2 バイトを格納し、バンク登録時に [`record::sound` と `samples_into`](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/asset/src/record.rs) を使って 1 回だけデコードします。

`Audio::filter(name, Filter::low_pass(hz))` は 1 次（one-pole）フィルターを設定します。ローパス、ハイパス、またはその両方を選択できます。`Audio::distance(name, model)` は Web Audio の逆数、線形、または指数減衰を選択します。デフォルトではフィルターはかからず、`1 / max(d, 1)` で減衰します。ロールバックは継続中の各ボイスの位相とフィルターメモリを保持するため、ロールバックなしの実行と再生結果が一時的にわずかに異なる場合があります。ロードを行うとすべてのボイスが最初から再生され直します。ホスト（host）なしのシナリオでは出力を無音のまま観測します。セクション [14](/exact-docs-ja/docs/learn/games/#14-a-page) と [15](/exact-docs-ja/docs/learn/games/#15-a-window) では、バンクを 2 種類のホストに接続する方法を説明します。

```rust
fn send_outputs(world: &mut World, input: &Input, entity: Entity) {
    if input.player(Player(0)).pressed("chime") {
        world.emit("score", world.tick().0);
        world.cue(CHIME, None, ());
        audio::play(world, HUM).at(entity);
    }
}
```

起こりうるエラー：レコーダーは投機的な観測を「observe requires confirmation; use the rollback recorder」として拒否します。また、ミックスはすべてのリプレイでクリッピングを起こしていても、そのダイジェストが一致することがあります。`Mixer::render` の後に、`AudioFacts::from_rendered(&mix)` で `peak_dbfs` と `clipped_samples` を確認してください。[ピーク時に再生されているサウンドを特定する](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/audio/src/mixer.rs)には、同じコマンドを `Mixer::render_unclamped` でリプレイします。

## 12. セーブ、チェックポイント、リプレイ

セーブは正規化された永続バイト列であり、互換性のあるビルドから読み込むことができます。チェックポイントは 1 つのライブ履歴とメモリページを共有する低コストなロールバック用の仕組みであり、セーブではありません。`restore` は同じ履歴内にとどまりますが、`checkpoint.open()` は新しい履歴を開始します。リプレイカプセルはセーブまたは引数から開始し、確定済みの入力と定期的なハッシュを記録します。`Replay` は再生前に ID、スキーマ、入力形状、乱数ミックス（chance mix）、およびティックレートを検証します。

`Registration::continues(current, old, steps)` は、保存済みの ID から現在のビルドへの直接のルート（route）を列挙します。各旧 ID は 1 回だけ登録され、すべてのリストは同じ現在の ID をターゲットとします。リスト同士が連鎖することはありません。たとえばリリース A の `u32` を B で秒からティックへ変更し、B から C でティックからミリ秒へ変更した場合、C における A 用のリストには両方の変換を含める必要があります。C における B 用の別リストには 2 番目の変換のみを含めます。B から C と並べて A から B を登録することや、重複したソースの登録、および自分自身を継承する ID の登録は拒否されます。

不透明な（opaque）ステップは `data::migrate::<Old, New>(f)`、`data::renamed(old_id, new_id)`、または `data::dropped(id)` で構築します。型付きステップは 1 レコードに対する純粋関数 `fn(Old) -> Option<New>` であり、`None` を返すとその行が削除されます。複数コンポーネントをまたぐステップは今後のインターフェースで提供される予定です。`Sim::load_reported` はレコード単位およびトップレベルのフィールドタグ単位の件数を返します。ステップによって供給された値は変更済み（changed）となり、スキーマ進化によって補完されたフィールドはデフォルト補完（defaulted）となります。ネストされたフィールドのレポートはまだ利用できません。各リリースで書き出したバイト列を保持し、レポート、継続ドライブ（continuation drive）、ハッシュとともに `exact-game-save-check::check` へ渡してください。これにより、ドライブ実行前に通常のロードとレポート付きロードが比較され、再セーブ後の ID が検証されます。投機的な処理の前には確定（confirmation）を保留してください。

```rust
pub fn exercise_state_boundaries() {
    let mut sim = Sim::new::<GuideGame>(GuideArgs::default(), 7, Identity::default()).unwrap();
    sim.hold_confirmation();
    sim.step(2);
    let checkpoint = sim.checkpoint();
    let save = sim.save();
    let mut loaded = Sim::load::<GuideGame>(&save).unwrap();
    sim.step(3);
    loaded.step(3);
    assert_eq!(sim.hash(), loaded.hash());
    sim.restore(&checkpoint).unwrap();
    assert_eq!(sim.tick(), checkpoint.tick());

    let mut recorded = checkpoint.open();
    let mut recorder = exact_game_replay::Recorder::start(&recorded, 1).unwrap();
    recorded.step(1);
    recorder.observe(&recorded).unwrap();
    let capsule = recorder.finish().unwrap();
    let mut replay =
        exact_game_replay::Replay::open::<GuideGame>(&capsule, Identity::default()).unwrap();
    replay.step_to(recorded.tick()).unwrap();
    assert_eq!(replay.sim().hash(), recorded.hash());
}
```

起こりうるエラー：すでに外部へ送出された出力より過去へ復元しようとすると、「a checkpoint at tick … is at or before the confirmed tick …: what left the world then cannot be taken back; open the checkpoint as a new history」として拒否されます。スキーマが一致しないカプセルでは、「capsule schema differs; use the recorded schema」と出力されます。

## 13. ゲームのテスト

知っておくべき最も重要な点は、シナリオは「凍結された開始状態、順序付きのドライブ、読み取り専用の観測」からなるデータであるということです。表示されるアニメーションのテストについては、[ティック間の起動動作を確認する](/exact-docs-ja/docs/learn/games-3d/#check-a-boot-between-ticks)を参照してください。

開始点には引数、セーブ、またはカプセルを指定できます。この例ではアクションの押下と解放、ビュー 0 へのポインティング、セーブとロード、ロールバックと再シミュレーション、記録とリプレイを行います。シナリオを実行するには `scenario().run::<G>()` を呼び出し、返された `Report` に対してテスト内では `report.assert()` を呼び出すか、真偽値の判定として `report.passed()` を確認します（`report.summary.passed` が通過した行数のカウントです）。アサーション（Expectation）ではワールドの状態（state）やティックから出力された内容（キュー、メッセージ、ルック（`Expect::look(Look::entity(entity, view).inside_view())` ― `.renderer(|| { let mut r = Renderer::new(Default::default(), 0, 1); <G as WebGame>::producers(&mut r); r })` によるレンダープロデューサーのアタッチが必要）、予算、または固定（pin）されたワールド/出力ダイジェスト）を検査します。待機（wait）には上限があり、最後に観測された値を報告します。`press` は押下と解放を行って 1 ティック進めます。`release` は解放して 1 ティック進めます。`hold` は押下した状態で指定ティック数だけ進めてから解放します。`message` はメッセージを送信して 1 ティック進めます。`axis` は軸の値を設定（別の設定があるまで保持）して 1 ティック進めます。`advance` は指定ティック数だけ進めます。シード済み失敗（seeded failures）は保持し、シナリオがそれぞれを拒否することを示してください。`scenario.drive()` は新規ワールドの開始、固定入力ステップ、およびピンティックをエンコードし、`drive::<G>` がネイティブと wasm の共通エントリポイントになります。どちらも、ピンがないドライブや、互いに異なり単調増加しないティックのピンを持つドライブを拒否します。`run::<G>` にはピンは不要です。ターゲット間でそのティックを比較するには、最後のステップの後に `.expect(Expect::pin(Default::default()))` を追加してください。計算量法則はカウントされた上限（counted ceilings）として記述し、少なくとも 8 倍以上離れたサイズでテストしてください。

1 つのエンコード済みドライブをネイティブおよび wasm として実行するには、`game/scripts/architectures` にパッケージとその書き出し/実行用の example を渡します（例：`game/scripts/architectures --histories exact-game-starter-2d drive`、ゲームのディレクトリからは `./game prove`）。example は `exact_game_scenario::drive_program::<Game>(drive)` を 1 回呼び出すだけの構成で、エンコード済みドライブの書き出しまたは実行のみを行います（`game/starter/2d/examples/drive.rs`）。スクリプトがパッケージの cdylib をビルドしてロードします。`--histories` を付けると各アーキテクチャがドライブを次の 3 通りの方法で実行し、すべて同じピンが得られる必要があります。すなわち、中断なしの連続実行、開始時と各ピンでセーブして再ロードする実行（`loaded`）、およびすでに一度実行済みのプロセス内で再度開始する実行（`restarted`）です。ページを持つゲームはフックを書く必要がありません。スクリプトの `cfg(exact_architecture)` の下では `exact_game_web::export!` がドライブ用のエクスポートも展開するため、そうしたゲームでは `drive_exports!` を重複して記述しません。ページを持たないクレートは、`src/lib.rs` 内の `cfg(all(target_arch = "wasm32", exact_architecture))` の下に（独自の `unsafe` を書かずに）`exact_game_scenario::drive_exports!(Game);` を記述し、`[lints.rust]` の check-cfg リストに `cfg(exact_architecture)` を宣言します。

```rust
use exact_game_scenario::{
    Budget, BudgetKind, Condition, ConditionValue, Expect, JournalRange, PlayerStart, Scenario,
    Start, Step, ViewStart,
};

fn ticked(read: &Read) -> ConditionValue {
    let ticks = read.resource::<GuideClock>().ticks;
    ConditionValue::new(ticks == 6, ticks.to_string())
}

pub fn scenario() -> Scenario {
    let start = Start::new(&GuideArgs::default(), 7, Identity::default())
        .player(PlayerStart::new(Player(0), &["move", "chime"]))
        .view(ViewStart::new(0, 640.0, 360.0, 1.0));
    let nudge = data::encode(&0.5f32);
    let scenario = Scenario::new("the guide game ticks", start)
        .step(Step::press(Player(0), "chime"))
        .step(Step::pointer(
            Player(0),
            0,
            PointerPhase::Down,
            [120.0, 80.0],
        ))
        .step(Step::message(Player(0), "guide.nudge", nudge))
        .step(Step::advance(1))
        .expect(Expect::cue(
            "guide.chime",
            None,
            1,
            JournalRange::SinceTicks(4),
        ))
        .expect(Expect::message("score", 1, JournalRange::SinceTicks(4)))
        .step(Step::release(Player(0), "chime"))
        .step(Step::save_load())
        .step(Step::rollback(1))
        .step(Step::record_replay())
        .expect(Expect::world(Condition::new("six ticks", ticked)))
        .expect(Expect::budget(Budget {
            kind: BudgetKind::RowsWritten,
            at_most: 32,
        }));
    #[cfg(debug_assertions)]
    let scenario = scenario.prove_scratch();
    scenario
}
```

起こりうるエラー：開始状態を指定せずに `Scenario::named` で構築すると、「scenario has no start; construct it with `Scenario::new`」として拒否されます。

## 14. ページ

`export!` が wasm ABI を提供します。`game/web` にあるページの JavaScript がブラウザのクロック、デバイス、サーフェス、生イベントを管理しており、どのゲームもこれを直接編集しません。各ゲームのページは、そのクレートの横に置かれる定義ファイル `page.mjs` と 1 つのコマンドだけで構成されます。

1. **クレート設定。** `[lib] crate-type = ["rlib", "cdylib"]` を設定します。`exact-game-native` を `[target.'cfg(not(target_arch = "wasm32"))'.dependencies]` の下に置き、ウィンドウのエントリポイントを `not(target_arch = "wasm32")` で、`exact_game_web::export!(Game)` を `target_arch = "wasm32"` でそれぞれゲート（条件付きコンパイル）します。サウンドを鳴らすゲームでは `exact-game-web-sound` にも依存し、`exact_game_web_sound::export!(sounds())` を呼び出します。クレートのディレクトリは `game/Cargo.toml` の members に追加してください。
2. **`WebGame`**：後述のとおり `producers` と `identity` を実装します。ウィンドウの `Start` にも同じ `identity` を渡します。
3. **`examples/schema.rs`** では、ブリッジを持たないページ向けに `exact_game_web::schema::print::<MyGame>(SEED);` を呼び出します。[HUD を持つページ](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/web/README.md#the-page-schema)では `schema::Bridge` を使用します。どちらも `developmentCommands`、`input`、`argumentsShape`、`tickRate`、`seed`、および `export const names = {...};`（すべてのリスト、カラム、ルック、リソース、レコード、バリアントの ID とその名前の対応表。物理リソースが必要とするように各 `PagedMap` とその `Entry` を所有リソース配下として命名し、それらの ID 配下の他のレコードは拒否されます）を出力します。サウンドを鳴らすゲームでは `examples/sounds.rs` を追加し、バス ID とサウンド ID（`0x` に続く 16 桁の 16 進数）とそれぞれの名前の対応を出力します。

4. **`page.mjs`**。クレートの `Cargo.toml` の横に配置し、デフォルトエクスポートとしてページを返します。`name` は `--game` に渡す名前、`package` はそのクレートの `[package].name`、`title` はタイトルです。`tier` はページがリンクする対象であり、ビルドはこれをもとに brotli 圧縮後の上限サイズを決定し、リンク対象より低い tier を拒否します。選択肢は `simple`（160 KiB：コアと 2D 各種機能）、`sound`（208 KiB：前者に加えてサウンド）、`capabilities`（220 KiB：コライダー、歩行、ステアリング、空間インデックス、カメラ、画面エフェクト、サウンドなし）、または `whole`（300 KiB：サウンド、クリップ、タイル、シーン、デバイス入力を含むケーパビリティ（capability）クレート群）です。`start` はページが `open` に渡すオプションを受け取るゲームの `Args` であり、`options => ({ ... })` の形式で記述します。これは単独で動作する必要があります。ワーカーはオブジェクトを単体で評価し、スコープ内には `options` と `BigInt` しか存在しないため、モジュールの定数、`this`、`import`、`BigInt(…)` 以外の関数呼び出しは該当の行と列で拒否されます。値はインラインで記述してください。`keys` はキーコードを、ページが `Pressed` と `Released` として送信するアクションにマッピングします。whole-tier のページでは、代わりにウィンドウと同様にゲーム自身のバインディングでプレイすることもできます。`keys` の代わりに `devices: true` を指定し、`export!` の横に `exact_game_web::export_devices!(bindings())` を配置します。するとページは各キー、ポインターとそのボタン、フォーカスをセッションのデバイスルールに送信し、`game.rebind(rows)` でページから再バインドできます（1 行の `act KeyF`、または軸のターゲットと 4 つのキーを指定）。これにより tier の上限に 20 KiB が追加されます（`game/web/pages.mjs` の `DEVICES`）。Grey box（`game/fixtures/greybox`）がその例です。残りのフィールドにはデフォルト値があります。`html`（共有ページ）、`seed`（ページのワールドが開始するシード値で、`examples/schema.rs` が出力するものと一致させます。独自のワークスペースを持つゲームでは明示します）、`dist`（`web/dist`）、`record`（`game/web/bytes-recorded.json` の `<name>-nightly` および `<name>-stable` 行）、`check`（チェックページ：プローブをビルドする `example` と書き出す `wasm` を指定します。`instrument: true` を指定するとエンジンの計装済みコピーのページ上でチェックし、そうでなければクエリでそれらを読み込むゲーム自身のページ上でチェックします。ページが `open` と並んでインポートする `module` には `exports` が必要です）、そしてツールチェーンごとの `namesHeld` と `allowances` です。`store`（`{ save, settings, persist }`、ストアが許可する名前を指定）を持つページは、ゲームが読み込みを拒否したセーブデータを保持します。`onError` が拒否を報告し、そのバイト列はセーブ名および書き込み時のアイデンティティの下にあるストア専用の場所へ保存され（どの作成者の名前もそこには到達しません）、そのセーブデータの代わりに新しいワールドが開始されます。ページは `refused()`（`{ save, identity, bytes }` または `null`）でそれらを読み取り、`forgetRefused()` で削除します。リセット用の `forget()` を含め、他の操作でこれらが置き換えられたり削除されたりすることはありません。保持できない場合（すでに 1 つ保持されている場合やストレージが拒否した場合）、何も書き込まれません。拒否されたセーブデータは元の場所に残り、両方の拒否が報告され、セッションはすべての保持と設定が拒否された状態で新規に実行されます。この状態は `forget()` を呼ぶまで続き、`forget()` は保持できなかった拒否済みセーブデータを完全に破棄します。ページが離席時間を要求するには `away: { topic: 'garden.away', most: 86400000 }` を指定し、そのトピックを `U64` のミリ秒としてエクスポートします。`store` がある場合、ホストはワールドとともに注視時のウォールクロック時刻を記録し、次のティックまでの経過時間を最大 `most` までの順序付けられたスパンとして取り込みます。表示中のフレームは一時停止中でも注視扱いとなり、時計が逆行しても何も変化しません。以前のセーブデータに `wall` がない場合は、有効な `resume.page.at` が一度だけそれを補います。起動時の通知は、到着と可視性の調整後に行われます。away セッションでは、`save()` は `{ bytes, wall }` を返し、`load()` はそのペアを要求します。読み込みに失敗した場合、どちらのフィールドも適用されません。

型付きの拒否を持つゲーム（`game/fixtures/lantern-field/src/refusal.rs` のような `refusals!` テーブル）は、`refusals: { file: 'src/refusal.rs', count: 2, marker: 'use 1 for the normal field' }` を追加します。`file` は記述ディレクトリーからの相対パスのテーブル、`count` はそれが宣言する行数であり、これと異なる場合ビルドは拒否されます。そのページの `refusals.json` にはエンジンの行とこれらのみが含まれ、他のゲームの行は含まれません。`marker` はその文のフレーズであり、ゲームのどの配信物にも含まれてはなりません。これがない場合、そのチェックは実行されません。
5. **1 つのコマンド。** `bun game/web/build.mjs --game NAME --record` は配信物をビルドし、計測値と台帳を記録します。`--toolchain stable --record` は stable で同じことを行います。それ以降は `bun game/web/build.mjs --game NAME --check` でページをその記録と tier に適合させます。tier を超過する行には `"tierAllowance": {"bytes", "for"}`（超過分の整数 KiB 数とその理由）を記載します。その tier の上限は、既定の上限値にこの超過枠と、チェックアウトに対して記録が許容する 512 を加えた値になります。`--record` は許可枠（allowance）を変更しません。許可枠のテーブルは `game/web/tests/bytes.test.mjs` にあります。開くには `--development --serve` を追加します（配信ビルドには `game/scripts/optimizer.mjs` にホストプラットフォーム向けにピン留めされたオプティマイザーが必要です）。`--help` でゲーム一覧を表示します。スタンドアロンゲームの場合は、リンクされたエンジンチェックアウトから `--game <dir>` を使用します。ビルドはそのゲームのマニフェスト、ロックファイル、`target/` を使用し、`page-records.json` を `page.mjs` の横に保持します。ページは `page.mjs` からの相対パスとして `assets: 'assets'`、`looks: 'content'`、またはその両方を設定できます。エクスポートされた記述を第 1 引数へ書き出すために `examples/description.rs` を用意してください。別のパッケージが look や picture を宣言している場合は、`lookPackage` にそのパッケージ名を設定し、example をそちらに配置します。`Game::finalize_description` で picture を宣言し、`exact_game_web::export!(TheGame, supplied)` と `exact_game_web_pictures::export!(TheGame)` をエクスポートします。look には `exact_game_web::export_looks!(Listed)` を追加します。エンジンは両方の入力をまとめてチェックします。開発ビルドでは独立した `looks` ファイルを読み込み、配信ビルドではそれらの行を Wasm にコンパイルします。`looks` を持つスタンドアロンページでは、`./game prove` が同じ入力をチェックし、それらの行を証明用 Wasm ライブラリにコンパイルします。ドライブの開始は引き続き引数のみから行われます。

6. **ページの HTML**（`html` または共有ページ）には、head の先頭に UTF-8 宣言が 1 つ必要です。`<meta charset="utf-8">` と `<meta charset="UTF-8" />` のどちらも動作します。古い `http-equiv="Content-Type"` 宣言があれば削除してください。ビルドはコメントやテンプレート内の宣言を無視します。ビルドはページのパース時に起動を開始する 2 つの要素を挿入します。`<link rel="modulepreload" href="./host.mjs">` と、`./worker.mjs` を開始するインラインスクリプトです（読み込み時にデバイスが要求されます）。これらは charset タグの直後、または head に `<base>` や `<meta http-equiv="Content-Security-Policy">` がある場合はそれらの最後のものの直後に配置され、ページ自身のスクリプトと同じように解決・制御されます。ビルドは HTML の仕様どおりに head を読み取ります。コメント、`template`、クォートされた属性値、および `script`、`style`、`title`、`noscript` のテキストは head の要素とはみなされません。head を確実に読み取れない場合（コメントや上記の要素が閉じられていない、head の終了が見つからないなど）、ビルドは何も挿入せず、出力にその理由を表示し、ページは `open` 時にワーカーを起動します。スクリプトは、ページの `import { open } from './host.mjs'` がホストを解決するのと同じようにドキュメントのベース URL に対してワーカーを解決します。`open` は自身のモジュールの URL に対してワーカーを解決し、両方の URL が一致する場合にのみ早期起動したワーカーを引き継ぎ、一致しない場合はそれを終了して自身のワーカーを起動します。`host.mjs` と `worker.mjs` はビルドが書き出したとおり同じ場所に並べて配置してください。`open` に引き継がれなかったワーカーは `pagehide` で終了し、起動に失敗したワーカーも終了します。インラインスクリプトを禁止するポリシー（`meta` またはレスポンスヘッダーで `'unsafe-inline'` を含まない `script-src`）は挿入されたスクリプトを拒否しますが、その場合でもページは head での先行起動なしに `open` 時に起動します。

Belfry の記述例は次のとおりです。

```js
/** Belfry's page: a climb past bells with tiles, clips, capabilities and sound, a whole 2D game's tier, with its own HTML. */
export default {
  name: 'belfry',
  package: 'exact-game-belfry',
  title: 'Belfry',
  tier: 'whole',
  html: 'web/index.html',
  shaders: 'tiles, sprites, shapes, numbers and text in fixture.wasm; sounds are generated by the mixer module; the atlas is generated at startup',
  start: options => ({ paused: false, soot_speed: options.sootSpeed ?? 0.85, cinder_interval: options.cinderInterval ?? 80 }),
  keys: { ArrowRight: 'right', KeyD: 'right', ArrowLeft: 'left', KeyA: 'left', Space: 'gust', ArrowUp: 'gust', KeyW: 'gust', KeyR: 'restart' },
  // Names its delivery still holds until their owners change: the engine's hand-written shapes, the tiles' and the paged map's,
  // looks declared by type name; stable also keeps panic messages' type names. Each only falls.
  namesHeld: {
    nightly: ['Colour', 'Entity', 'Entry', 'Frame', 'Layer', 'Number', 'PagedMap', 'Pose', 'Quat', 'Rotation', 'Shape', 'Sprite', 'Text', 'TileLayer', 'Vec2', 'Vec3'],
    stable: ['Cell', 'Colour', 'Entity', 'Entry', 'Frame', 'Layer', 'Number', 'PagedMap', 'Pose', 'Quat', 'Rotation', 'Shape', 'Sprite', 'Text', 'TileLayer', 'Vec2', 'Vec3', 'WorldPose'],
  },
  allowances: { stable: { sort: 25_858 } },
};
```

ビルドはコンパイル前に、フィールド名とその形式を示して不正な記述を拒否します。フィールドの欠落、不明な tier、隣接するクレートでもワークスペースのメンバーでもないパッケージ、`options => ({ ... })` の形式で書かれていないか単独で動作しない `start`、`check.exports` のない `check.module` などが対象です。コンパイル後には、配信物がリンクする対象より低い tier を拒否します。記録行がない配信物では `--record` コマンドが表示されます。2 種類の拒否では記述に行を追加する必要があります。サイドカーが所有する名前が配信物に含まれている場合（`namesHeld`：減少のみを許すリスト。stable ではパニックメッセージの型名が保持されます）と、float フォーマットなど上限を超える種類の関数が含まれている場合（`allowances`：それをリンクしているものを明記します）です。Belfry のクリップは型付きの拒否を使用しており、その配信物のページ化された差分は float フォーマットなしで正規のキーとセルデータを保持します。タイルクエリのエラーは stable でも引き続き float フォーマットを保持します。

スタンドアロンゲームの場合は、エンジンチェックアウトから `bun game/web/check.mjs --game <directory>` を実行して [GPU Chromium での初回描画を確認](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/web/README.md#check-a-release-in-chromium)してください。ゲーム固有のチェックでは、ページの横のモジュールが `checkPage(name, { check })`（`game/web/tests/page.mjs`）に、ブラウザー、ページのオリジン、およびプロファイルを受け取る関数を渡します。Belfry の `web/check.mjs` は保持されたページ上で 10 秒間のキー入力を実行し、ワールドのハッシュとフレームのダイジェストをピン留めした値と比較し、その後 `assertPresented` でキャンバスをフレームと照合します（最初の部屋が着色する領域）。それぞれのシード（`--seed key-does-nothing`、`start-dropped`、`unpresented`）は、すべてのプロファイルで失敗しなければなりません。

単一のオフライン HTML ファイルから Canvas 2D で公開されたスプライトを描画するには、[デバイスフリーのページ例](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/web/examples/canvas2d/README.md)に従ってください。HTML で HUD を構築する場合は、`const COUNT: Publication<Record> = Publication::named("count")` を宣言し、`publish::list()` を登録して、`present.global` 内でスコープ経由で保存された状態（state）を読み取りながら `out.look(Publish::new(COUNT, &record))` を指定します。ゲームのエクスポートの横に `exact_game_web::export_bridge!()` を追加し、ページがイベントを受け取る場合は `export_messages!()` も追加します。`bridge_new` をエクスポートするカスタム `calls!` リストでは、`reader.history(s)` を返す `bridge_history(s, reader) -> u64` もエクスポートする必要があります。`examples/schema.rs` では、`exact_game_web::schema::Bridge::new(&ACTIONS).publication(COUNT).print::<MyGame>(SEED);` を呼び出します。[カウンターの例](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/fixtures/bridge/examples/schema.rs)のように、ページが送信するトピックには `.message_in(ADD)` を、受信するトピックには `.message_out(ADDED)` を追加します。ゲーム自身のページは `open(canvas, { keyTarget, onPublish, onMessage, onError })` を使用します。埋め込みアプリでは `page.mjs` に `embed: { html, command }` を指定し、ビルドされた `embed.mjs` から `mount` をインポートして、`keyTarget`、名前付き引数リテラル、`onRecord(record, sequence)`、`onError(reason)`、およびオプションの `onRefused(reason)` を渡します。`mount` は直ちに `{ ready, post(text), close() }` を返します。`ready` は最初のスナップショットの終了マークに対するコールバック完了後に `true` で解決され（公開可能なものがない場合は空レコード）、先に閉じられた場合は `false` で解決され、起動失敗時には拒否されます。`post` は受理されると `true`、拒否されると `false` を返し、拒否は `onRefused` のみに通知します。`close` は待機しません。隣接する `bridge.json` には、配信ファイル、コマンド、および各 publication のプレーン形状、最大正規エンコーディングサイズ、ネスト上限が記載されます（フィールドを持つタプルまたは列挙型の場合は `plain: null`）。publication は最新のバイト列を保持し、省略されると取り下げられ、アタッチまたは復元時に再送され、ハッシュ、セーブ、カプセルには含まれません。デフォルトの上限は文字列が 4,096 UTF-8 バイト、シーケンスが 256 要素、1 パケットが 64 KiB、組み立てられたレコード全体が publication の正規エンコーディングで 262,144 バイトであり、ポスト前にワーカーによってチェックされます。公開された `None` は `null` のまま残り、フィールドを削除するのは取り下げ（withdrawal）のみです。スナップショットは必要に応じて複数パケットにまたがり、終了マークがページを呼び出す前に組み立てられます。パケットには自身の履歴が記されるため、ロードまたは復元時には保持されていた古いレコードが破棄されます。±(2^53 − 1) の範囲外の 64 ビット整数は、そのフィールドパスで拒否されます。ワーカーは 1 つのパケットを、レコード配信時の `onRecord` に続いて返される確認応答まで保持し、待機中の publication を名前ごとに統合します。`Result` を返す HUD ではパブリッシャーと同じ宣言を使用し、`let Some(record) = sim.looks().read_publication(COUNT)? else { return Ok(()) };` と記述します。描画をスキップするのは値が欠損している場合のみです。エラーは伝播するかログに記録してください。デコード結果に対して `.ok()?` を呼ぶと、レコードの不一致が値の欠損として隠蔽されてしまいます。ネイティブの埋め込み側は描画後（presenting 後）に `Session::publications()` を呼び出し、続けて `take_publications(&mut reader, callback)` を呼び出します。ライブページは `performance.now()` で時間を進めるため、`advance(n)` の前に `game.clock("held")` でクロックを停止させてください。

```rust
use exact_game_tiles::Tiles;
use exact_game_web::{Renderer, WebGame};

/// The game's identity, which a save carries and a load checks: the number of its
/// logic; it reads no simulation content. Its page and its window give this one.
pub const IDENTITY: Identity = Identity {
    logic: 0x6775_6964_6501,
    content: 0,
};

impl WebGame for GuideGame {
    fn producers(renderer: &mut Renderer) {
        renderer.add(Tiles::new(guide_atlas()));
        renderer.add(sprites());
    }
    fn identity() -> Identity {
        IDENTITY
    }
}

#[cfg(target_arch = "wasm32")]
exact_game_web::export!(GuideGame);
#[cfg(target_arch = "wasm32")]
exact_game_web_sound::export!(sounds());
```

うまくいかない場合：ライブクロック下で明示的に時間を進めると “clock live; fix: hold it before explicit advance” と出力されます。キーを離したときにアニメーションが止まる場合は、[カメラが静止している間もフレームを要求](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/web/README.md#animate-with-a-still-camera)してください。

## 15. ウィンドウ

ウィンドウはページと同じワールドを実行します。`exact_game_native::run` はゲームの `Options`（ゲームの `Identity` とその引数、シード値、および描画を行うプロデューサーから作られる開始情報、`Bindings`、ポイント単位のビューサイズ）を受け取り、コマンドラインを読み取ります。セーブデータにはアイデンティティが含まれており、別のゲームのセーブデータの読み込みは拒否されます。フラグなしで実行するとウィンドウが開きます。ネイティブのピクセルアサーションやソフトウェアアダプターの設定については、[配信されたピクセルを確認する](/exact-docs-ja/docs/learn/games-3d/#check-the-delivered-pixels)を参照してください。ウィンドウのスレッドはイベントを転送するだけで、ワールドスレッドがワールドとデバイスを所有し、ティック、描画、プレゼンテーションを順に行い、何も変化がない間は何も送信せずに待機します。ウィンドウはキー（W3C 名による）、ボタン、ポインター、フォーカスをセッションに渡し、セッションは第 4 節のとおりゲームの `Bindings` を適用します。ポインターはビューの 1/64 ポイント単位で届きます。macOS 上のゲーム前面にネイティブコントロールを配置する方法については、[AppKit のドラッグ所有権](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/native/tests/overlay/README.md)を参照してください。[UIKit マッププレビュー](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/fixtures/drift/examples/uikit/README.md)はシミュレーターおよび実機で動作します。これはプレイ前に描画を行い、独立したマップをプレビューしている間ゲームを一時停止します。[AppKit ウィンドウ](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/session/examples/appkit/README.md)は 1 つのディスプレイリンクから 2 つのセッションを駆動し、各ティックとフェーズを復元します。

ページの `Audio` バンクとともに `Start` に `exact_game_native_sound::consumer` を組み込みます。ライブウィンドウは最初のターンの後にデフォルト出力を開きます。[リスナー音量](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/web/README.md#sound)を 35% に設定するには `world.volume(exact_game_audio::BusId::MASTER.0, 350)?` を使用します。held 実行ではデバイスを開かず、リスナー音量適用前のミックスダイジェストを記録します。

`--held --ticks N` はウィンドウやクロックを使わず、実行のたびに同じフレームを描画します。`--input FILE` は 1 行 1 ステップのスクリプトを与えます。形式は `30 key KeyD down`、`40 pointer 100 80 down`（ビューのピクセル単位、範囲外は負値）、`41 lock granted`、`42 motion 0.0625 -2`（相対ホスト単位）、`43 wheel 0 0.75`（行数）、`44 lock lost`、`45 focus lost`、`50 size 400x300 2`（スケール付きの論理ポイント）、`55 args <hex>`（コアのエンコーディングによるゲームの引数で、一時停止中のゲームはこれにより再開します）、`60 draw 0.5` などです。`--hash`、`--screenshot PNG`、`--report JSON`、`--save FILE` は実行終了時点の出力を取得します。セーブデータはワールドを保持します。読み込みを行うとデバイス制御が解放され、保留中の移動量は破棄されます。ライブホストはキーやボタンを物理的に押下状態として扱い、キャプチャーには新しいジェスチャーが必要です。`--offscreen --seconds T` はオフスクリーンターゲット上でライブクロックを実行し、フレームのタイミングを出力します。

```rust
use exact_game_native::Options;

/// `fn main() -> std::process::ExitCode { exact_game_native::run(window()) }`
pub fn window() -> Options<GuideGame> {
    let start = exact_game_native::Start::new(IDENTITY, GuideArgs::default());
    let start = start
        .seed(11)
        .producers(<GuideGame as WebGame>::producers)
        .consumer(|run, reader| exact_game_native_sound::consumer(&sounds(), run, reader));
    Options {
        title: "Guide",
        start,
        bindings: Some(bindings()),
        size: [640.0, 360.0],
    }
}
```

同じルート（route）の時間を計測するには、ウィンドウで `--seconds 20 --input FILE` を実行するか、`--offscreen` を追加します。永続ストアのない開始構成と、デバイスイベントのみからなるスクリプトを使用してください。スクリプトは物理入力を置き換えます。1 フレームが複数ティックにまたがる場合でも、各イベントは指定のティックに到達します。最後のイベント以降も実行が進むよう十分な時間を確保してください。最終のシミュレーションハッシュを確認するには、報告されたティック数を `N` に、出力された `--size` と `--scale` を指定して `--held --input FILE --ticks N --hash` で再実行します。ポインター位置はピクセル単位であるため、ウィンドウサイズは固定してください。

## 16. 動作が遅い、またはサイズが大きい場合

各スクリーンショットの最終フレームについて `./game inspect --report --json` を実行します。`shots[].render_workload` 内の `render_passes` と `draws` は送信されたコマンド数を数えます。`direct_indices` と `direct_vertices` は、それぞれインデックス付きおよび非インデックスの入力数にインスタンス数を掛けた値です。`indirect_draws` サブセットの入力数は不明として扱われます。アニメーションモデルについては、`./game inspect --report` が現在のスロット数、ピーク時のスロット数、上限、およびスロット不足のためレストポーズで描画されているオーナー数を表示します。スロットに空きができると、待機中のオーナーは自動的に再開します。各プールの `shots[].look_report.capacities` と、プロデューサーおよびコード別の件数を示す `rejections` を確認してください。保持されている各 `ModelLook` は、剛体の背景オブジェクトやビューオーバーレイを含め 1 スロットを使用します。ピーク値はプロデューサー作成以降のすべてのビューにわたる最大値です。`A-animate-capacity` を修正するには、`animated_models` または `socket_models` のインスタンス容量を増やすか、保持するオーナー数を減らしてください。追加されたスロットごとに、設定された行列行あたり 48 バイトの GPU メモリが予約されます。ソケットモデルではさらにスロットあたり 64 バイトの GPU メモリが予約されます。タイミングについては、レンダラーの `sync` と `frame` を個別に計測してください。行の書き込み、伝播、ページコピーについてはシナリオバジェットとコアカウンターを、コード・データ・圧縮後バイト数については配信ビルドを確認してください。

1. 一般的なクエリ半径から大きく外れたセルサイズは、多数の個体や多数のキーをスキャンする原因になります。半径と密度に合わせてセルサイズを調整し、バッチ処理を行ってください。
2. 毎ティック書き換えられる look は、プレゼンテーションとアップロードをダーティにします。原因となる値を一度保存し、track またはスコープ依存関係を使用してください。プレゼンテーション専用の値には `authored! { Listed { params: [], tables: [], looks: [Style => KEYS] } }`、`looks of Style` テキスト、および `out.look_row::<Style>(key)` または `view.look_row::<Style>(key)` を使用します。`Game::look_bake` には `authoring::look_bake::<Self, Listed>()` を設定します。これによりリストが定数を所有し、セッション作成前にその記述をチェックします。ゲームはリスト内容や読み取りをビルドフラグで分岐させてはなりません。裸の `looks: [Style]` はキーを宣言しません。未宣言の読み取りは、行が存在していても型付きエラー E0751 を発生させます。present 内で発生した他の拒否と同様に、セッションはポイズン状態になり以降の呼び出しを拒否しますが、最後の完全なフレームは公開されたままになります。ネイティブホストは拒否を捕捉し、ページホストはそのインスタンスのトラップを捕捉するため、プロセスは動作し続けます。宣言を修正した後、チェックポイントを開き直すか新しいセッションを作成してください。
ページビルドは `authoring::describe` をエクスポートし、`--look-rust PATH --look-package PACKAGE` をベイクして、`EXACT_LOOK_ROWS_<PACKAGE>` および `EXACT_LOOK_DESCRIPTION_<PACKAGE>`（大文字、ハイフンはアンダースコアに置換）を渡します。ベイクなしで look 型をリストする配信ビルドはコンパイルエラーになります。開発セッションは置換用の `LookPart` をインストールし、look ヒントは値を制約せずにコントロールをガイドします。ページは `looks` ディレクトリーを指定し、`export_looks!(Listed)` をエクスポートして、ネイティブの `description` example を用意します。ボタンには 1 つの `#[development_commands]` 列挙型に `Data` を derive し、`Game::finalize_description` 内で `development! { description.commands::<Commands>(); }` と記載して、ティック内の `development!` ブロックで `input.development::<Commands>()` を読み取ります。配信パネルはフィールドとヒントからコントロールを生成し、その範囲をチェックし、各押下に対して受理されたティックを返します。コマンドはリプレイ可能な入力であり、look テキストやリビジョンを変更せず、現時点ではカプセルに入れることはできません。コマンドは `debug_assertions` または `--cfg exact_game_development` が有効な場合にのみ存在し、それ以外のビルドはすべてのターゲットで配信ビルドとなります。コマンドを廃止しても、そのタグは永久に予約されたままになります。そのコマンドが保留中のセーブデータでも引き続き読み込むことができ、ゲームは次のティックで読み取り不能なペイロードを処理します。Plant Life は `Unreadable` を一度キューに入れ、他のすべてのワールド数量は変更しません。

3. 毎ティックのアロケーションは処理を見えにくくし、負荷を増大させます。ゲーム用バッファーには `World::with_scratch` を、school には `school_each_buffered` を使用してください。空間セルは空のラン容量を保持し、新しいレイヤーマスクに再利用します。セルスロットとランベクターはインデックスが再構築または破棄されるまでピーク容量を保持し、ワールドが縮小しても解放しません。占有率の新たなピークによって引き続きアロケーションが発生する可能性があります。アロケーション則はダイジェストスクリプト全体をウォームアップし、復元してリプレイしたうえで、ウォーム状態のティックにおける最大値を確認します。

以下の実行可能な則は、8 個および 64 個のドットにおける 1 つの空間バッチで訪問されるセル数をチェックします。保持されたシードはそのバッチをドットごとに 1 回繰り返します。

```rust
#[cfg(debug_assertions)]
pub fn assert_spatial_cost(args: GuideArgs) {
    let mut sim = Sim::new::<GuideGame>(args, 7, Identity::default()).unwrap();
    let before = sim.edit(|world| spatial::of(world).work());
    sim.step(1);
    let after = sim.edit(|world| spatial::of(world).work());
    let cells = after.cells - before.cells;
    let bound = 48 + u64::from(args.dots) * 2;
    assert!(
        cells <= bound,
        "visited cells {cells} exceed the one-batch bound {bound}"
    );
}

#[cfg(debug_assertions)]
pub fn check_candidate_cost_at_two_sizes() {
    for dots in [8, 64] {
        assert_spatial_cost(GuideArgs {
            dots,
            ..GuideArgs::default()
        });
    }
}
```

うまくいかない場合：バッチを繰り返すシードは、訪問セル数が固定値 48 にドットあたり 2 を加えた上限を超えるため拒否されます。

## 17. ページ化された状態（state）とタイル

`PagedVec<T>` と `PagedMap<K, V>` はプレーンな `Data + Copy` 値を保持し、キーはさらに `Ord` を実装します。読み取りは値を借用し、ベクターの書き込み側はミュータブルな参照外し時にマークします。クローンはページ参照を保持します。マップのインターフェースは `get`、`insert`、`remove`、およびキー順の `iter` です。共有された部分的な末尾に対するベクターの `push` はその末尾をコピーしますが、ページ境界では既存のページをコピーしません。

ページ化されたフィールドを含むリソース（resource）では、保存されるすべてのフィールドをカバーする `PagedResource::paged_hash` と `paged_difference` の両方を実装し、リスト登録後に `Registration::paged` を呼び出します。`PagedDifference::vector` とマップの `first_difference` には外側のフィールドタグが含まれます。`Sim::first_difference` は保持されているページ化ルート（root）同士を比較し、フリー関数の `first_difference` は外部セーブデータを比較します。どちらも欠損値を報告する前に共通プレフィックスを比較し、インデックスまたはキーの名前を示します。ページ化登録を行うと、リソース全体の警告が抑制されます。

`==` と `changes` は正規の保存内容に基づいて応答するため、ティック内で両方を使用できます。ベクターの等値比較には NaN と長さが含まれ、マップは物理スロットに依存せずペアを比較します。`changes` は異なる、または欠損しているインデックスやキーを昇順に正確に訪問し、同じ値の書き戻しや位置が移動しただけの未変更キーは省略します。共有されたサブツリーは 1 回のプローブで済み、共有されていない等しいベクターは各行を 1 回ずつ比較します。キャッシュされたハッシュが異なれば非等値であることが証明されますが、ハッシュが等しい場合でも引き続き比較が必要です。ミューテーション（mutation）中に巻き戻し（unwind）が発生したマップは以降の操作を拒否するため、チェックポイントを開いてください。キーを削除するとその物理スロットが再利用され、空になった末尾ページは回収されます。マップの内容はセーブデータが書き出すとおりのエントリ（挿入されたままのキーとその値）です。`K` の順序比較がキーのエンコーディングよりも少ない情報しか読まない場合、格納されたキーを順序比較上等しい別のキーで置き換えることは差分となり、格納済みキーに対する `insert` は値を書き換えて元のキーを保持します。内容に含まれない情報がティックの状態（state）に到達してはなりません。開発ビルドの作業カウンターは 1 つのプロセスが共有・コピーした量を計測し、借用された 2 つの行のアドレスはどのページを履歴間で共有しているかを示しますが、どちらもロードをまたいで保持されません。

シーケンシャルな処理には、`read_page(start)` がページ末尾までの密なスライスを借用します。`write_page(start)` はそのスパンに対するガードを貸し出し、最初のミュータブルな参照外し時にページが共有されていればコピーし、スパンを一度だけマークします。どちらのガードも、生存期間中の構造変更を許可しません。

タイルクエリは移動経路上のセルを横断し、各チャンクをキャッシュし、候補セル数が 65,536 を超えると拒否します。拒否された場合はクエリを短くしてください。レイは衝突判定レイのセマンティクスに従います。`solid_at` は一方通行プラットフォームを除外し、`platform_at` はそれが存在するかを問い合わせます。オーバーラップはプラットフォームを上方向からのみブロックします。ヒット結果は距離、エンティティ、セルの順にソートされ、同一エンティティ内ではコライダーがタイルより先になります。

タイルレイヤーは、y が上向きに増加する符号付きセル座標上に疎な 8×8 チャンクを持ちます。テキスト表現では最上行を先頭に列挙します。タイル ID は 1 始まりのアトラスセルであり、0 は非表示です。フラグには `SOLID`、`ONE_WAY`、`FLIP_X`、`FLIP_Y` があります。`set`、`get`、`fill`、`rectangle` は保存されたセルを読み書きします。空のセルは暗黙的に扱われます。以下のベクター例とテキスト例はガイドのチェック内で実行されます。

```rust
use exact_game_tiles::{Cell, Layer, Obstacles, TileLayer, ONE_WAY, SOLID};
pub fn paged_values() -> PagedVec<u32> {
    let mut values: PagedVec<u32> = (0..262_144).collect();
    let checkpoint = values.clone();
    *values.get_mut(17).unwrap() = 9;
    assert_eq!(checkpoint.get(17), Some(&17));
    values
}

pub fn tile_level() -> Layer {
    let legend = [
        ('.', Cell::EMPTY),
        (
            '#',
            Cell {
                tile: 1,
                flags: SOLID,
            },
        ),
        (
            '=',
            Cell {
                tile: 2,
                flags: ONE_WAY,
            },
        ),
    ];
    Layer::from_text([0, 0], "....\n.==.\n####", &legend).unwrap()
}

pub fn tile_registration() -> Registration {
    Registration::new()
        .list(exact_game_tiles::list())
        .paged::<Layer>()
}

pub fn tile_picture(read: &Read, present: &mut Present) {
    present.global(|out| {
        let layer = out.resource::<Layer>(read);
        out.instance("ground").look(TileLayer::new(&layer));
    });
}

pub fn walk_on_tiles(
    world: &mut World,
    character: Entity,
    tile_entity: Entity,
    motion: Vec3,
) -> kinematic::Walked {
    let layer = world.resource::<Layer>().clone();
    let obstacles = Obstacles {
        layer: &layer,
        entity: tile_entity,
        on: 1,
    };
    kinematic::walk_against(world, character, motion, &obstacles)
}

```

セットアップ中にレイヤーを挿入します。`present` からその `TileLayer` ルックを宣言し、次に `Tiles::new(atlas)` をレンダラーに追加します。プロデューサーはページマークを保持し、変更されたチャンクのみを再構築します。セクション 5 で説明しているとおり、`TileLayer.layer` は同じ `z` にある他のすべての 2D ルックとの前後関係を決めてタイルを配置し、`order` はタイルプロデューサー内での順序を並べ替えます。プロデューサーをレンダラーへ移動する前に `Tiles::report_index()` を保持しておき、その後 `chunk_report(&report.seen, &index)` を呼び出してチャンクの矩形とタイル数を取得します。デフォルトの `TileLayer.blend = Blend::Opaque` はカットアウト描画です。アトラスのアルファ値が 0.5 未満の部分は何も描画されず、残ったテクセルは色を置き換えて深度を書き込みます。シェイプと同じブレンドを使用するには、`blend` を `Blend::Alpha` または `Blend::Add` に設定してください。完全に不透明なアトラスでは不透明シェーダーが使われ続けます。

`solid_at`、`overlap`、`ray`、および `sweep_box` はセル単位またはワールド単位で結果を返します。それらの接触情報は、コリジョンクレートの法線、距離、接触点、深度、および正確性（exactness）を使用し、セル座標も併せて返します。`Obstacles { layer, entity, on }` を使うと、`kinematic::walk_against` はタイルとワールドコライダーに対して同じキャラクターソルバーを使用できます。`ONE_WAY` は上からの下方向への通過を受け入れます。`walk_against` は `&mut World` を必要とするため、`walk_on_tiles` と同様に、まず `Layer` リソースをクローンしてから、その軽量な共有ページスナップショットを `Obstacles` に借用させてください。コリジョンインターフェースで隣接するセル境界が区別された状態を保つため、コリジョン座標は原点から 4,194,304 セル以内に収める必要があります。

テキストエラーは、不正な凡例、不揃いな行、未知のセル表記、または座標オーバーフローを示します。レイヤーを組み込む前に入力を修正してください。数値コードによるタイルの拒否エラーはそれぞれ次の修正を示します。`E0401` は矩形境界の順序を整えること、`E0402` は未知のフラグを取り除くこと、`E0403` は有効なコリジョン形状を指定すること、`E0404` はコリジョン座標を小さくすること、`E0405` は有限のレイと正の方向長さを指定すること、`E0406` は描画パート ID が枯渇したレイヤーを分割することを意味します。

## 18. すべてのエンティティが動く場合

アクセスするすべての行に書き込むループは、そのことを明示できます。`for_each_run` は、すべての項（term）に存在する連続した行のまとまり（run）ごとに、最初のエンティティのインデックスと各項 1 つずつのスライス（読み取り項には `&[C]`、書き込み項には `&mut [C]`）をクロージャに渡します。すべての行が一致するページは、512 行の 1 つのまとまりになります。その代わり、貸し出されたすべての書き込み項のすべての行は、変更されたかどうかにかかわらず、最後の呼び出し後に取得される 1 つのリビジョンの下でマークされ、行ごとのガードとマークではなくページ単位で 1 回だけコストを支払います。

回転するキューブの群れやスウォームなど、ティックごとにほぼすべての行に書き込む箇所ではこれを使用してください。下記の `nudge_the_actor` のように、アクセスする行のうち一部しか書き込まないループでは `for_each` のままにしてください。そのような場面で密な形式を使うと変更されていない行までマークされてしまい、マークを読み取るすべての処理（プレゼンテーション、ポーズステップ、レンダラー、空間インデックス）が処理を再実行することになります。

```rust
pub fn drift_every_dot(world: &World, dx: f32) {
    world
        .query::<(&Dot, &mut Transform)>()
        .for_each_run(|_, (_, poses)| {
            for pose in poses {
                pose.0.translation.x += dx;
            }
        });
}

pub fn nudge_the_actor(world: &World, dx: f32) {
    world
        .query::<(&Actor, &mut Transform)>()
        .for_each(|(_, mut pose)| pose.0.translation.x += dx);
}

#[cfg(debug_assertions)]
pub fn check_dense_cost_at_two_sizes() {
    for dots in [8, 64] {
        let args = GuideArgs {
            dots,
            ..GuideArgs::default()
        };
        let mut sim = Sim::new::<GuideGame>(args, 7, Identity::default()).unwrap();
        sim.step(1);
        sim.reset_counters();
        sim.edit(|world| drift_every_dot(world, 0.5));
        let work = sim.counters();
        assert_eq!(work.guards_made(), 0, "a dense loop makes no guard");
        assert_eq!(work.mark_passes(), 1, "one pass marks the page");
    }
}
```

スライスで表現できないことは実行できません。実行中は各書き込みカラム全体が保持されるため、クエリに一致しない行であってもワールド経由でそのカラムの別の行にアクセスしようとすると、両方の行番号を示して保持の競合として拒否されます。他のカラムは自由に読み取れますが、`Transform` への書き込み中は `WorldPose` を読み取れません（§2）。存在するエンティティを変更することはできず、`Option<&C>` 項も受け付けません。スライス内の行の順序に結果が依存するループは、引き続き順序テスト（`Sim::permuted`）で検出されます。このテストでは各まとまりが 1 行の長さになり、順列で並べ替えられた順序で渡されます。また、まとまり内の行に対する開発用ウォッチは、ガードと同様にその変更を報告します。

## 19. 物理演算

使用するティアを選択します。平面（ボディが x・y 方向に移動し z 軸周りに回転）には `exact-game-physics-2d`、空間には `exact-game-physics-3d` を使います。どちらも同じ呼び出しを持ち、それぞれ固有のベクトル型を使用します（`apply_impulse` は平面では `Vec2`、空間では `Vec3` を取ります）。ティアを登録し、`setup` 内で `initialize` を使ってそのリソースとワールドの容量（`Limits`）を組み込みます。`Limits::default()` は空のワールドです。コンテンツに必要なすべての容量を指定するか、`Limits::sized(bodies, contacts, swept)` ですべてまとめてサイズ指定してください。ここで `contacts` は各パートの候補数（接触の有無にかかわらず、1 ティック内でバウンズが交差するすべてのパート）を数えます。容量を超えるステップは `StepError::Capacity` で拒否され、不足した `Limits` フィールド名、必要数、上限値が示されます。拒否されたステップは何も書き込みません。インパクトは容量制限ではなくレポートです。衝突数が `max_impacts` を超えるステップも受理され、`Impacts` は正規順序で最初の `max_impacts` 件を保持します。破棄された件数を読み取るのはツールだけであるため、ヒット数を数えるゲームでは、`max_impacts` が 1 ティックで発生し得るすべての衝突を収容できない限り、そのようなティックでカウント漏れが生じます。

ボディは 1 つのルートエンティティと、各形状に対する 1 つのコライダーパートで構成されます。チェックポイント、フォーク、セーブ、およびロールバックは、これらのコンポーネントをワールドの他のデータとともに保持します。ロード時には物理インデックスが再構築されます。`spawn_body` は `BodyDef`（モーション、ポーズ、速度、減衰、マテリアル、質量、スリープ可否、スイープ有無）と形状群（`BodyShape`：ソース、ボディ内のポーズ、レイヤー、接触対象）を受け取ります。どちらもプレーンな値であり、`new` の後に公開フィールドを設定します（`def.swept = true`、`shape.layers = 0`）。平面上のポーズは z 軸周りに回転します（`rotation: Quat::from_axis_angle(Vec3::Z, radians)`）。ソースは、どちらのティアでも使えるプリミティブ（`Shape::Sphere`、`Shape::Capsule`、`Shape::Box`）、またはワールドのテーブルにあるシール済み形状です。各ティアはこれを独自の形式で保持し、ゲームは `w.insert_resource` で組み込みます。平面では凸ポリゴンとチェーン（`Shapes2D::seal(polygons, chains)?`、それぞれ `Vec<Vec<Vec2>>`）、空間では凸包と三角形メッシュ（`ConvexHull3D` と `TriMesh3D` の `Shapes3D::seal`）です。`ShapeSource::convex(i)` はポリゴンまたは凸包を、`ShapeSource::terrain(i)` はチェーンまたはメッシュを指します。ジョイントは 2 つのルートのアンカーをそれぞれのルート座標系で一定の距離に保ちます。`spawn_joint(w, JointDef::pin(a, b))` は両者の原点をピン留めし、`JointDef::distance(a, b, length)` は両者を指定距離に保ちます。`hertz`（最大でサブステップレートの 4 分の 1）を設定するまでは剛体的に拘束され、設定すると `damping_ratio` で減衰されるバネになります。ソルバー係数が有限値にならないバネは、`spawn_joint` でもステップ実行時でも拒否されます（"joint coefficients"）。各呼び出しは行を書き込む前に引数を検証します。質量は明示的に指定しない限り、ソリッド形状と密度から算出されます。`Shelf` と同様に、エンティティはゲーム自身の保存された状態（state）に保持してください。[空間サンプル](/exact-docs-ja/docs/learn/games-3d/)では、ローカルオフセットを持つ複合ボディ、高速なボディ、ジョイントアンカー、および凸包やメッシュをシールする 2 つの手順を紹介しています。

- **静的なサンプリング済み地形。** `exact_game_physics_heightfields::{self as heightfields, Heightfield}` をインポートし、登録時に `heightfields::register` を選択します。すると、通常の空間 `step` が移動体の到達可能なセルを走査します。転がり抵抗を含める場合は `heightfields::register_rolling` を使用してください。`TriMesh3D::heightfield([nx, nz], [x0, z0], [dx, dz], &heights)?` で地面をシールしてメッシュを `Shapes3D` に入れ、静的ボディにその `ShapeSource::terrain` 序数を渡します。高さは +X 方向の行順に頂点ごとに 1 つ指定します。各セルは (min X, min Z) から (max X, max Z) へ対角線で分割されます。表面は片面であり、ローカル +Y 側から近づくボディを支えます。グリッドは 65,536 セル以内、ローカル座標は ±2²⁰ 以内に収めてください。ワールドへの配置はボディのポーズで行います。接触と衝突は、配置された座標の binary32 精度の間隔で解決されます。ワールド高さ 2²⁰ では、次に大きい高さは ⅛ 単位先になります。
- **円柱の代替と点群から構築する凸包。** `exact_game_physics_hulls::AddedHulls` をインポートします。`ConvexHull3D::prism(radius, half_height)?` はローカル Y 軸に沿った 24 角柱のソリッドを生成し、上下は平坦なキャップで、半径方向の不足は最大 0.856% に丸め誤差を加えた範囲に収まります。`ConvexHull3D::from_points(points)?` は体積を張る最大 64 点と最大 64 面の境界面を受け付けます。どちらも凸包テーブルに入り、`ShapeSource::convex` を使用します。

```rust
use exact_game_core::math::{Pose, Vec2, Vec3};
use exact_game_core::*;
use exact_game_physics_2d::{self as physics, BodyDef, BodyShape, Motion};

/// The game's own record of its bodies: a resource, so saved and hashed with them.
#[derive(Clone, Copy, Debug, PartialEq, Data)]
pub struct Shelf {
    pub paddle: Entity,
    pub boxes: [Entity; 3],
    pub paddle_x: f32,
    /// Ticks in which a contact between two bodies began.
    pub touches: u32,
    /// The body a ray along the floor found at the last tick.
    pub seen: Option<Entity>,
}

components! { resources: [Shelf] }

/// The capacities of this world: the default is an empty world, which refuses
/// its first body's step.
pub fn limits() -> physics::Limits {
    physics::Limits {
        max_entity_slots: 64,
        max_bodies: 16,
        max_colliders: 16,
        max_active_pairs: 64,
        max_manifolds: 64,
        max_touching_pairs: 64,
        max_constraint_rows: 1024,
        max_impacts: 64,
        max_scratch_bytes: 1 << 20,
        max_map_row_slots: 256,
        ..Default::default()
    }
}

pub fn at(x: f32, y: f32) -> Pose {
    Pose {
        translation: Vec3::new(x, y, 0.),
        ..Pose::IDENTITY
    }
}

pub fn block(x: f32, y: f32) -> BodyShape {
    BodyShape::new(physics::Shape::Box {
        half: Vec3::new(x, y, 0.5),
    })
}

pub struct ShelfGame;

impl Game for ShelfGame {
    type Args = ();

    fn registration() -> Registration {
        physics::register(Registration::new().list(list()))
    }

    fn setup(w: &mut World, _: &()) {
        physics::initialize(w, Some(limits()));
        let floor = BodyDef::new(Motion::Static, at(0., -0.5));
        physics::spawn_body(w, floor, &[block(10., 0.5)]).unwrap();
        let paddle = BodyDef::new(Motion::Kinematic, at(-3., 0.3));
        let paddle = physics::spawn_body(w, paddle, &[block(0.3, 0.3)]).unwrap();
        let boxes = [0., 1., 2.].map(|i| {
            let def = BodyDef::new(Motion::Dynamic, at(0., 0.5 + i));
            physics::spawn_body(w, def, &[block(0.5, 0.5)]).unwrap()
        });
        let shelf = Shelf {
            paddle,
            boxes,
            paddle_x: -3.,
            touches: 0,
            seen: None,
        };
        w.insert_resource(shelf);
    }

    fn tick(w: &mut World, input: &Input, _: &()) {
        shelf_tick(w, input);
    }
}
```

1 ティックではボディを駆動し、`step` を 1 回呼び出してから、ステップが残した結果を読み取ります。キネマティックボディは `move_kinematic` の目標に追従し、ダイナミックボディを押し退けます（`step_with_pushes` は、インパクトとして公開されたかどうかにかかわらず、接触またはスイープ応答によって押し出されたボディも返します）。スイープされたキネマティック経路は、接触スロップ（contact slop）と 2 つのパートの大きい方の内接半径（チェーンまたはメッシュ面では半径ゼロ）のうち小さい方の範囲内で、固定ソリッドまたは別の規定動作ボディ（prescribed body）と接することができます。これにより、薄い表面上での静止スライドが許容され、2 枚の薄い板が互いにすり抜けるのを防ぎます。経路がソリッドをそれより深く押し込む場合、`step` は 2 つのボディキーを含む `StepError::IncompatiblePrescribedPaths(pair)` を返します。挟まれたダイナミックボディについては、`PrescribedSqueeze { contact, sources }` が接触しているルートと、それぞれを駆動している規定動作ルートを同じ順序で示します。このときワールドにはステップ前のポーズと目標がそのまま残ります。隙間を詰める側の目標を変更するか、もう一方の障害物を避けてからステップを再試行してください。ダイナミックボディは力、トルク、およびインパルスを受け取り、ゼロでない値が加わるとスリープから覚めます。静止ティック数（`PhysicsConfig`）の間スリープ速度より遅く動いていたボディは、`BodyDef` でスリープが禁止されている場合、同じアイランド（接触しているボディ群およびその連鎖）のボディがまだ起きている場合、または移動中のキネマティックボディに接触している場合を除きスリープ状態になります。その速度行には `FLAG_ASLEEP` が付き、接触・外力・編集によって起こされるまでステップはそのボディに対して処理を行いません。すべてのボディがスリープしているワールドのステップは行を書き込まずページもコピーしませんが、インデックスのコールドリビルド（`begin_cold_rebuild`）はスリープの有無にかかわらずすべてのボディに対して処理を行います。スイープステップでは、並進速度および角速度の各成分とサブステップあたりの移動量を 8,388,608 以内に保ってください。ルートおよび目標の座標は 2,097,152 まで、重心およびサポート計算に用いるコライダーの到達範囲は 134,217,728 までに制限されます。ソリッドには少なくとも 1/1,048,576 の内接半径が必要です。チェーンとメッシュ面は厚さゼロにできます。`SweepDomain { body, bound, value_bits }` は、これらの制限を超えたルートと超えた境界を特定します。

`PublishedContacts` は、そのステップで開始および終了した接触をコライダーパート単位（`c.low`、`c.high`、`c.phase`。パートのボディは `body_of(w, c.low)`）で保持します。1 ステップ内で開始して終了するスイープ反発はインパクトであり、接触にはなりません。クエリ（`ray_first`、およびレイ・スイープ・形状のオーバーラップ・点・領域・最近傍による `query`）は現在のワールド、直前ステップのインデックス、それ以降に編集された行を読み取り、何も書き込まないため、1 ティック中に何度でも問い合わせできます。各問い合わせは処理コストを伴い、開発ビルドではツールがこれをカウントします（`query_counted(&mut sim, …)`）。スイープボディ（`def.swept = true`）は各サブステップ内で最初のインパクトまで進められます。`Impacts` は衝突（`impacts.iter()`。`Impact` はキーとしてパートを持ち、`body_of(w, i.low.to_entity())` でボディを取得でき、`normal` と `impulse` を備えます）を保持します。対象となるのは、ステップの収集時に離れていてそのティックにまだ衝突しておらず `linear_sleep_speed` より速く接近しているスイープペア、または静止中あるいは既に衝突済みで `restitution_threshold` より速く接近しているペアです。床に着地するスイープボールは衝突を報告しますが、床の上で静止・転がり・滑走しているボールは報告しません。スイープなしの通常ボールがスイープなしの床に着地する場合は、インパクト 0 件で接触が開始することがあります。通常の着地を数えるには `Began` 接触を使用してください。スイープによる衝突と、それに続く持続的な接触は異なるティックに届くことがあるため、両方を必要とするキャッチ判定ルールでは保存された状態（state）に衝突を記録しておくべきです。ゲームは `mass_properties_of` でボディの質量・重心・慣性を、`is_asleep` でスリープ中かどうかを、`body_parts` でパート一覧を、`body_of` でパートのボディを読み取り、スポーン後に `set_damping` で減衰を設定します。

```rust
pub fn shelf_tick(w: &mut World, input: &Input) {
    let mut shelf = *w.resource::<Shelf>();
    let player = input.player(Player(0));
    // A kinematic body moves to the pose it is given, pushing what is in its way.
    if player.held("push") {
        shelf.paddle_x += 0.02;
        let pose = physics::KinematicMotion::Pose(at(shelf.paddle_x, 0.3));
        physics::move_kinematic(w, shelf.paddle, pose).unwrap();
    }
    // A dynamic body is moved by forces and impulses; a nonzero one wakes it.
    if player.pressed("hop") {
        physics::apply_impulse(w, shelf.boxes[2], Vec2::new(0., 4.), None).unwrap();
    }
    physics::step(w).unwrap();
    // Contacts began and ended at this step, between colliders.
    let contacts = w.resource::<physics::PublishedContacts>();
    let began = contacts.0.iter().any(|c| c.phase == physics::Phase::Began);
    shelf.touches += u32::from(began);
    // Queries read the step's result and write nothing.
    let filter = physics::QueryFilter {
        except: Some(physics::EntityKey::from_entity(shelf.paddle)),
        ..physics::QueryFilter::ALL
    };
    let origin = Vec3::new(-6., 0.2, 0.);
    let hit = physics::ray_first(w, origin, Vec3::X, 12., filter).unwrap();
    shelf.seen = hit.map(|hit| hit.body.to_entity());
    if *w.resource::<Shelf>() != shelf {
        *w.resource_mut::<Shelf>() = shelf;
    }
}

/// Whether every box sleeps: a body that has stayed under the sleep speeds for
/// the configured quiet ticks stops being stepped until something wakes it.
pub fn asleep(w: &Read) -> bool {
    let shelf = *w.resource::<Shelf>();
    shelf.boxes.iter().all(|&e| {
        let v = w.get::<physics::Velocity2D>(e).unwrap();
        v.flags & physics::FLAG_ASLEEP != 0
    })
}
```

セーブにはすべてのボディ、接触インパルス、接触ペア、そして直前ステップ以降の編集によって次のステップへ引き継がれる未処理分が含まれ、ロード後は同じハッシュへ継続します。引き継ぐ未処理分がない場合、バイト予算ゼロのフォークも許可されます。

```rust
pub fn press(sim: &mut Sim, action: &str) {
    let at = sim.tick();
    let kind = InputKind::Pressed(action.into());
    let player = Player(0);
    sim.input(InputEvent { at, player, kind }).unwrap();
}

/// The stack settles and sleeps; the paddle wakes it; a save taken while it
/// moves loads and continues to the same hash; a fork runs the same.
pub fn check_the_shelf() {
    let mut sim = Sim::new::<ShelfGame>((), 1, Identity::default()).unwrap();
    sim.step(90);
    assert!(asleep(&sim.world()), "the stack comes to rest");
    press(&mut sim, "push");
    sim.step(150);
    assert!(!asleep(&sim.world()), "the paddle wakes the stack");
    let mut loaded = Sim::load::<ShelfGame>(&sim.save()).unwrap();
    // A fork copies no physics bytes when no edit is owed.
    let budget = ForkBudget {
        ticks: 120,
        bytes: 0,
    };
    let mut fork = sim.fork(budget).unwrap();
    for other in [&mut loaded, &mut fork] {
        other.step(120);
    }
    sim.step(120);
    assert_eq!(loaded.hash(), sim.hash());
    assert_eq!(fork.hash(), sim.hash());
    let shelf = *sim.world().resource::<Shelf>();
    assert!(shelf.touches > 0 && shelf.seen.is_some(), "{shelf:?}");
}
```

決定性のために作成者に求められること：

- ワールドと `step` の戻り値だけを読み取り、ケーパビリティ（capability）は決して読み取らないでください。返されるレポートのすべてのフィールドは保存された状態（state）とティック入力の関数であり、ロード後も同じになります。作業量カウンター、インデックスの取得方法、および容量を超えたインパクトは、ロードやロールバック後に異なる場合があります。これらは `tool_report(&mut sim)` にあり、ティックはシミュレーションではなくワールドのみを保持するためこれを呼び出せません（`rebuilt_equals` と `query_counted` も同様にシミュレーションを取ります）。
- ボディの行は必ずティアの呼び出しを通じてのみ書き込んでください。そのままの値で書き戻された行は何も変更しません（binary32 での等値判定であり、正負のゼロは同じ値とみなされます）。そのため、毎ティック同じポーズ、速度、モーション種別を書き込んでも静止中の積み重なりはスリープしたままになり、ステップ前に変更して元に戻したジョイント行もウォームスタート用インパルスを保持します。一方、あるティックで変更して次のティックで元に戻した行は、その間にセーブを挟む場合と同様にボディを起こします。
- エンティティは保存された状態（state）に保持し、エンティティ順で反復処理してください。ボディの削除には `remove_body` を使い、配下のパートも一緒に削除します。
- 止まるべきものには減衰を設定してください。ボールは減衰、壁、または転がり抵抗によって止まるまで転がり続けます。`register_rolling` で登録して `set_rolling_resistance(w, root, arm)?` を呼び出すと、ルートが所有するすべてのコライダーに（階層がどれほど深くても）`RollingResistance { arm }` が付与され、接触面でのスピンに対して法線インパルスの最大 `arm` 倍の角インパルスが逆向きに働きます。ステップはコライダー上のカラムを読み取るため、`spawn_body` が作るルートのようにコライダーではないルートに直接ゼロ以外の arm を書き込むと拒否されます（"rolling resistance on a root with no collider"）。代わりにルートに対してこのセッターを呼び出してください。`register` で登録されたワールドは転がりカラムを持たず、そのコストを一切支払いません。

`game/fixtures/wharf`（平面）と `game/fixtures/cairn`（空間：スイープボール、複合ボディ、凸包、メッシュ、複数のボックスからなるレベル）は、シナリオ、ロールバック、画像、ページを備えた物理演算ベースの完全なサンプルゲームです。
