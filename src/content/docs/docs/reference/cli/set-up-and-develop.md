---
title: "セットアップと開発"
description: "ホストの前提条件の確認、ツールチェーンのピン留め変更、ライブリロード付きでのアプリ配信、ネイティブモジュールの作成、Exact 2 移行チェックリストの表示を行います。"
---
## `setup`

```text
exact setup: Check host prerequisites.

Usage: exact setup [--check]

Checks SDKs and installed hosts, including Linux presenters. Signing is unprobed.

Hosts: none; it takes no host.
Target: none.
Flags:
  --check  Verify readiness without installing packs.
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
    "check_only": {
      "type": "boolean"
    },
    "host": {
      "type": "string"
    },
    "scope": {
      "enum": [
        "host-prerequisites"
      ]
    },
    "targets": {
      "type": "object"
    }
  },
  "required": [
    "host",
    "check_only",
    "targets",
    "scope"
  ],
  "type": "object"
}
```

## `update`

```text
exact update: Move the app's toolchain pin to the qualified release.

Usage: exact update [--trust-root <path>] [--check] [--releases] [--all-pages]

Uses the HTTPS origin in EXACT_TOOLCHAIN_ORIGIN; for a directory, run exact-bootstrap
APP DIRECTORY CACHE --airgapped-origin -- update. Verifies the pack before changing
app.json. A check reads no pack.

Hosts: none; it takes no host.
Target: none.
Arguments:
  --trust-root <path>  optional. Root trust file or enrolled directory for read-only --releases verification.
Flags:
  --check      Report the qualified pin without changing app.json.
  --releases   Verify and list qualified releases from the signed release catalog (read-only; requires --check).
  --all-pages  Walk hash-chained catalog history pages back to sequence 1 (requires --releases).
Global flags: --json, --strict, --help.
Side effects: writes-files.
Progress: none. Cancellation: per-file.
Refusals: the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "oneOf": [
    {
      "additionalProperties": false,
      "properties": {
        "commit": {
          "type": "string"
        },
        "head_age_seconds": {
          "type": "integer"
        },
        "head_age_warning": {
          "type": "boolean"
        },
        "head_future_seconds": {
          "type": "integer"
        },
        "previous": {
          "type": "string"
        },
        "sequence": {
          "type": "integer"
        },
        "status": {
          "enum": [
            "available",
            "current",
            "updated"
          ]
        },
        "toolchain": {
          "type": "string"
        }
      },
      "required": [
        "status",
        "previous",
        "toolchain",
        "commit",
        "sequence",
        "head_age_seconds",
        "head_future_seconds",
        "head_age_warning"
      ],
      "type": "object"
    },
    {
      "additionalProperties": false,
      "properties": {
        "channel": {
          "type": "string"
        },
        "domain": {
          "type": "string"
        },
        "expires_at": {
          "type": "integer"
        },
        "has_more_pages": {
          "type": "boolean"
        },
        "head_sequence": {
          "type": "integer"
        },
        "head_targets_sha256": {
          "type": "string"
        },
        "issued_at": {
          "type": "integer"
        },
        "pages_fetched": {
          "type": "integer"
        },
        "releases": {
          "items": {
            "additionalProperties": false,
            "properties": {
              "commit": {
                "type": "string"
              },
              "core_bytes": {
                "type": "integer"
              },
              "core_sha256": {
                "type": "string"
              },
              "parts": {
                "additionalProperties": {
                  "additionalProperties": false,
                  "properties": {
                    "archive_bytes": {
                      "type": "integer"
                    },
                    "sha256": {
                      "type": "string"
                    }
                  },
                  "required": [
                    "sha256",
                    "archive_bytes"
                  ],
                  "type": "object"
                },
                "type": "object"
              },
              "record_sha256": {
                "type": "string"
              },
              "sequence": {
                "type": "integer"
              },
              "signed_at": {
                "type": "integer"
              },
              "status": {
                "enum": [
                  "active",
                  "withdrawn"
                ]
              },
              "version": {
                "type": "string"
              }
            },
            "required": [
              "sequence",
              "signed_at",
              "commit",
              "status",
              "record_sha256",
              "core_sha256",
              "core_bytes",
              "parts"
            ],
            "type": "object"
          },
          "type": "array"
        },
        "root_version": {
          "type": "integer"
        },
        "target": {
          "type": "string"
        }
      },
      "required": [
        "domain",
        "channel",
        "target",
        "root_version",
        "head_sequence",
        "head_targets_sha256",
        "issued_at",
        "expires_at",
        "pages_fetched",
        "has_more_pages",
        "releases"
      ],
      "type": "object"
    }
  ]
}
```

## `dev`

```text
exact dev: Serve the app locally with live reload and interactive platform launch keys.

Usage: exact dev [host] [--port <integer>] [--sim <string>] [--pick] [--no-interactive] [--once]

Watches the app in the current directory and rebuilds with live reload. For
web or iOS, serves its development web build on loopback HTTP and offers
single-key TTY shortcuts (w web, i iOS Simulator, Shift+I pick simulator,
m macOS, r rebuild, l logs, q quit). For `macos`, stamps and launches the
native macOS dev host without starting the web server unless `w` is pressed.
Linux opens a native window and restarts it after a valid edit. Saved
data uses a separate dev directory. Pass `--once` to build and return.

Hosts: web, ios, macos, linux; optional (with none, serves the app interactively).
Target: none.
Arguments:
  --port <integer>  optional. Loopback HTTP port (0 selects an ephemeral port; omitted scans 8765..=8864).
  --sim <string>  optional. iOS Simulator UDID, exact name, or unambiguous iOS substring.
Flags:
  --pick            Open an interactive iOS Simulator picker before launching iOS.
  --no-interactive  Disable TTY single-key controls and interactive pickers.
  --once            Build once (and resolve the target simulator if `ios`), return the envelope, and exit.
Global flags: --json, --strict, --help.
Side effects: writes-files, network, spawns, device.
Progress: events. Cancellation: instant.
Refusals: dev.no-app, dev.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "host": {
      "description": "Requested immediate launch host, or null.",
      "enum": [
        "web",
        "ios",
        "macos",
        "linux",
        null
      ]
    },
    "interactive": {
      "description": "Whether interactive TTY controls were enabled.",
      "type": "boolean"
    },
    "product_path": {
      "description": "Movable Linux executable under --once.",
      "type": [
        "string",
        "null"
      ]
    },
    "rebuilds": {
      "description": "Number of builds completed.",
      "minimum": 0,
      "type": "integer"
    },
    "simulator": {
      "anyOf": [
        {
          "type": "null"
        },
        {
          "additionalProperties": false,
          "properties": {
            "name": {
              "type": "string"
            },
            "runtime": {
              "type": "string"
            },
            "udid": {
              "type": "string"
            }
          },
          "required": [
            "udid",
            "name",
            "runtime"
          ],
          "type": "object"
        }
      ]
    },
    "url": {
      "description": "Loopback URL served by `exact dev`, or null under `--once`.",
      "type": [
        "string",
        "null"
      ]
    }
  },
  "required": [
    "url",
    "host",
    "rebuilds",
    "simulator",
    "interactive"
  ],
  "type": "object"
}
```

## `module`

```text
exact module: Create or inspect app-owned native modules.

Usage: exact module <action> <name> [--receipt <string>] [--app <string>]

`exact module new barcode` adds local/barcode to app.json and writes
module.contract and web, iOS, Android and macOS providers in modules/barcode.
`exact module inspect ios` lists public members and grants.
Add --receipt candidate.json to export a candidate for push.

Hosts: none; it takes no host.
Target: <action>, required. Use new or inspect.
Arguments:
  <name>  required. Slug for new or ios, android, macos or web for inspect.
  --receipt <string>  optional. Write the candidate to a new file.
  --app <string>  optional. The app directory.
Global flags: --json, --strict, --help.
Side effects: writes-files.
Progress: none. Cancellation: instant.
Refusals: the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "files": {
      "items": {
        "type": "string"
      },
      "type": "array"
    },
    "link": {
      "items": {
        "type": "string"
      },
      "type": "array"
    },
    "linked_capabilities": {
      "items": {
        "type": "string"
      },
      "type": "array"
    },
    "package": {
      "type": "string"
    },
    "surface": {
      "type": "object"
    },
    "target": {
      "type": "string"
    }
  },
  "required": [
    "files"
  ],
  "type": "object"
}
```

## `migrate`

```text
exact migrate: Emit the exact2-to-exact3 migration checklist or 1.0 stability inventory.

Usage: exact migrate [path] [--from-exact2] [--stability-inventory]

Prints the per-store-class exact2 migration checklist (LLP 1209.008 D4), or
with `--stability-inventory` prints the generated P15 1.0 GA stability inventory
and OS/SDK support policy (LLP 1209.008 D1, D3).

Hosts: none; it takes no host.
Target: <path>, optional. Optional project directory.
Flags:
  --from-exact2          Produce the exact2-to-exact3 migration checklist.
  --stability-inventory  Emit the P15 1.0 GA stability inventory and OS support policy.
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
    "checklist": {
      "type": "array"
    },
    "from_exact2": {
      "type": "boolean"
    },
    "os_support_policy": {
      "type": "object"
    },
    "stability_inventory": {}
  },
  "required": [
    "from_exact2",
    "stability_inventory",
    "os_support_policy",
    "checklist"
  ],
  "type": "object"
}
```
