---
title: "ビルドとリリース"
description: "Web・Mac・Linux 向けのビルド、モバイルパッケージのエクスポート、モバイルリリースの検査・署名・ステージング、更新の公開、障害レコードの解決を行います。"
---
## `build`

```text
exact build: Build Web, Mac or Linux, stamp iOS, or export mobile packages.

Usage: exact build [host] [--store-input <string>] [--expect <string>] [--profile <string>] [--sdk <string>] [--out <string>] [--host-pack <string>] [--bundle-id <string>] [--version <string>] [--build-number <string>] [--notary-profile <string>] [--sign-identity <string>] [--provisioning-profile <string>] [--device <string>] [--release] [--plan] [--unsigned] [--allow-unpinned-host-pack] [--export-host-pack] [--dmg]

Use --release with play or app-store, --store-input, --expect and a fresh
--out. --plan checks inputs offline without signing. A blocked plan exits zero.
Linux stamps a portable GTK 4 app. --release adds an unsigned x86-64
Debian package. Set its version with --version.
Xcode links Swift modules. Use --profile app-drop for an IPA or APK.

Hosts: web, ios, android, macos, windows, linux; optional (with none, builds for the web).
Target: none.
Arguments:
  --store-input <string>  optional. Prepared Play module or App Store archive directory.
  --expect <string>  optional. Independently approved input.json SHA-256.
  --profile <string>  optional. app-store, play, enterprise, app-drop or direct.
  --sdk <string>  optional. iOS device (default) or simulator.
  --out <string>  optional. Output directory.
  --host-pack <string>  optional. Trusted iOS pack or macOS MacHostPack directory.
  --bundle-id <string>  optional. Override CFBundleIdentifier.
  --version <string>  optional. Debian version or CFBundleShortVersionString.
  --build-number <string>  optional. Linux build number or CFBundleVersion.
  --notary-profile <string>  optional. Notarize a direct macOS release with this Keychain profile and verify the stapled ticket.
  --sign-identity <string>  optional. macOS release identity or iOS development certificate fingerprint.
  --provisioning-profile <string>  optional. iOS development profile path for --sign-identity.
  --device <string>  optional. Check the iPhone UDID against the profile.
Flags:
  --release                   Request release packaging.
  --plan                      List host and blockers offline.
  --unsigned                  Emit an unsigned .app.
  --allow-unpinned-host-pack  Allow another iOS host commit. ABI and digest checks still apply.
  --export-host-pack          Save this macOS Core archive and manifest in MacHostPack.
  --dmg                       Package a macOS release as a UDZO image.
Global flags: --json, --strict, --help.
Side effects: writes-files, network, spawns.
Progress: events. Cancellation: per-file.
Refusals: build.release-requires-catalogue-link, build.android-refused, build.producer-unavailable, build.signing-unavailable, build.host-unavailable, build.stamp-refused, check.finding, check.warning, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "blockers": {
      "items": {
        "type": "string"
      },
      "type": "array"
    },
    "build_mode": {
      "type": [
        "string",
        "null"
      ]
    },
    "build_record_path": {
      "type": [
        "string",
        "null"
      ]
    },
    "bundle": {
      "type": [
        "string",
        "null"
      ]
    },
    "cohort_path": {
      "type": [
        "string",
        "null"
      ]
    },
    "debian_package": {
      "type": [
        "string",
        "null"
      ]
    },
    "distributable": {
      "type": [
        "boolean",
        "null"
      ]
    },
    "dmg": {
      "type": [
        "string",
        "null"
      ]
    },
    "dmg_bytes": {
      "type": [
        "integer",
        "null"
      ]
    },
    "dsym_archive": {
      "type": [
        "string",
        "null"
      ]
    },
    "entitlements": {
      "type": [
        "string",
        "null"
      ]
    },
    "entitlements_path": {
      "type": [
        "string",
        "null"
      ]
    },
    "flavor": {
      "enum": [
        "development",
        "release"
      ]
    },
    "format": {
      "enum": [
        "apk",
        "aab",
        "ipa"
      ]
    },
    "grants": {
      "type": "array"
    },
    "hardened_runtime": {
      "type": [
        "boolean",
        "null"
      ]
    },
    "host": {
      "type": [
        "object",
        "null"
      ]
    },
    "ipa": {
      "type": [
        "string",
        "null"
      ]
    },
    "macos_host_pack": {
      "type": [
        "string",
        "null"
      ]
    },
    "module_link": {
      "type": "boolean"
    },
    "native_reasons": {
      "type": "array"
    },
    "notarized": {
      "type": "boolean"
    },
    "permits_native_code_ota": {
      "type": "boolean"
    },
    "plan_digest": {
      "type": [
        "string",
        "null"
      ]
    },
    "privacy_manifest": {
      "type": [
        "string",
        "null"
      ]
    },
    "product_path": {
      "type": [
        "string",
        "null"
      ]
    },
    "profile": {
      "type": "string"
    },
    "release": {
      "type": "boolean"
    },
    "sdk": {
      "enum": [
        "device",
        "simulator",
        null
      ]
    },
    "signed": {
      "type": [
        "boolean",
        "null"
      ]
    },
    "signing": {
      "enum": [
        "local-test"
      ]
    },
    "stampable": {
      "type": [
        "boolean",
        "null"
      ]
    },
    "state": {
      "enum": [
        "blocked",
        "prepared",
        "exported"
      ]
    },
    "steps": {
      "type": "array"
    },
    "store": {
      "type": "object"
    },
    "symbol_archive": {
      "type": [
        "string",
        "null"
      ]
    },
    "target": {
      "type": "string"
    },
    "unpinned_host_pack": {
      "type": [
        "boolean",
        "null"
      ]
    }
  },
  "required": [
    "target",
    "release",
    "profile",
    "build_mode",
    "permits_native_code_ota",
    "privacy_manifest",
    "symbol_archive"
  ],
  "type": "object"
}
```

## `release`

```text
exact release: Inspect, sign or stage a mobile release.

Usage: exact release <host> [--store-input <string>] [--eas <string>] [--from-export <string>] [--expect <string>] [--out <string>] [--version <string>] [--build-number <string>]

Offline. Omit --out to inspect. Choose --store-input to sign
or --from-export with --eas to reuse an export.

Hosts: ios, android; it needs one.
Target: none.
Arguments:
  --store-input <string>  optional. Worker directory.
  --eas <string>  optional. EAS Submit destination JSON.
  --from-export <string>  optional. Signed export directory.
  --expect <string>  optional. Approved SHA-256 of input.json or receipt.json.
  --out <string>  optional. New output directory.
  --version <string>  optional. Require this version.
  --build-number <string>  optional. Require this build number.
Global flags: --json, --strict, --help.
Side effects: writes-files, spawns.
Progress: events. Cancellation: per-file.
Refusals: build.producer-unavailable, check.finding, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "build_mode": {
      "type": "string"
    },
    "bundle": {
      "type": [
        "string",
        "null"
      ]
    },
    "format": {
      "enum": [
        "ipa",
        "aab"
      ]
    },
    "permits_native_code_ota": {
      "type": "boolean"
    },
    "plan_digest": {
      "type": [
        "string",
        "null"
      ]
    },
    "privacy_manifest": {
      "type": "null"
    },
    "profile": {
      "enum": [
        "app-store",
        "play"
      ]
    },
    "release": {
      "type": "boolean"
    },
    "signed": {
      "type": "boolean"
    },
    "state": {
      "enum": [
        "inspection",
        "exported",
        "handoff"
      ]
    },
    "store": {
      "type": "object"
    },
    "symbol_archive": {
      "type": [
        "string",
        "null"
      ]
    },
    "target": {
      "enum": [
        "ios",
        "android"
      ]
    }
  },
  "required": [
    "target",
    "profile",
    "state",
    "signed",
    "store"
  ],
  "type": "object"
}
```

## `push`

```text
exact push: Check, stage or publish local updates.

Usage: exact push [--set <path>] [--fleet-sha256 <string>] [--profile <string>] [--bootstrap <path>] [--recovery <path>] [--candidate <path>] [--expect <string>] [--out <string>] [--check] [--publish] [--stage]

Check before signing. Verify plan decoding separately for mobile pairs and release sets.

Hosts: none; it takes no host.
Target: none.
Arguments:
  --set <path>  optional. Release set JSON for --check or --publish.
  --fleet-sha256 <string>  optional. Require this inventory digest and no exclusions.
  --profile <string>  optional. Policy-only distribution profile.
  --bootstrap <path>  optional. Binary delivery.json.
  --recovery <path>  optional. Prior state, ExactModules.json or signed update.json.
  --candidate <path>  optional. Next evolution, module receipt, manifest or signed update.json.
  --expect <string>  optional. Comparison digest from --check.
  --out <string>  optional. Staging directory or local origin.
Flags:
  --check    Compare a pair or signed set.
  --publish  Switch to a checked set.
  --stage    Verify and stage a signed candidate.
Global flags: --json, --strict, --help.
Side effects: writes-files.
Progress: none. Cancellation: per-file.
Refusals: push.update-refused, push.unavailable, push.evolution-refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "anyOf": [
    {
      "required": [
        "state",
        "target",
        "bootstrap_sha256",
        "bootstrap_provenance",
        "plan_decoding",
        "recovery",
        "release",
        "manifest_sha256",
        "manifest_bytes",
        "comparison"
      ]
    },
    {
      "required": [
        "profile",
        "admitted",
        "published",
        "verdict"
      ]
    },
    {
      "required": [
        "state",
        "changed",
        "excluded",
        "fleet_sha256",
        "comparison",
        "bootstrap_provenance",
        "plan_decoding"
      ]
    }
  ],
  "properties": {
    "admitted": {
      "type": "boolean"
    },
    "bootstrap_provenance": {
      "enum": [
        "unverified"
      ]
    },
    "bootstrap_sha256": {
      "type": "string"
    },
    "changed": {
      "type": "integer"
    },
    "comparison": {
      "type": "string"
    },
    "excluded": {
      "type": "integer"
    },
    "fleet_sha256": {
      "type": "string"
    },
    "manifest_bytes": {
      "type": "integer"
    },
    "manifest_sha256": {
      "type": "string"
    },
    "plan_decoding": {
      "enum": [
        "pending",
        "passed"
      ]
    },
    "profile": {
      "type": "string"
    },
    "published": {
      "enum": [
        false
      ]
    },
    "recovery": {
      "type": "object"
    },
    "release": {
      "type": [
        "object",
        "null"
      ]
    },
    "state": {
      "enum": [
        "checked",
        "staged",
        "published",
        "unchanged"
      ]
    },
    "target": {
      "type": "string"
    },
    "verdict": {
      "type": "string"
    }
  },
  "type": "object"
}
```

## `symbolicate`

```text
exact symbolicate: Resolve a release fault record offline against a sidecar symbol archive.

Usage: exact symbolicate <fault> --symbols <path>

Symbolicates a release FaultRecord JSON file offline against a digest-matched
SymbolArchive JSON file (LLP 1209.004 D1, recorded Beta waiver).

Hosts: none; it takes no host.
Target: <fault>, required. Path to the release FaultRecord JSON file.
Arguments:
  --symbols <path>  required. Path to the sidecar SymbolArchive JSON file.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "frames": {
      "type": "array"
    },
    "release_id": {
      "type": "string"
    },
    "summary": {
      "type": "string"
    }
  },
  "required": [
    "release_id",
    "summary",
    "frames"
  ],
  "type": "object"
}
```
