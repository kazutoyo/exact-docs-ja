---
title: "開発とデリバリー"
description: "dev・build・push による拒否（配信対象のアプリ不在、ビルド前提条件・署名・プロデューサーの欠如、iOS スタンピング、公開できない OTA 更新）を解説します。"
---
## `dev.no-app`

現在のディレクトリに app.contract がありません。種別は usage、レベルは error、出力元は cli です。

```text
`exact dev` serves the app in the current directory, which must hold
`app.contract`. Change to an app directory before starting it (LLP 1199 D1).

Failing input:
  $ exact dev --once

Its record:
  error[dev.no-app] usage: No app.contract in the current directory
    no `app.contract` in the current directory
    expected  a directory containing `app.contract`
    lost      The development launcher did not start.
    fix       See `exact dev` usage: exact help dev [a step to complete]
    doc       diag/REFERENCE.md#dev.no-app

It has no machine-applicable fix: its fixes are steps to complete.
```

## `dev.refused`

開発用ランチャーがターゲットを起動できないか、ターゲットに到達できませんでした。種別は environment、レベルは error、出力元は cli です。

```text
`exact dev` could not bind its local port, build the app, resolve an eligible
simulator, or launch the requested host. Read the message and fix, then retry
(LLP 1199 D1).

Failing input:
  --- app.contract
  component Example:
    view:
      text "Hello"
  $ exact dev ios --pick --once

Its record:
  error[dev.refused] environment: The development launcher could not start or reach its target
    `--pick` requires an interactive terminal (cannot be used with `--once`, `--json`, `--no-interactive`, or non-TTY stdio)
    expected  --sim <udid|name>
    lost      The development launcher did not complete.
    fix       See `exact dev` options: exact help dev [a step to complete]
    doc       diag/REFERENCE.md#dev.refused

It has no machine-applicable fix: its fixes are steps to complete.
```

## `build.release-requires-catalogue-link`

リリース用の iOS ビルドにはアプリごとのカタログリンクが必要です。種別は finding、レベルは error、出力元は cli です。

```text
Prebuilt iOS development hosts (`ios-dev-host`, `ios-sim-host`) serve
development-flavor builds only (`LLP 1242` §1, D3). Every `--release` build
across all five E7 distribution profiles uses per-app dead-stripped catalogue
linking on macOS with Xcode or a configured remote iOS host.

Failing input:
  --- app.contract
  component Hello:
    view:
      text "Hello"
  --- app.json
  {"name":"Hello","app":{"id":"com.exact.hello","name":"Hello"}}
  $ exact build ios --release --unsigned

Its record:
  error[build.release-requires-catalogue-link] finding: Release iOS builds require per-app catalogue linking
    Building an iOS release from source for this profile requires a per-app catalogue link.
    lost      No package or symbol archive was produced.
    fix       Inspect the build plan: exact build ios --plan --json --release --profile direct [a step to complete]
    doc       diag/REFERENCE.md#build.release-requires-catalogue-link

It has no machine-applicable fix: its fixes are steps to complete.
```

## `build.host-unavailable`

開発ホストにビルドの前提条件が不足しています。種別は environment、レベルは error、出力元は cli です。

```text
The host cannot build the requested target with its installed tools.
The finding identifies the host-matrix refusal and the prerequisite to supply.
Run `exact setup --check --json` to inspect `result.targets` (LLP 1209.002 D1).

Failing input:
  --- missing-sdk
  absent

Its record:
  error[build.host-unavailable] environment: The developer host is missing a build prerequisite
    Install Android SDK Platform 36 or later and set ANDROID_HOME to the SDK directory
    actual    setup.missing-android-sdk
    fix       Check build prerequisites on this host: exact setup --check --json [possibly wrong: read it first]
    doc       diag/REFERENCE.md#build.host-unavailable

It has no machine-applicable fix: its fixes are steps to complete.
```

## `build.signing-unavailable`

このホストではコード署名が利用できません。種別は environment、レベルは error、出力元は cli です。

```text
For iOS devices, pass `--unsigned` and sign a copy externally with a
provisioning profile and the inputs in `product.json` (LLP 1242 D3).
For Simulator, macOS uses `/usr/bin/codesign`. On Linux set
`EXACT_IOS_SIGNER` to the path of `rcodesign` or install it on `PATH`.

Failing input:
  --- signing-unavailable
  x86_64-unknown-linux-gnu

Its record:
  error[build.signing-unavailable] environment: Code signing is unavailable on this host
    Apple codesign is unavailable on `x86_64-unknown-linux-gnu`; pass `--unsigned` to emit an unsigned .app bundle and entitlements.plist
    lost      No iOS app bundle was produced.
    fix       Stamp an unsigned development .app bundle: exact build ios --unsigned [possibly wrong: read it first]
    doc       diag/REFERENCE.md#build.signing-unavailable

It has no machine-applicable fix: its fixes are steps to complete.
```

## `build.stamp-refused`

事前ビルド済みの iOS 開発ホストにアプリをスタンプできません。種別は finding、レベルは error、出力元は cli です。

```text
Prebuilt development-host stamping refused the app because it requires a
per-app native iOS binary, failed Contract/ABI admission, or lacked a valid
host pack (`LLP 1242` D3/D4). Run `exact build ios --plan --json` to inspect
each blocker.

Failing input:
  --- app.contract
  component Hello:
    view:
      text "Hello"
  --- app.json
  {"name":"Hello","app":{"id":"com.exact.hello","name":"Hello"},"worlds":{"w":"exact-world"}}
  $ exact build ios --unsigned

Its record:
  error[build.stamp-refused] finding: The app cannot be stamped onto the prebuilt iOS development host
    app is not stampable onto prebuilt iOS development host: manifest_native_binary: `worlds` requires a native iOS binary
    lost      No iOS development bundle was stamped.
    fix       Inspect structured blockers with --plan --json: exact build ios --plan --json [a step to complete]
    doc       diag/REFERENCE.md#build.stamp-refused

It has no machine-applicable fix: its fixes are steps to complete.
```

## `build.android-refused`

Android ビルダーがアプリをパッケージ化できませんでした。種別は finding、レベルは error、出力元は cli です。

```text
Check the builder's report. For an app-owned module, use libraries with
supported contributions and list only permissions the app approves in
`app.json` under `android.permissions` (LLP 1172.008.003 D3).

Failing input:
  --- android-stderr
  exact-android-tool: local/scan -> reader.aar!/proguard.txt: unsupported Android library contribution. Use a library without consumer shrinker rules.
  local/scan -> reader.aar!/AndroidManifest.xml: missing approval for android.permission.CAMERA. Approve it in app.json android.permissions or use a library without it.

Its record:
  error[build.android-refused] finding: The Android builder could not package the app
    local/scan -> reader.aar!/proguard.txt: unsupported Android library contribution. Use a library without consumer shrinker rules.
  local/scan -> reader.aar!/AndroidManifest.xml: missing approval for android.permission.CAMERA. Approve it in app.json android.permissions or use a library without it.
    lost      No new Android APK was published.
    fix       Retry after resolving the build errors: exact build android --json [a step to complete]
    doc       diag/REFERENCE.md#build.android-refused

It has no machine-applicable fix: its fixes are steps to complete.
```

## `build.producer-unavailable`

パッケージプロデューサーがインストールされていません。種別は finding、レベルは error、出力元は cli です。

```text
A successful plan can have blockers. A build requires the requested platform packager. Run `exact build android --plan` to inspect the prerequisites (LLP 1209.002.000 D2).

Failing input:
  --- app.contract
  component Hello:
    view:
      text "Hello"
  --- app.json
  {"name":"Hello","app":{"id":"com.exact.hello","name":"Hello"}}
  $ exact build android --release --profile play
exact release ios --store-input absent --expect 0000000000000000000000000000000000000000000000000000000000000000

Its record:
  error[build.producer-unavailable] finding: No package producer is installed
    Supply a Play module with --store-input and --expect.
    lost      No package or symbol archive was produced.
    fix       Inspect the build plan: exact build android --plan --json --release --profile play [a step to complete]
    doc       diag/REFERENCE.md#build.producer-unavailable

It has no machine-applicable fix: its fixes are steps to complete.
```

## `push.unavailable`

この CLI では OTA アップデートを公開できません。種別は environment、レベルは error、出力元は cli です。

```text
A local distribution check cannot confirm publication. Use `exact push --check`
for profile validation. Supply both --recovery and --candidate to check
persisted-state compatibility. This command never signs or uploads an update.

Failing input:
  $ exact push

Its record:
  error[push.unavailable] environment: This CLI cannot publish an OTA update
    This CLI cannot publish over-the-air updates. No update was uploaded.
    fix       Check the distribution profile locally without publishing: exact push --check --profile app-store [possibly wrong: read it first]
    doc       diag/REFERENCE.md#push.unavailable

It has no machine-applicable fix: its fixes are steps to complete.
```

## `push.evolution-refused`

候補は OTA 永続状態（state）との互換性を満たしていません。種別は finding、レベルは error、出力元は cli です。

```text
The recovery generation must be able to read the candidate's state.
The finding identifies the incompatible surface (LLP 1209.000 D3).

Failing input:
  --- candidate.json
  {"collections":{},"byte_store":{"min_reader_version":1,"written_version":2},"game_save":null}
  $ exact push --check --recovery recovery.json --candidate candidate.json
  --- recovery.json
  {"collections":{},"byte_store":{"min_reader_version":1,"written_version":1},"game_save":null}

Its record:
  error[push.evolution-refused] finding: The candidate fails OTA persisted-state compatibility
    The candidate failed the compatibility check: RequiresStagedRecovery { surface: "byte_store", recovery_max_reader: 1, candidate_written: 2 }
    fix       Show OTA check options: exact help push [a step to complete]
    doc       diag/REFERENCE.md#push.evolution-refused

It has no machine-applicable fix: its fixes are steps to complete.
```

## `push.update-refused`

アップデートの比較を完了できませんでした。種別は finding、レベルは error、出力元は cli です。

```text
Check the proposed manifest against a signed predecessor and a supplied bootstrap. Stage the same comparison with the signed candidate in a fresh directory (LLP 1209.002.000 D3).

Failing input:
  $ exact push --stage

Its record:
  error[push.update-refused] finding: The update comparison could not complete
    Supply --bootstrap, --recovery and --candidate for --check or --stage.
    lost      No update was staged or published.
    fix       Inspect the check and stage inputs: exact help push [a step to complete]
    doc       diag/REFERENCE.md#push.update-refused

It has no machine-applicable fix: its fixes are steps to complete.
```
