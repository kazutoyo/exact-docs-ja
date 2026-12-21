---
title: "空間物理とピクチャ"
description: "Exact ゲームで 3D の複合剛体、密閉メッシュ、キャリブレーション済みライティング、ビュー単位のカリングを構築します。"
---
## 複合ボディを構築して積荷を動かす

ボディはコライダーごとに 1 つのエンティティを所有します。デッキとレールを作るには、2 つの `BodyShape` 値を作成し、ルート座標系でレールをオフセットして、両方を 1 回の `spawn_body` に渡します。`exact_game_physics_3d` を `physics` としてインポートすると、配置は次のようになります。

```rust
use exact_game_core::{math::{Pose, Vec3}, Entity, World};
use exact_game_physics_3d::{self as physics, BodyDef, BodyShape, JointDef, Motion, Shape, StepError};

fn rig(w: &mut World, pose: Pose, weight: Entity, length: f32) -> Result<Entity, StepError> {
    let deck = BodyShape::new(Shape::Box { half: Vec3::new(0.82, 0.10, 0.65) });
    let mut rail = BodyShape::new(Shape::Box { half: Vec3::new(0.06, 0.20, 0.65) });
    rail.pose.translation = Vec3::new(0.76, 0.30, 0.);
    let ferry = physics::spawn_body(w, BodyDef::new(Motion::Kinematic, pose), &[deck, rail])?;
    let mut joint = JointDef::distance(ferry, weight, length);
    joint.anchors[0] = rail.pose.translation;
    physics::spawn_joint(w, joint)?;
    Ok(ferry)
}

fn drop_parcel(w: &mut World, pose: Pose) -> Result<Entity, StepError> {
    let mut def = BodyDef::new(Motion::Dynamic, pose);
    def.linear_velocity = -Vec3::Y * 120.;
    def.swept = true;
    physics::spawn_body(w, def, &[BodyShape::new(Shape::Sphere { radius: 0.1 })])
}
```

装飾するエンティティを見つけるには `physics::body_parts(w, ferry)` を使用します。各パートの `Transform` はルートに対するローカル座標です。コンポーネントを挿入する前に、対象のエンティティを収集しておいてください。

各ジョイントアンカーはそれぞれのルートに対するローカル座標です。2 つ目のアンカーのデフォルトは重りの原点です。初速度はワールド単位毎秒で指定します。スイープによる衝突は持続的な接触より 1 ティック先に発生することがあります。ルールで両方が必要な場合は衝突を記録しておいてください。

接触周波数は正の値であり、かつサブステップレートの 4 分の 1 以下でなければなりません。ステップが `contact_hertz` を拒否した場合、`StepError::FrequencyRange(range)` はそのワールドにおける上限（その値を含む）を Hz 単位の `range.max_hz()` として返します。サブステップ 1 回の 30 Hz では上限は約 7.5 Hz です。

## メッシュまたは凸包をシールする

上向きの三角形プレートの頂点はこの順序になります。最初のシールは個々のメッシュを検証し、2 つ目のシールはそれをワールドのインデックス付き形状テーブルに登録します。

```rust
use exact_game_core::{math::{Pose, Vec3}, Entity, World};
use exact_game_physics_3d::{self as physics, BodyDef, BodyShape, Motion, ShapeSource,
                            Shapes3D, StepError, TriMesh3D};

fn build_plate(w: &mut World) -> Result<Entity, StepError> {
    let plate = TriMesh3D::seal(vec![Vec3::ZERO, Vec3::Z, Vec3::X], vec![[0, 1, 2]])?;
    w.insert_resource(Shapes3D::seal(vec![], vec![plate])?);
    let surface = BodyShape::new(ShapeSource::terrain(0));
    physics::spawn_body(w, BodyDef::new(Motion::Static, Pose::IDENTITY), &[surface])
}
```

ソリッドの場合、`ConvexHull3D::seal(vertices, faces)?` は面ごとに外向き巻き順の頂点インデックスのベクタを 1 つずつ受け取ります。凸包は `Shapes3D::seal(hulls, meshes)?` の第 1 ベクタとして渡してください。凸包とメッシュはそれぞれインデックス 0 から始まります。1 つのボディに、プリミティブのパートと `BodyShape::new(ShapeSource::convex(0))` で作成したパートの両方を含めることができます。

## ネイティブビューをライティングする

日光が差し込む完成済みの 3D 中庭スターターを使うには `bun game/dev/game.mjs new <dir> --starter 3d` から始めるか、`Solids` と `Post` を直接組み合わせてください。`exact_game_3d::list()` と有効にする機能のオプションリスト（`effects_list()`、`lamp_list()`、`glow_list()`、`particles_list()`）、さらにポスト処理リスト（`exact_game_post::list()`、`grade_list()`、`tone_map_list()`、`ao_list()`、`contact_shadows_list()`、`bloom_list()`）を登録します。プロデューサー関数では、形状とマテリアルを登録し、シャドウとエフェクトを有効にして、ソリッドおよびライティング済みポストプロデューサーを追加し、ホストのビューに対してライティングをリクエストします。

```rust
use exact_game_3d::{Lighting, Material, ShadowQuality, Shadows, Shape, Solid, Solids};
use exact_game_core::{math::Vec3, GlobalOut, ViewId, ViewTick};
use exact_game_post::{AmbientOcclusion, Bloom, ContactShadows, LookPreset, Post};
use exact_game_render_core::Renderer;

fn light_deck(renderer: &mut Renderer) -> Solid {
    let mut solids = Solids::new();
    solids.shadows(
        Shadows::new()
            .size(1024)
            .distance(40.0)
            .quality(ShadowQuality::High),
    );
    solids.effects_without_patterns();
    solids.dither_discard(false);
    let deck = solids.shape(Shape::cuboid(Vec3::new(0.82, 0.10, 0.65)));
    let teal = solids.material(
        Material::new([0.05, 0.40, 0.36])
            .roughness(0.32)
            .clearcoat(0.35),
    );
    renderer.add(solids);
    renderer.add(
        Post::builtins()
            .effect::<AmbientOcclusion>()
            .effect::<ContactShadows>()
            .effect::<Bloom>()
            .lit(),
    );
    renderer.light(ViewId(0));
    Solid::new(deck, teal)
}

fn present_mood(out: &mut GlobalOut<'_>) {
    Lighting::golden_hour().present_with_atmosphere(out);
}

fn view_mood(view: &mut ViewTick<'_>) {
    let lighting = Lighting::golden_hour();
    let d = lighting.sun.direction;
    LookPreset::golden_hour(lighting.exposure)
        .contact_shadows(ContactShadows::sun([d.x, d.y, d.z]))
        .apply(view);
}
```

各エンティティの `Solid::new(deck, teal)` ルックで同じ ID を使用してください。固定パレットではスロットに名前を付け、プロデューサーのセットアップ時に返された ID を確認できます。

`Lighting` には物理的にキャリブレーションされた 5 つのリグ（`day()`、`golden_hour()`、`overcast()`、`twilight()`、`night()`）が用意されています。それぞれ `Sun`（シャドウはデフォルトで有効。プロデューサーにカスケードがない場合は `.shadows(false)` を呼び出してください）、反対側の空からの `Fill`、`Environment` の空とフォグ、対応する `Atmosphere`（風、地平線の夕焼け光、フレネルリム）、および推奨 `exposure` EV を組み合わせています。`solids.effects()` または `solids.effects_without_patterns()` とともに `lighting.present_with_atmosphere(out)` を使用してください。ページで表面エフェクトを使わない場合は、`lighting.present(out)` を呼び出し、`effects_list()` を省略します。

`LookPreset` はエフェクトをリニア HDR 順で適用します：`AmbientOcclusion`（露出前のシーン深度に基づくホライゾンベース GTAO） -> オプションの `ContactShadows`（サブテクセルスケールのスクリーンスペース太陽光接地影） -> `Grade`（非負の黒レベルを持つリニア EV 露出） -> `Bloom`（露出後のしきい値を超えた部分のみの選択的グロウ） -> `ToneMap::filmic()` -> `Vignette`。Web 配信から `AmbientOcclusion`、`ContactShadows`、および `Bloom` を完全に除外するには、`post!(lit; builtins)` とともに `apply_builtins(view)` を使用してください。

## ビューごとに静的シーナリーをカリングする

動くカメラや不規則な地形では、`renderer.add(solids)` の前に `Solids::cull()` を試して、ビュー外のチャンクをスキップしてみてください。変更の前後で `./game inspect --shot wide:60 --report` を実行します。1 回のドローで送信するインスタンス数が減ることがあるため、`draws` が変わらなくても `direct indices` が減少する場合があります。

固定カメラと規則的な並びに対しては、表示するインスタンスを自分で選択できます。この高架橋には 1 キロメートル以上にわたって 129 本の橋脚があります。以下の縦長ビューで必要なのは 9 本です。HUD 用の総数は `present.global` に保持し、どの橋脚を描画するかは `Game::view` で選択します。セッションは、一時停止中であってもビューがアタッチされたときやサイズが変わったときにこの関数を呼び出します。隣接する橋脚が出入りしても同一性を保てるよう、各橋脚には列内の固定位置をキーとして割り当ててください。

カメラは −Z 方向を向いており、垂直視野角は 90° です。奥行き `d` では、画面は左右それぞれに `d × width / height` メートル広がります。中心より先に角が画面に入る場合を考慮して、橋脚の奥側の面を使い、半幅を加えてください。これを間隔で割れば、列全体を走査することなく中心の橋脚の左右に表示される橋脚数を求められます。

`main` 内のネイティブテストは GPU なしでフレームを構築します。3 つすべてのサイズで橋脚が画面の各端に交差することを確認し、次に橋脚 12 に向けられた 2 台目のカメラを確認します。どちらのカメラも縦長表示では 9 本の橋脚を必要としますが、必要な橋脚の組み合わせは異なります。

```rust
use exact_game_3d::{Fill, Material, MaterialId, Shape, ShapeId, Solid, Solids, Sun};
use exact_game_core::math::{Pose, Vec3};
use exact_game_core::*;
use exact_game_native::{Session, Start};
use exact_game_post::Post;
use exact_game_render_core::Place;

const PIERS: i32 = 129;
const SPACING: f32 = 8.0;
const DEPTH: f32 = 71.5;
const HALF_WIDTH: f32 = 1.0;
const HALF_DEPTH: f32 = 0.5;

#[derive(Clone, Copy, Default, Data)]
struct Args {
    paused: bool,
}

struct Viaduct<const CENTRE: i32, const ALL: bool>;
impl<const CENTRE: i32, const ALL: bool> Game for Viaduct<CENTRE, ALL> {
    type Args = Args;
    fn registration() -> Registration {
        Registration::new()
            .pause("paused")
            .list(publish::list())
            .list(exact_game_render_core::list())
            .list(exact_game_3d::list())
    }
    fn setup(_: &mut World, _: &Args) {}
    fn tick(_: &mut World, _: &Input, _: &Args) {}

    fn present(_: &Read, present: &mut Present, _: &Settings) {
        present.global(|out| {
            out.look(Publish::new(Publication::named("piers"), &PIERS));
            out.instance("sun")
                .look(Sun::new(Vec3::new(-0.4, -1.0, -0.3), 12.0));
            out.instance("fill")
                .look(Fill::new(Vec3::new(0.6, -0.4, 0.5), 2.0));
        });
    }

    fn view(_: &Read, view: &mut ViewTick) {
        let lens = Lens::perspective(std::f32::consts::FRAC_PI_2, 0.1);
        let eye = Pose {
            translation: Vec3::X * (CENTRE as f32 * SPACING),
            ..Pose::IDENTITY
        };
        view.camera(Camera::new(eye, lens));
        let [width, height] = view.size_pixels();
        let aspect = width as f32 / height as f32;
        let span = (DEPTH + HALF_DEPTH) * aspect + HALF_WIDTH;
        let radius = (span / SPACING) as i32;
        let end = PIERS / 2;
        let piers = if ALL {
            -end..=end
        } else {
            (CENTRE - radius).max(-end)..=(CENTRE + radius).min(end)
        };
        for i in piers {
            let pose = Pose {
                translation: Vec3::new(i as f32 * SPACING, 0.0, -DEPTH),
                ..Pose::IDENTITY
            };
            view.instance(&i)
                .look(Place(pose))
                .look(Solid::new(ShapeId(0), MaterialId(0)));
        }
    }
}

fn check(session: &mut Session, id: ViewId, count: usize) {
    let report = session.report(id, 1.0).unwrap();
    assert_eq!(report.tick, Tick(0));
    assert!(report.rejected.is_empty());
    assert_eq!(report.seen.len(), count);
    assert!(report.seen.iter().all(|seen| seen.overlay));
    for edge in [0.0, report.pixels[0] as f32] {
        assert!(report.seen.iter().any(|seen| {
            let [left, _, right, _] = seen.placed.rect;
            left < edge && edge < right
        }));
    }
    session.frame(id, 1.0).unwrap();
}

fn session<const CENTRE: i32, const ALL: bool>() -> Session {
    let start = Start::<Viaduct<CENTRE, ALL>>::new(Identity::default(), Args { paused: true });
    start
        .producers(|renderer| {
            let mut solids = Solids::new();
            let pier = Shape::cuboid(Vec3::new(HALF_WIDTH, 5.0, HALF_DEPTH));
            assert_eq!(solids.shape(pier), ShapeId(0));
            let stone = Material::new([0.6, 0.4, 0.2]);
            assert_eq!(solids.material(stone), MaterialId(0));
            renderer.add(solids);
            renderer.add(Post::builtins().lit());
            renderer.light(ViewId(0));
            renderer.light(ViewId(1));
        })
        .session(None)
        .unwrap()
}

fn check_second_camera(size: [f32; 2]) {
    let id = ViewId(0);
    let mut all = session::<12, true>();
    let mut selected = session::<12, false>();
    all.attach(id, size, 1.0).unwrap();
    selected.attach(id, size, 1.0).unwrap();
    assert_eq!(all.hash().unwrap(), selected.hash().unwrap());
    let reference = all.report(id, 1.0).unwrap();
    let actual = selected.report(id, 1.0).unwrap();
    assert!(reference.rejected.is_empty() && actual.rejected.is_empty());
    assert_eq!(reference.seen.len(), PIERS as usize);
    let owners: std::collections::BTreeSet<_> = actual.seen.iter().map(|p| &p.owner).collect();
    assert_eq!(owners.len(), 9);
    let [width, height] = reference.pixels.map(|n| n as f32);
    let mut overlaps = 0;
    for pier in reference.seen {
        let [left, top, right, bottom] = pier.placed.rect;
        if right > 0.0 && left < width && bottom > 0.0 && top < height {
            overlaps += 1;
            assert!(owners.contains(&pier.owner), "missing {:?} at {:?}", pier.owner, pier.placed.rect);
        }
    }
    assert_eq!(overlaps, owners.len(), "piers in the reference picture");
}

fn main() {
    let (main, side) = (ViewId(0), ViewId(1));
    let mut session = session::<0, false>();
    assert!(session.sim().unwrap().is_paused());
    let save = session.save().unwrap();
    let hash = session.hash().unwrap();
    let desktop = [1280.0, 720.0];
    let portrait = [390.0, 900.0];
    session.attach(main, desktop, 1.0).unwrap();
    let mut hud = session.publications();
    let mut values = Vec::new();
    session
        .take_publications(&mut hud, &mut |event| {
            let total = data::decode::<i32>(event.bytes().unwrap()).unwrap();
            values.push((event.name(), total));
        })
        .unwrap();
    assert_eq!(values, [("piers", PIERS)]);

    session.attach(side, portrait, 1.0).unwrap();
    check(&mut session, main, 33);
    check(&mut session, side, 9);
    session.resize(main, portrait, 1.0).unwrap();
    check(&mut session, main, 9);
    session.resize(main, [3200.0, 720.0], 1.0).unwrap();
    check(&mut session, main, 81);
    check(&mut session, side, 9);
    session.detach(main).unwrap();
    session.attach(main, desktop, 1.0).unwrap();
    check(&mut session, main, 33);
    assert_eq!(session.save().unwrap(), save);
    assert_eq!(session.hash().unwrap(), hash);
    session
        .take_publications(&mut hud, &mut |_| panic!("HUD changed"))
        .unwrap();
    check_second_camera(portrait);
}
```

ティック 0 で両方のビューを実行するには、`cargo test --manifest-path game/Cargo.toml -p exact-game-guide --doc` を実行してください。パノラマ表示では、表示される最も左と最も右の橋脚の中心は光軸から 320 メートル離れており、その奥行きでは画面外にありますが、内側の角は依然として画面内に映ります。

ネイティブゲームを確認するには、これらの行をゲームディレクトリに `resize.script` として保存します。

```text
0 size 390x900 1
0 draw 1
0 size 3200x720 1
```

`cargo run -- --held --ticks 0 --input resize.script --screenshot resized.png` を実行します。明示的な描画によって縦長ビューがオフスクリーンにレンダリングされ、最後の描画で同じティックのパノラマがキャプチャされます。`cargo run -- --held --ticks 0 --size 3200x720 --screenshot wide.png` による新規描画と比較してください。

チャンクを自分で選択する場合は、補間中に必要なジオメトリや、オフスクリーンのシャドウキャスターおよび反射も含めてください。各ビューはこれらのレコードを別々のセットとして所有します。すべてのビューで必要な共有シーナリーは `present` に保持してください。

### 2 台目のカメラで欠落しているシーナリーを見つける

ゲームが橋脚を送信する前に除外してしまうと、レンダラーはその橋脚について何も報告できません。テストでは、同じティック、フェーズ、レンズ、およびカメラポーズで 2 つのレポートを比較します。参照用にはゲームの事前選択を無効にしておきます。投影バウンズが画面と重なる各橋脚について、その所有者が選択済みビューに現れることを確認してください。別のオブジェクトに遮蔽されていても、バウンズによって候補を特定できます。

この縦長ショットに 9 本の橋脚が重なっていることを確認します。カメラが橋を通り過ぎた方向を向いていると、所有者を 1 つも検査しないままテストが通過してしまうおそれがあります。

両方のカメラで `-radius..=radius` を選択してみてください。本数のチェックは通りますが、2 台目のカメラでは橋脚 8 から 16 が欠落します。シーナリーを選択する前に[レビューカメラ](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/fixtures/storm/README.md)を選択してください。照準の制御には引き続きゲームプレイカメラを使用できます。

## ワールドの解像度を下げて HUD をくっきり保つ

デバイスピクセル比 2 の 1280 × 720 ページでは、デフォルトのキャンバスは 2560 × 1440 ピクセルになります。
ページの `renderScale` は 1 のままにします。各辺を 80% にすると、ワールドは
2048 × 1152 ピクセルを使用しますが、HUD は引き続き 2560 × 1440 で描画されます。カメラのフレーミング、ポインターやタッチの座標、
セーフエリアの配置は通常どおりの単位に保ってください。入力座標に
シーンのパーセンテージを掛けてはいけません。

### ライティングされたワールド

エフェクトチェーンを組み込む際にパーセンテージを選択します。たとえば、Dusk の例の
ライティングチェーンでは、ブルームを維持したまま各軸 80% で描画できます。

```rust
use exact_game_post::{post, Bloom};
use exact_game_render_core::Renderer;

fn install_effects(renderer: &mut Renderer) {
    renderer.add(post!(lit; builtins, Bloom).scaled(80));
}
```

ゲーム既存のエフェクト宣言とその `Sprites::screen_hud()` プロデューサーは
そのまま維持します。シーンの深度、ライティング、ブルームは縮小されたワールドを使用します。
HUD を描画する前に、1 回のバイリニアパスで仕上がった色を拡大します。シャドウマップは
宣言されたサイズを維持します。フルサイズビルドにする場合は `.scaled(80)` を省略してください。

### カスタムカラープロデューサー

`Role::Color` に表示色を書き込むカスタムプロデューサーには `ScaledScene` を
使用します。これはライティング済みエフェクトチェーンと同じポストスロットを占有します。
`scene_scale` で各ビューのパーセンテージを選択してください。

```rust
use exact_game_2d::{HudAnchor, HudText, Sprites};
use exact_game_core::{Registration, ViewTick, math::Vec2};
use exact_game_post::{ScaledScene, scene_scale, scene_scale_list};
use exact_game_render_core::{Renderer, SampleCount};
use exact_game_web::Capabilities;

fn registration() -> Registration {
    Registration::new()
        .list(scene_scale_list())
        .list(exact_game_2d::hud_list())
}

fn renderer(capabilities: Capabilities, generation: u32, lifetime: u64) -> Renderer {
    Renderer::for_post(capabilities, generation, lifetime)
}

fn producers(renderer: &mut Renderer) {
    renderer.msaa(SampleCount::Four);
    renderer.add(ScaledScene::default());
    renderer.add(Sprites::screen_hud());
}

fn overlay(view: &mut ViewTick, percent: u8) {
    scene_scale(view, percent);
    let origin = HudAnchor::TopLeft.place(
        view.size_points(), view.safe_area(), Vec2::new(80., 20.), Vec2::splat(8.),
    );
    view.instance("score").look(HudText::new("12", origin, 16., [255; 4]));
}
```

ワールドのルックとプロデューサーをこれらの登録に追加します。カメラを選択した後、
`Game::view` から `overlay` を呼び出してください。パーセンテージは各辺に適用され、
切り捨てて少なくとも 1 ピクセルになります。3840 × 2160 のビューに対して 40 を指定すると
1536 × 864 のワールドになります。ビューに直接描画するには 100 を指定するか `scene_scale` を省略します。
カラーテクスチャとバイリニアのフルスクリーン描画が必要になるのは縮小されたワールドだけです。
4× MSAA ではフィルタリングの前にワールドがリゾルブされます。HUD には深度もリゾルブも不要です。

テクスチャメモリを節約するため、最初の描画前にパーセンテージを選択してください。
100 に切り替えるとスケーリング用ターゲットは解放されます。フルサイズ描画を行った後は、
パーセンテージを再び下げたとしても、リサイズまたはデタッチされるまでレンダラーが
再利用のためにビューのフルサイズ深度およびマルチサンプルアタッチメントを保持し続ける場合があります。

Web では、上記と同様に `WebGame::renderer` と `WebGame::producers` の両方を実装してください。
[3D スターターのページ設定](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/starter/3d/page.mjs)を参考にしてください。
2D スターターの `check.singleView` では、ここで必要なパイプラインバリアントを持たない
固定レンダラーが要求されます。サイドカーに Rust の型名を保持するため、
`r.named_look::<Layer>("landscape")` のようにカスタムルックへパブリックラベルを付けてください。

`Producer::register` でパス名を指定します。ワールドプロデューサーは `r.passes(&["color"])` を使用します。
パスリストを持たないプロデューサーは HUD パス中にも描画できます。1 つのプロデューサーが
両方を担当する場合は `r.passes(&["color", "post.hud"])` を使い、`Producer::draw` 内で
`pass.name()` によってバッチを切り替えます。深度テストを行う前景とスプライトは `"color"` に置き、
画面コントロールは `"post.hud"` で描画してください（原点は論理ポイント単位で左上です）。
`pass.view_pixels()` はどちらのパスでも表示サイズを返します。WGSL では、
`exact_globals.viewport` が現在のパスサイズを返します。

[動作するサンプル](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/post/tests/lit_scene/scaled.rs)は、ネイティブと WebGPU の両方で同じスケジュールを使って
ワールド、セーフエリアマーカー、テキストを描画します。ピクセル、リサイズ、
ターゲットのライフタイムを確認するには、
`cargo test --manifest-path game/Cargo.toml -p exact-game-post --test suite scale::` を実行してください。

## ワールド位置に波紋を描画する

このポストエフェクトは、衝突後 1 秒間にわたり可視サーフェス上を広がるリングを描画します。
透視投影レンズと併用してください。ニア距離を `depth.x` で割ると、カメラの前方軸に沿った距離が得られます。
単位レイに沿って測定するには、その軸に沿って 1 単位進むレイの長さを掛けます。
この差はビューの端に向かうほど大きくなります。

```rust
use exact_game_core::{components, Data};
use exact_game_post::{Effect, ParameterKind, Parameters, Post, SnippetField};

#[derive(Clone, Copy, Debug, PartialEq, Data)]
struct Ripple {
    seconds: f32,
    impact: [f32; 4],
}
components! { looks: [Ripple], }

impl Effect for Ripple {
    const NAME: &'static str = "ripple";
    const DEPTH: bool = true;
    const GLOBALS: bool = true;
    const FIELDS: &'static [SnippetField] = &[
        SnippetField { name: "seconds", blend: ParameterKind::Blend },
        SnippetField { name: "impact", blend: ParameterKind::Step },
    ];
    fn parameters(&self, out: &mut Parameters) {
        out.f32(self.seconds);
        out.vec4(self.impact);
    }
    const WGSL: &'static str = r#"
struct Ray { eye: vec3f, direction: vec3f, distance: f32 }

fn scene_ray(point: vec2f, depth: f32) -> Ray {
    let m = transpose(exact_globals.view_proj);
    let x = m[0].xyz;
    let y = m[1].xyz;
    let w = m[3].xyz;
    let axes = mat3x3f(cross(y, w), cross(w, x), cross(x, y));
    let basis = axes * (1.0 / dot(x, axes[0]));
    let eye = basis * -vec3f(m[0].w, m[1].w, m[3].w);
    let ndc = (point - 0.5) * vec2f(2.0, -2.0);
    let ray = basis * vec3f(ndc, 1.0);
    let scale = length(ray);
    return Ray(eye, ray / scale, scale * m[2].w / depth);
}

fn effect(colour: vec4f, depth: vec4f, size: vec2f, point: vec2f, p: array<vec4f, 8>) -> vec4f {
    let age = p[0].x - p[1].w;
    if (depth.x == 0.0 || age < 0.0 || age >= 1.0) { return colour; }
    let ray = scene_ray(point, depth.x);
    let hit = ray.eye + ray.direction * ray.distance;
    let offset = abs(distance(hit, p[1].xyz) - age * 2.0);
    let ring = 1.0 - smoothstep(0.02, 0.08, offset);
    return vec4f(colour.rgb + vec3f(ring * (1.0 - age)), colour.a);
}
"#;
}

let _ = Post::new().effect::<Ripple>();
```

モジュールの `list()` をゲームの登録に追加し、ポストプロデューサーに `.effect::<Ripple>()` を追加します。`exact_game_post::ViewPost` をインポートし、`Game::view` 内で `view.post(Ripple { seconds, impact: [x, y, z, start] })` を呼び出します。衝撃のワールド位置と、シミュレーション秒単位の開始時刻を渡してください。空きスロットには `start = -1.0` を使用します。

`scene_ray` はクリップ空間の X、Y、W 行をまとめて反転するため、`Lens::with_shift` でも機能します。深度で除算する前にスカイピクセルをスキップしてください。平行投影レンズの場合は、[aerial エフェクト](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/post/src/aerial.wgsl)に倣い、ニアプレーン上の各ピクセルからレイを開始します。

新しい衝撃が古い衝撃を置き換える際、`Step` はフェーズ 1 まで古い位置と開始時刻を一緒に保持します。そのスロットをブレンドすると、2 つのヒットの間にリングが描画されてしまいます。各リングがティック間で広がるように、クロックは `Blend` に保ってください。重なり合うリングの場合は、利用可能な 8 つのスロットのうち、クロックと並べて最大 7 つのステップフィールドを使用します。期限切れのスロットから優先して再利用してください。

## 近景と遠景で 1 つのメッシュを共有する

2 つの三角形で壁を構成します。3 つ目の三角形は、遠くからは小さすぎて見えないトリム（縁飾り）を追加します。描画順では壁の三角形の間にトリムが挟まるため、元の順序とワインディング（頂点の巻き順）のまま、2 つの壁の三角形をインデックスリストの末尾に追加します。7 つの頂点はすべて 1 つのバッファに収まります。目的の面がすでに連続している場合は、その範囲を直接使用してください。

`Producer::register` で、パックされた 7 つの位置と、同じ `Float32x3` レイアウトを持つパイプラインを `wall_batches` に渡します。両方のバッチをプロデューサーに保持してください。`Producer::draw` では、現在のビューに合わせてどちらか一方を選択します。

```rust
use exact_game_render_core::{Batch, Pass, PipelineId, Registrar, VertexFormat};

fn wall_batches(r: &mut Registrar<'_>, pipeline: PipelineId, positions: Vec<u8>) -> [Batch; 2] {
    let mut indices = vec![0, 1, 2, 4, 5, 6, 0, 2, 3];
    let split = indices.len() as u32;
    let distant = [0, 1, 2, 0, 2, 3];
    indices.extend(distant);
    let mesh = r.geometry(&[VertexFormat::Float32x3], positions, Some(indices));
    let wall = Batch::new(pipeline, mesh);
    [
        wall.clone().range(0, split),
        wall.range(split, distant.len() as u32),
    ]
}

fn draw_wall(pass: &mut Pass<'_>, [near, far]: &[Batch; 2], distant: bool) {
    let batch = if distant { far } else { near };
    pass.draw(batch.clone());
}
```

`Batch::range(first, count)` はインデックス要素の数を指定します。ここでは近景の描画に `(0, 9)` を、遠景の描画に `(9, 6)` を使用します。範囲を省略すると両方のリストが描画されます。範囲を切り替えてもアップロード済みのバッファが再利用され、法線やテクスチャ座標を含むレイアウトではすべての頂点属性が保持されます。

レンダラーは、最大のインデックスが 65,535 以下の場合、リスト全体を 16 ビットインデックスにパックします。この例では、遠景リストによって 12 バイト増加します。同じ範囲指定は 32 ビットインデックスでも機能します。

## 配信用に静的メッシュをパックする

ゲームに多数の剛体（rigid）モデルを埋め込む場合は、各ベイクを個別にパックしてみてください。Lantern Isle のクレート（木箱）には 1,008 個の頂点がありますが、各位置軸上の異なる値はそれぞれ 15 個しかありません。[実行可能なサンプル](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/asset-bake/tests/models/packing.rs)では、42,600 バイトのベイクを圧縮前で 10,132 バイトまで削減します。リポジトリルートから実行して、復元されたすべてのバイトを glTF ベイクと比較できます。

```sh
cargo test --locked --manifest-path game/Cargo.toml -p exact-game-asset-bake --test gltf packing -- --nocapture
```

1. **ゲームの `build.rs` 内で**、`gltf::bake` から得た剛体レコードを `pack` に渡します。ビルド依存関係に `exact-game-asset-bake` を含めてください。4 バイトの各頂点フィールドをリトルエンディアンワードの独立した列として読み取ります。ビット列をキーとして使うことで、`-0.0` と `0.0` が区別されます。位置を共有する頂点も、それぞれの色、法線、UV を保持します。
2. **面の順序を保持します。** 各三角形 `(a, b, c)` について、ラップアラウンド `u32` 減算を用いて `(a − previous_a, b − a, c − a)` を格納します。各モデルで `previous_a = 0` から開始します。繰り返される三角形パターンは、最初の頂点が変わっても 1 つの辞書エントリに収まります。
3. **各列を独立してパックします。** 初出順にスロットを割り当てます。スロットは 256 エントリまで 1 バイト、65,535 エントリまで 2 バイトを使用します。バイト数を削減できない場合やエントリ数が上限を超える場合は、辞書をスキップします。連続する値の間、および連続するスロットの間のラップアラウンド差分を格納します。各差分の下位バイト同士をまとめ、次にその次のバイト同士をまとめます。これにより、Brotli 向けに同じバイト値が集約されます。
4. **モデルごとにアーカイブをインデックス化します。** バイト範囲、元の長さ、パック済みかどうかを格納します。どちらの形式も同じヘッダーで始まります。物理演算のロードで描画メッシュをスキップできるよう、独立したコリジョンハルには独自の範囲を与えてください。
5. **要求された範囲のみをロードします。** パック済みデータの場合は、そのスライスと元の長さの出力先バッファを `restore` に渡します。この関数はレコードを再構築して `ModelRecord::read` を呼び出します。モデルがバッファを借用している間は出力先バッファを生存させてください。元のレコードの場合は、`ModelRecord::read` を直接呼び出します。

アセットカタログは引き続き元のレコードを指します。パッキングのコストが上回る場合は元の形式をそのまま使ってください。リーダーコードを含めた圧縮後の配信サイズ、ピークメモリ使用量、ターゲット環境での初回描画までの時間を比較します。前のモデルの借用が終了したら、出力先バッファを再利用してください。

独自の剛体 `.glb` ファイルを計測するには、ゲームと同じアセットルートを使用します。ピクチャハンドルはそのルートからの相対パスに依存します。Cargo はクレートディレクトリ内でテストを実行するため、絶対パスを指定してください。

```sh
EXACT_MODEL_CORPUS=/path/to/assets cargo test --locked --manifest-path game/Cargo.toml \
  -p exact-game-asset-bake --test gltf external_models_bake -- --ignored --exact --nocapture
```

`CORPUS_PACKING` は重複を除いた各ベイク済みモデルを 1 回ずつカウントし、圧縮前の生バイト数とパック済みバイト数を報告します。このテストではインポート時間を計測した後、復元されたすべてのレコードを元のベイクと照合します。ピクチャとアーカイブインデックスは両方の合計に含まれません。

## その場足踏みしているキャラクターを検出する

歩行キャラクターは周囲を避けるために一歩踏み出し、次のティックで元の位置に戻ることがあります。どちらの歩みも歩行サイクルを進めますが、結果としてキャラクターは元の場所から動いていません。脚が動いている間にキャラクターがルートに沿ってどれだけ進んだかをテストしてください。

ルートの直線区間で、開始位置とレーンの方向を記録します。各ティックで、衝突処理後の位置と、歩行サイクルを進めるために使った移動距離をペアにします。[走行サンプル](/exact-docs-ja/docs/learn/games-3d/#layer-a-gesture-over-a-run)では、この距離は `metres_per_tick` です。クリップの位置は 1 ストライドの終わりで折り返すため、増分を合計してください。

```rust
use exact_game_core::math::Vec3;

fn stalled(start: Vec3, lane: Vec3, steps: impl IntoIterator<Item = (Vec3, f32)>) -> bool {
    assert!(lane.length_squared() > 0.0, "choose a direction along the route");
    let mut end = start;
    let mut walked = 0.0;
    for (at, metres) in steps {
        end = at;
        walked += metres;
    }
    let progress = (end - start).dot(lane.normalize_or_zero());
    walked >= 0.5 && progress < walked * 0.25
}

let start = Vec3::ZERO;
let lane = Vec3::X * 5.0;
let blocked = (1..=60).map(|i| (Vec3::Z * ((i % 2) as f32 * 0.02), 0.02));
assert!(stalled(start, lane, blocked));
assert!(stalled(start, lane, [(Vec3::Z, 1.0)]));
assert!(stalled(start, lane, [(-Vec3::X, 1.0)]));
assert!(!stalled(start, lane, [(Vec3::Z * 0.1, 0.1)]));
let clear = (1..=60).map(|i| (Vec3::X * (i as f32 * 0.02), 0.02));
assert!(!stalled(start, lane, clear));
assert!(!stalled(start, lane, [(start, 0.0); 60]));

let turn = start + lane;
let detour = |forward: f32| {
    let side = 0.5 - forward;
    let at = turn + Vec3::Z * side;
    [(at, side), (at - Vec3::X * forward, forward)]
};
assert!(stalled(turn, -lane, detour(0.1)));
assert!(!stalled(turn, -lane, detour(0.125)));
```

1 秒単位（ここでは 60 ティック）で確認します。この例では、歩行キャラクターが合計 0.5 メートル以上歩いたにもかかわらず、レーンに沿った前進距離がその 4 分の 1 未満の場合に停滞（stall）としてフラグを立てます。ルートに合わせてしきい値を選択してください。失敗時には、キャラクター、ティック、および両方の距離をログに出力します。

計画された各折り返し地点でチェックをリセットし、復路が往路の歩行距離を相殺しないようにします。復路の 2 つの迂回はいずれも合計 0.5 メートル歩きます。最初の迂回はレーンに沿って 10 cm しか前進しません。2 つ目の迂回は 12.5 cm 前進するため、チェックに合格します。

## 走行アニメーションにジェスチャーを重ねる

歩幅を乱さずに片方の肩越しに手を伸ばすには、`run` ではルートと脚のカーブのみを、`reach` では上半身のカーブのみをエクスポートします。現在のストライド内の進行距離と、手を伸ばし始めてからのティック数は、ゲーム独自の状態（state）に保持してください。この例では 1 ストライドが 2 メートルなので、距離は 2 で折り返します。`present` では、返された `Animate` を `ModelLook` と並べて出力します。

`seek` はクリップの 1 ティックあたり `ONE` を単位として位置を設定します。`set_rate` は、ゲームティック間に走行アニメーションをどれだけ進めるかをレンダラーに指示します。手を伸ばす動作では、ゲームティックあたり 1 クリップティックというデフォルトのレートを維持します。

```rust
use exact_game_3d::Animate;
use exact_game_clips::{Clip, Fading, FrameClips, Library, Mode, Playback, Playing, ONE};
use exact_game_core::Curve;

fn gesture(lib: &Library, metres: f32, metres_per_tick: f32, age: u32) -> Animate {
    let mut run = Playing::new(lib.id("run").unwrap(), Mode::Loop);
    let units_per_metre = lib.clip(run.clip()).length() as f32 * ONE as f32 / 2.0;
    run.seek((metres * units_per_metre) as u32);
    run.set_rate((metres_per_tick * units_per_metre) as i32);

    let mut reach = Playing::new(lib.id("reach").unwrap(), Mode::Once);
    reach.seek(age.min(lib.clip(reach.clip()).length()) * ONE as u32);
    let mix = Fading { from: run, elapsed: 32_768, ticks: 65_536, ease: Curve::Linear };
    Animate(FrameClips::read(lib, Playback::Fading(&reach, &mix)))
}

let run = Clip::build("run", 32).finish().unwrap();
let reach = Clip::build("reach", 12).finish().unwrap();
let lib = Library::new(vec![run, reach], vec![]).unwrap();
let Animate(clips) = gesture(&lib, 0.5, 0.125, 3);
let tick = ONE as u64;
for part in [0, tick - 1] {
    let mut pair = clips.at(part as f32 / tick as f32);
    let legs = pair.next().unwrap();
    let arms = pair.next().unwrap();
    assert_eq!(legs.position, 8 * tick + 2 * part);
    assert_eq!(arms.position, 3 * tick + part);
    for weight in [legs.weight, arms.weight] {
        assert!((weight - 0.5).abs() <= 1.0 / 65_536.0);
    }
}
```

この例では、クリップが異なる速度で再生できるようフェードを使用しています。各ティックは長いフェードの中間地点から開始されます。ウェイトはティック間で最大 1/65,536 しか変化せず、次のティックで 0.5 にリセットされます。このわずかな変化で関節が動かないよう、カーブは分離しておいてください。

`Animate` は各ノードの平行移動、回転、スケールを個別にサンプリングします。正のウェイトを持つクリップのうち 1 つだけがカーブを提供している場合、そのクリップが 100% の影響を持ちます。どのクリップも提供していない場合、そのチャンネルはレスト（初期）値を保持します。両方のクリップが同じ関節に影響を与えるべきトランジションでは、通常どおりフェードを進行させます。たとえば、走行から停止へフェードするには、`idle` で脚をレスト位置にキー打ちします。これらのカーブを省略すると、走行のウェイトがゼロになるまで脚が走り続けてしまいます。

### 関節とその親ノード上のクリップをトレースする

手を伸ばしている間も手首が振り続けられる場合、走行アニメーションがまだ手首またはその親ノードのいずれかにキーを打っている可能性があります。テストでは、[モデルとベイク済みノードを検索し](/exact-docs-ja/docs/learn/games-3d/#check-a-boot-between-ticks)、`renderer.advance` の後に `trace_clips(sim.looks(), owner, rig, node)` を呼び出してください。

キー付きのインスタンスの場合は、`looks.instances::<ModelLook>()` から取得した所有者（owner）を使用します。`out.look` を使ってエンティティに直接ルックを設定している場合は、第 2 引数として `&Owner::Entity(entity)` を渡します。テストが成功した際にもトレースを表示するには、`cargo test` コマンドに `-- --show-output` を追加してください。

```rust
use exact_game_3d::Animate;
use exact_game_asset::{animation::AnimatedModel, model::NONE};
use exact_game_clips::ONE;
use exact_game_core::{Looks, Owner};

fn trace_clips(looks: &Looks, owner: &Owner, rig: AnimatedModel<'_>, mut node: u32) {
    let (Animate(clips), _) = looks.row::<Animate>(owner).expect("owner needs Animate");
    let mut active = Vec::new();
    for frame in clips.at(0.0_f32) {
        let clip = (0..rig.clip_count())
            .map(|i| rig.clip(i).unwrap())
            .find(|c| c.id == frame.id)
            .expect("clip missing from this model");
        assert_eq!(clip.length, frame.length, "clip length changed");
        if frame.weight > 0.0 {
            active.push((clip, frame.position as f64 / f64::from(ONE)));
        }
    }

    while node != NONE {
        let part = rig.node(node).unwrap();
        eprintln!("{node} {}", part.name);
        for (clip, tick) in &active {
            for (i, channel) in ["translation", "rotation", "scale"].into_iter().enumerate() {
                if !clip.curve(node, i as u32).unwrap().is_empty() {
                    eprintln!("  {channel} {} at tick {tick}", clip.name);
                }
            }
        }
        node = part.parent;
    }
}
```

フレームフェーズ 1 で、レンダラーはオフセット 0 の現在の `Animate` を読み取ります。トレースには、正のウェイトを持つクリップによってキー打ちされた各ローカルチャンネルが一覧表示されます。レスト位置のキーもカウントされます。エントリがないチャンネルはレスト値を保持します。

たとえば、手首に `rotation run at tick 8.25` が、肩に `rotation reach at tick 3` がリストされている場合は、走行アニメーションでまだ手首を回転させるべきかどうかを確認してください。手首が肩の動きだけに追従すべきなら、走行アニメーションから手首の回転キーを削除します。

## 3D シーンの見栄えを向上させる

ライティング付き 3D の各機能はオプトイン方式であるため、ゲームは有効にした機能の分だけコストを支払います。

- **ソフトな平行光源シャドウとスクリーンスペース接地感:** `Shadows::new().quality(ShadowQuality::High)` は、太陽光のカスケードを 4 タップ PCF から、UV 空間のレシーバー平面深度バイアス（シャドウアクネのない斜面）および 10% カスケードクロスフェードと外側フェードアウトを備えた 12 タップ IGN 回転 Vogel-disk PCF にアップグレードします。オプトインの `ContactShadows::sun(dir)`（`contact_shadows_list()`）やホライゾンベースの GTAO `AmbientOcclusion`（`ao_list()`）と組み合わせることで、縁石、草木、建物の角に自然な接地感を与えられます。

- **プロシージャル PBR サーフェスパターンとアニメーション水面（`solids.effects()`, `effects_list()`）:** `Material::pattern(SurfacePattern::{Stone, Brick, Planks, Shingles, Stucco, Cobble, Grass, Water}, scale_m, strength)` は、外部テクスチャファイルを一切使わずに、ワールド空間のトライプラナーアルベド、ラフネス変化、解析的バンプ法線（`Water` の場合はアニメーションするデュアルスクロールさざ波法線とコースティクス）を適用します。
- **パターンなしのサーフェスエフェクト:** `light_deck` サンプルでは、クリアコートのために `solids.effects_without_patterns()` を使用しています。この呼び出しは、パターン付きマテリアルを持たない場合の `solids.effects()` と同じシェーダーおよびベイクキーを選択します。そのプロデューサーのいずれかのマテリアルに `SurfacePattern::None` 以外のパターンが含まれている場合、登録時にパニックが発生します。

リンカーがパターンライブラリを除外できるようにするには、サーフェスエフェクトを必要とするすべての `Solids` プロデューサーで `effects()` の代わりに `effects_without_patterns()` を使用してください。これは `solids.translucency()` や `solids.dither_discard(...)` より前に呼び出す必要があります。どちらかを先に呼び出すとパターンサポートが有効になります。
- **面取り、建築、有機的形状の `Shape` ビルダー:** `Shape::beveled_cuboid`（エッジが太陽光のスペキュラーハイライトを捉えます）、`Shape::arch`、`Shape::gable_roof`、`Shape::wedge`、`Shape::extrude_polygon`、`Shape::lathe`、`Shape::heightfield`、`Shape::grass_tuft`（`.sway(...)` と `.translucency(...)` にすぐ使える根元から先端へのベイク済み AO 付き）、`Shape::boulder`（決定論的な変位正二十面体球の岩）、`Shape::canopy`（上向きバイアス法線と内部から樹冠への AO を備えた多葉の有機的な樹冠）、および `Shape::ribbon`（小川、道路、バナー向けのマイターベベルキャップ付きスイープパスリボン）。
- **空の雲、大気、草木の透過光:** `Atmosphere::clouds = [coverage, softness, drift_speed, scale]` はスカイドームに太陽光を受けて流れる雲を描画し、水面や光沢面に反射させます（`Lighting` プリセットでは自動的に有効になります）。`Material::grid`、`Material::clearcoat`、`Material::sway`、`Material::rim`、`Material::surface_fx(SurfaceEffect::{Gold, Rainbow, Shocked})`、逆光を受ける草木用の `solids.translucency()` + `Material::translucency(0.0..=1.0)`、および不透明サーフェスでハードウェアのアーリー Z / HSR を維持する `solids.dither_discard(false)` と組み合わせられます。
- **イメージベースドライティング（`solids.ibl(map)`）:** `EnvironmentMap::from_bytes(bytes)?` を使って HDRI スカイと GGX スペキュラー反射マップをロードします。
- **ローカルライト、エミッシブトラック、3D パーティクル:** クラスター化された `Lamp` および `Spot` ライト用に `solids.lamps()`（`lamp_list()`）を、GPU 評価のエミッシブ `Glow` トラック用に `solids.glows()`（`glow_list()`）を有効にし、決定論的な GPU `Emitter3D` バーストおよびストリーム用に `Particles3D` プロデューサー（`particles_list()`）を追加します。

```rust
use exact_game_3d::{
    Emitter3D, Glow, Lamp, Lighting, Material, ParticleBlend, ParticleShape, Particles3D, Shape,
    Solid, Solids, SpawnShape, Spot, SurfaceEffect, SurfacePattern,
};
use exact_game_core::math::{Pose, Vec3};
use exact_game_core::{Curve, GlobalOut, Phase, Tick, Track};
use exact_game_render_core::{Place, Renderer};

fn ground(x: f32, z: f32) -> f32 {
    0.02 * (x * x + z * z).min(40.0)
}

fn register_rich_scene(renderer: &mut Renderer) -> (Solid, Solid) {
    let mut solids = Solids::new();
    solids.effects();
    solids.translucency();
    solids.dither_discard(false);
    solids.lamps();
    solids.glows();
    let terrain = solids.shape(Shape::heightfield(16, 16, 40.0, 40.0, ground));
    let _wall = solids.shape(Shape::beveled_cuboid(Vec3::new(2.0, 1.0, 0.3), 0.06));
    let _arch = solids.shape(Shape::arch(2.0, 2.8, 0.35, 0.5, 16));
    let _roof = solids.shape(Shape::gable_roof(1.2, 1.1, 1.4, 0.2));
    let _pedestal = solids.shape(Shape::lathe(&[[0.4, 0.0], [0.25, 0.6], [0.38, 0.85]], 16));
    let grass = Shape::grass_tuft(8, 0.32, 0.48);
    let root = grass.vertices.iter().map(|v| v.position.y).reduce(f32::min);
    assert_eq!(root, Some(0.0));
    let tuft = solids.shape(grass);
    let _boulder = solids.shape(Shape::boulder(1.15, 2, 17));
    let _canopy = solids.shape(Shape::canopy(1.8, 2.2, 5, 42));
    let _stream = solids.shape(Shape::ribbon(
        &[
            Vec3::new(-6.0, 0.05, -2.0),
            Vec3::new(-1.0, 0.05, 0.5),
            Vec3::new(4.5, 0.05, -1.2),
        ],
        0.55,
        0.08,
    ));
    let stone = solids.material(
        Material::new([0.66, 0.60, 0.51])
            .roughness(0.84)
            .pattern(SurfacePattern::Stone, 1.25, 0.75),
    );
    let _water = solids.material(
        Material::new([0.07, 0.32, 0.42])
            .roughness(0.08)
            .clearcoat(0.92)
            .pattern(SurfacePattern::Water, 1.0, 0.90),
    );
    let foliage = solids.material(
        Material::new([0.22, 0.44, 0.14])
            .roughness(0.74)
            .sway(0.10)
            .translucency(0.65),
    );
    let _gilded = solids.material(
        Material::new([0.90, 0.72, 0.28])
            .metallic(0.85)
            .roughness(0.25)
            .surface_fx(SurfaceEffect::Gold),
    );
    renderer.add(solids);
    renderer.add(Particles3D::new());

    let _lamp = Lamp::new([1.0, 0.68, 0.30], 24_000.0, 10.0);
    let _spot = Spot::new([1.0, 0.92, 0.78], 40_000.0, 14.0, 0.25, 0.45);
    let _glow = Glow::new(Track {
        value: [0.0; 3],
        target: [60_000.0, 32_000.0, 10_000.0],
        start: Tick(0),
        phase: Phase::ZERO,
        ticks: 30,
        curve: Curve::EaseOut,
    });
    let _embers = Emitter3D::stream(32, 7)
        .life(0.8, 1.8)
        .spawn(SpawnShape::Sphere(0.35))
        .velocity(Vec3::new(0.0, 1.4, 0.0), 0.35)
        .colour([1.0, 0.75, 0.25, 0.9], [1.0, 0.25, 0.05, 0.0])
        .size(0.10, 0.02)
        .shape(ParticleShape::Sparkle)
        .blend(ParticleBlend::Additive);
    (Solid::new(terrain, stone), Solid::new(tuft, foliage))
}

fn clumps() -> [(&'static str, Place); 2] {
    [("low", 0.0), ("high", 5.0)].map(|(key, x)| {
        let translation = Vec3::new(x, ground(x, 0.0), 0.0);
        (key, Place(Pose { translation, ..Pose::IDENTITY }))
    })
}

fn present_grass(out: &mut GlobalOut<'_>, terrain: &Solid, tuft: &Solid) {
    Lighting::day().shadows(false).present_with_atmosphere(out);
    out.instance("slope").look(terrain.clone());
    for (key, place) in clumps() {
        out.instance(key).look(place).look(tuft.clone());
    }
}

let mut renderer = Renderer::for_post(Default::default(), 1, 1);
let (terrain, tuft) = register_rich_scene(&mut renderer);
assert_eq!(clumps().map(|(_, place)| place.0.translation.y), [0.0, 0.5]);
```

斜面でも草が地面に根付いた状態を保つには、各草の株を地面の高さに配置します。上記の 2 つの株は、高さ 0 m と 0.5 m のグリッド頂点上に配置されています。メッシュは `ground` が返す曲線より上または下に位置することがあるため、頂点間では地形三角形の高さを使用してください。どちらも根元がローカル Y = 0 にあり、そこでは風の影響を受けません。各株の底面は平坦なため、急斜面では株を小さく保つようにしてください。

ソリッドとライティング、大気、配置のために `exact_game_3d::list()`、`exact_game_3d::effects_list()`、`exact_game_render_core::list()` を登録します。グローバルプレゼンテーションスコープで `present_grass(out, &terrain, &tuft)` を呼び出してください。

風は位相の計算にインスタンス原点の X と Z を使用します。しなりは正のローカル高さに応じて `y * sqrt(y)` で増加します。斜面全体を 1 つのメッシュにベイクすると、すべての草の葉が同じ位相になり、高い位置にある根元が曲がってしまいます。背の低い `Shape::grass_tuft` ほどしなりは小さくなります。`Place` で株を縮小しても風のオフセット量は変わらないため、必要に応じて `Material::sway` を小さくしてください。

ウィンドウを開かずに視覚的な調整を繰り返すには、`cargo run -- --held --ticks 60 --screenshot frame.png` を実行し、レンダリングされた PNG を直接確認してください。

## ポストエフェクトがどのサーフェスに適用されているか確認する

濡れた舗装のエフェクトが、地面と同じ高さを通る壁を横切って明るい帯を描いてしまうことがあります。エフェクトがどのピクセルを選択しているかを確認するには、一時的にそのブレンドウェイトを使ってシーンをマゼンタ色に着色します。各マスクについて同じティックとカメラアングルでキャプチャしてください。

たとえば、[aerial エフェクト](https://github.com/expo/exact/blob/f8fea98e8ca0c3bb0d5f0cba225616d537e5cadc/game/post/src/aerial.wgsl)のように深度を読み取って各ピクセルのワールド位置を計算するカスタム `Effect` を考えてみましょう。この例では Y 軸が上向きで、舗装は 0 から 5 cm 以内にあるものとします。隣接するピクセル間の位置の変化の外積から、サーフェス法線を推定します。すべての隣接ピクセルが計算に参加できるよう、深度で分岐する前に外積を計算してください。スカイピクセルであっても `world` は有限値に保ち、その後マスクから除外します。

```wgsl
let face = cross(dpdx(world), dpdy(world));
let flatness = abs(face.y) / max(length(face), 1e-8);
let band = select(0.0, 1.0, depth.x > 0.0 && abs(world.y) < 0.05);
let wet = band * smoothstep(0.6, 0.9, flatness);
let tint = vec3f(colour.a, 0.0, colour.a);
return vec4f(mix(colour.rgb * 0.25, tint, wet), colour.a);
```

最後の行の `wet` の代わりに `band` を試してみてください。舗装と一緒に壁も明るく光ります。`wet` に戻すと、その帯は消えます。反射を元に戻すときもその同じウェイトを使用してください。この推定はシルエット部分では不安定になることがあり、同じように平坦なサーフェス上のマテリアルを区別することはできません。

## 1 回のリプレイから複数のショットを比較する

`--grouped` を指定すると、インスペクターは 1 つのシミュレーションを進めながら GPU リソースを再利用します。この例ではティック 30 と 90 をそれぞれ 1 回ずつ描画します。レポートでは `early` と `late` を比較し、次に `again` と `early` を比較します。ティック 90 の両方の名前に対して個別のファイルが生成されます。

```sh
./game inspect --grouped --report --size 1280x720 \
  --shot late:90 --shot early:30 --shot again:90
```

すべてのショットで同じ入力をリプレイするには、`--shot late:90:turn.script --shot early:30:turn.script` のように、各名前とティックの後にスクリプトパスを付けます。最後のイベントは最も早いショットのティック以前になければなりません。そのティックのイベントはキャプチャ前に実行されます。`--ticks 10,20,30 --input turn.script` の場合でも、最初のショットは入力なしで実行されます。

各スクリプトパスには独自のホストが割り当てられます。スクリプトのないショットは別のホストを共有します。各 `--playtest` セーブは常に別々に開かれます。ホストが永続的なセーブデータを保持する場合は、`--grouped` を省略してください。

ピクセル単位で比較する場合は、両方の実行で同じキャプチャティックのセットを使用してください。ワールドのハッシュ値が一致していても、以前の描画が後のピクセルに影響を与えることがあります。また、GPU リソースを再利用するとコマンドダイジェストが変わることもあります。以前の描画から各ショットを分離するには、`--grouped` を省略してください。

## アニメーション内の最接近点を見つける

ブーツが動くレールの両端をクリアしていても、途中でつま先が引っかかることがあります。リプレイテストでは、レンダラーを 1 ティックずつ進めます。つま先に対して 1 回、レールの両端それぞれに対して 1 回ずつ [`sample_boot`](/exact-docs-ja/docs/learn/games-3d/#check-a-boot-between-ticks) を呼び出してください。別のキャラクターがレールを運んでいる場合は、そのキャラクター上で両端をサンプリングします。同じティックおよびフェーズでこれら 3 つのワールド位置を比較してください。

つま先をレールの中心線に射影します。つま先がどちらかの端を越えている場合はその端までの距離が測られるように、割合をクランプしてください。最小の隙間とそれが発生した箇所を記録しておけば、そのポーズをリプレイできます。ここではつま先が下がるにつれてレールが上昇し、ティック 7 の中間で最も接近します。

```rust
use exact_game_core::{math::Vec3, Tick};
fn rail_gap(toe: Vec3, a: Vec3, b: Vec3) -> f32 {
    let edge = b - a;
    let offset = toe - a;
    let length2 = edge.length_squared();
    assert!(length2 > 0.0, "the rail needs two distinct ends");
    let along = (offset.dot(edge) / length2).clamp(0.0, 1.0);
    (offset - edge * along).length()
}
for x in [-2.0, 2.0] {
    assert_eq!(rail_gap(Vec3::X * x, -Vec3::X, Vec3::X), 1.0);
}
// sample_boot returns each point’s positions at phases 0, 0.5 and 1.
let toe = [Vec3::Y, Vec3::new(0.5, 0.625, 0.0), Vec3::Y];
let centre = [Vec3::ZERO, Vec3::Y * 0.5, Vec3::ZERO];
let a = centre.map(|v| v - Vec3::X);
let b = centre.map(|v| v + Vec3::X);
let motion = [
    (Tick(6), [Vec3::Y; 3], [-Vec3::X; 3], [Vec3::X; 3]),
    (Tick(7), toe, a, b),
];
let mut closest = (f32::INFINITY, Tick(0), 0.0);
for (tick, toe, a, b) in motion {
    for (i, phase) in [0.0_f32, 0.5, 1.0].into_iter().enumerate() {
        let gap = rail_gap(toe[i], a[i], b[i]);
        if gap < closest.0 {
            closest = (gap, tick, phase);
        }
    }
}
let (gap, tick, phase) = closest;
assert!(gap > 0.1, "toe to rail {gap} m at {tick:?}, phase {phase}");
assert_eq!(closest, (0.125, Tick(7), 0.5));
```

レールの半径とつま先に必要なクリアランスをカバーするように、ワールド単位でしきい値を選択します。かかとと靴底についても同様に繰り返してください。サンプル間でもっと接近する瞬間が発生する可能性があります。素早いスイングの場合は、2 つのティック位置を直線で結ぶと円弧を見逃すおそれがあるため、`AnimationState::node` を使ってより多くのフェーズでサンプリングしてください。

## ティック間のブーツの位置を確認する

`renderer.advance` の後、ティックの開始、中間、終了時点で靴底上の 1 点をサンプリングします。このテストでは、連続的に移動し正のスケールを保つ `Place` を持つ 1 つのワールドインスタンスを追跡します。ロード済みのカタログとレコード、キャラクターの `Model`、`"Boot.R"` のようなノード名、およびそのノードのローカル座標における靴底のオフセットを渡してください。

```rust
use exact_game_3d::{AnimationState, ModelLook};
use exact_game_asset::{animation::AnimatedModel, Catalogue, Model};
use exact_game_core::{math::{Lerp, Vec3}, Sim};
use exact_game_render_core::Place;

fn unique<T>(mut matches: impl Iterator<Item = T>) -> Option<T> {
    let first = matches.next()?;
    matches.next().is_none().then_some(first)
}

fn sample_boot(
    sim: &Sim, animation: &AnimationState, catalogue: &Catalogue<'_>,
    records: &[(u64, &[u8])], model: Model, name: &str, offset: Vec3,
) -> [Vec3; 3] {
    let looks = sim.looks();
    let (owner, _) = unique(looks.instances::<ModelLook>().filter(|(_, l)| l.model == model))
        .expect("expected one instance of the character model");
    let digest = catalogue.find(model.0).unwrap().digest;
    let (_, bytes) = records.iter().find(|(d, _)| *d == digest).unwrap();
    let rig = AnimatedModel::read(bytes).unwrap();
    let node = unique((0..rig.node_count()).filter(|&i| rig.node(i).unwrap().name == name))
        .expect("expected one node with that name on the character");

    let (now, before) = looks.row::<Place>(owner).unwrap();
    let start = before.unwrap_or(now).0.admitted();
    [0.0, 0.5, 1.0].map(|phase| {
        let boot = animation.node(None, owner, (sim.tick(), phase), node).unwrap();
        start.lerp(now.0.admitted(), phase).transform(boot.point(offset))
    })
}

assert_eq!(unique([3].into_iter()), Some(3));
assert_eq!(unique([3, 5].into_iter()), None);
```

`AnimationState::node` はベイク済みノードインデックスを受け取ります。スキンのジョイントインデックス、元の glTF インデックス、あるいは別モデルの同名ノードはすべて異なる場所を指している可能性があります。複数のキャラクターが 1 つのモデルを共有している場合は、`unique` を呼び出す前にゲーム固有のルックを使ってキャラクターを選択してください。ビューインスタンスの場合は、`view.looks()` と `Some(view.id())` をペアにします。

スイングの中間で靴底の地面からの高さを確認します。`Playing::set_rate(0)` を使って各ティックをシークすると、所有者が移動してもフェーズ 1 まで直前のアニメーションポーズが保持されます。ゲームプレイ上の接地判定はシミュレーション側で行ってください。

## 2 人のアニメーションするキャラクター間にケーブルを描画する

`AtJoint` は 1 つのホストに追従します。2 人のキャラクターが持つケーブルの場合は、`Producer::frame` 内で両方のグリップ位置をサンプリングしてください。手はティック間で円弧を描いて振られることがあります。ティック位置間を直線で結んでケーブルの端を動かすと、その円弧から外れてしまいます。

各キャラクターのワールドインスタンスに、端の番号（0 または 1）、モデル、および手ノードのローカル座標でのグリップオフセットを持つ `CableEnd` ルックを設定します。`Solids::animated_models` から取得した `AnimationState` をケーブルプロデューサーに渡します。`Producer::register` で `r.look::<CableEnd>()` を呼び出し、`r.frame_buffer(5, 32, exact_gpu_device::Stages::Vertex)` を使って 2 つの `vec4f` 値を予約してください。

`Producer::sync` では、ワールド用の `changes.of::<CableEnd>()`（`out.view().is_none()`）を処理します。キャラクターのモデルが初めて現れたとき、または変更されたときに、[ノードを検索](/exact-docs-ja/docs/learn/games-3d/#check-a-boot-between-ticks)します。各端の `Grip` を保存し、`out.set(owner, 0, Draw::new(end).told_pose())` でそのポーズを購読してください。ルックが消えた場合は、その所有者のグリップをクリアし、`out.remove(owner, 0)` を呼び出します。

スケールの変更によってキャラクターが反転すると、`Solids` はそのティック全体で新しいスケールを使用します。キャラクターが元の向きに戻る際も同様です。ケーブルが手の中に留まるよう、位置と回転の補間は続けてください。

```rust
use exact_game_3d::AnimationState;
use exact_game_core::{math::{Lerp, Pose, Vec3}, Owner};
use exact_game_render_core::{FrameAt, FrameData};

struct Grip {
    owner: Owner,
    node: u32,
    offset: Vec3,
}

fn character_pose(before: Pose, now: Pose, phase: f32) -> Pose {
    let mirrored = |s: Vec3| (s.x < 0.) ^ (s.y < 0.) ^ (s.z < 0.);
    let mut pose = before.lerp(now, phase);
    if mirrored(before.scale) != mirrored(now.scale) {
        pose.scale = now.scale;
    }
    pose
}

fn cable_ends(points: [Option<Vec3>; 2]) -> [f32; 8] {
    match points {
        [Some(a), Some(b)] => [a.x, a.y, a.z, 1., b.x, b.y, b.z, 1.],
        _ => [0.; 8],
    }
}

fn write_cable(
    animation: &AnimationState, at: &FrameAt, data: &mut FrameData<'_>,
    grips: &[Option<Grip>; 2],
) {
    let point = |grip: &Option<Grip>| {
        let grip = grip.as_ref()?;
        let (before, now) = data.pair(None, &grip.owner, 0)?;
        let joint = animation.node(None, &grip.owner, (at.tick, at.phase), grip.node)?;
        Some(character_pose(before, now, at.phase).transform(joint.point(grip.offset)))
    };
    let ends = cable_ends(grips.each_ref().map(point));
    data.write(5, 0, ends.map(f32::to_le_bytes).as_flattened());
}

let mut now = Pose::IDENTITY;
now.translation = Vec3::X * 6.;
now.scale.x = -1.;
let grip = character_pose(Pose::IDENTITY, now, 0.5).transform(Vec3::X);
assert_eq!(grip, Vec3::X * 2.);
now.scale.x = 3.;
assert_eq!(character_pose(Pose::IDENTITY, now, 0.5).scale.x, 2.);

assert_eq!(cable_ends([Some(grip), Some(Vec3::Y)]), [2., 0., 0., 1., 0., 1., 0., 1.]);
assert_eq!(cable_ends([Some(grip), None]), [0.; 8]);
assert_eq!(cable_ends([None, Some(grip)]), [0.; 8]);
```

ライティング付きシーン用のリニアカラーパイプラインで三角形ストリップを登録します。`Producer::draw` では `pass.draw(batch.clone().keys(0..1))` を使用し、端 0 だけがストリップを描画するようにします。レンダラーは `frame` を呼び出す前に描画を計画するため、片方のグリップが欠けている場合でも `write_cable` を呼び出してください。頂点シェーダーではグループ 1、バインディング 5 を読み取ります。最初の値の `w` がゼロの場合はストリップを 1 点に縮退させます。それ以外の場合は、ストリップに沿って 2 つのワールド位置の間を補間します。中央で `s` メートルのたるみを持たせるには、`t` が 0 から 1 に変化するにつれてワールド Y から `4 * s * t * (1 - t)` を減算してください。両端はグリップ位置に固定されます。

## 出力されたピクセルを確認する

シナリオでは、`Look::entity(entity, 0).inside_view().at_least(width, height)` を使ってエンティティの投影サイズを確認できます。[「ゲームを書く」の第 13 章](/exact-docs-ja/docs/learn/games/#13-testing-a-game)と同様に、ゲームのプロデューサーをレンダラーにアタッチしてください。実際のピクセルも確認するには、通常の held コマンドをネイティブランナーに渡します。

```rust
use exact_game_core::Game;
use exact_game_native::{held, Command, Options};

fn check_parcel<G: Game>(options: &Options<G>, input: &str, parcel: [u32; 2]) -> Result<(), String> {
    let flags = ["--held", "--ticks", "231", "--input", input, "--screenshot", "delivery.png"];
    let command = Command::parse(flags.map(String::from))?;
    let (_world, drawn) = held::run(options, &command)?;
    let [width, height] = drawn.report.pixels;
    let rgba = drawn.picture.expect("screenshot requested");
    assert_eq!(rgba.len(), (width * height * 4) as usize);
    let [x, y] = parcel;
    assert!(x < width && y < height);
    let i = (4 * (y * width + x)) as usize;
    let [r, g, b] = [rgba[i], rgba[i + 1], rgba[i + 2]];
    assert!(r > 170 && r > g.saturating_add(30) && g > b.saturating_add(25), "gold parcel");
    Ok(())
}
```

held ビューポートサイズにおいて、小包が描画されると期待される領域内のピクセルを選びます。最初の戻り値からは `sim()` を通じて同じシミュレーションにアクセスできます。目的地周辺の小包と運び手の色、および開始位置に運び手がいないことを確認してください。ランナーはリードバック結果をメモリ上で返します。PNG の書き出しは CLI の別ステップで行われます。

Linux で「no adapter」と表示される場合、プロセスの検索パスに Vulkan ローダーまたはドライバーが見つからないことが原因の可能性があります。既存のソフトウェア Vulkan インストールもヘッドレス環境で動作します。実行時に、そのローダーディレクトリを `LD_LIBRARY_PATH` に追加し、`VK_ICD_FILENAMES` がその ICD JSON を指すように設定してください。
