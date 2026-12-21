---
title: "テストと検証"
description: "記述した Contract テストを新規のホストレスセッションで実行し、アプリのホストレスな事実関係（facts）をチェックしてレシートを出力します。"
---
## `test`

```text
exact test: Run authored Contract tests in fresh hostless sessions.

Usage: exact test [file]

Uses app.test.contract by default. Reports failures, injected replies, checkpoints and why a test could not run.

Hosts: none; it takes no host.
Target: <file>, optional. Test file or standalone component file.
Global flags: --json, --strict, --help.
Side effects: writes-files, spawns.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.refused, verify.false, verify.incomplete, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "tests": {
      "items": {
        "additionalProperties": false,
        "properties": {
          "carrier_asks": {
            "type": "integer"
          },
          "checkpoint": {
            "type": [
              "string",
              "null"
            ]
          },
          "failures": {
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "injected": {
            "items": {
              "type": "object"
            },
            "type": "array"
          },
          "inputs": {
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "name": {
            "type": "string"
          },
          "unknown": {
            "description": "Why the test could not run.",
            "type": "string"
          }
        },
        "required": [
          "name",
          "failures",
          "injected",
          "carrier_asks",
          "inputs",
          "checkpoint"
        ],
        "type": "object"
      },
      "type": "array"
    }
  },
  "required": [
    "tests"
  ],
  "type": "object"
}
```

## `verify`

```text
exact verify: Check hostless app facts and print a receipt.

Usage: exact verify [--depth <integer>] [--states <integer>] [--merge <string>] [--handle]

Walks check errors, controls, reachability, URLs and reply order.
Exhaustive walks keep every path. In app.test.contract use
`expect request`, `expect no requests` or `expect fetch "prefix" [method M]`
with `times == N` or `has header "name"`. Failures replay in fresh sessions.
Long walks return a handle.

Hosts: none; it takes no host.
Target: none.
Arguments:
  --depth <integer>  optional. Inputs after an open, at most (default 6).
  --states <integer>  optional. States visited, at most (default 400).
  --merge <string>  optional. State merge: key (default), exact-state, or path.
Flags:
  --handle  Return the walk's handle immediately; take its receipt with exact wait.
Global flags: --json, --strict, --help.
Side effects: writes-files, spawns.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.refused, verify.false, verify.incomplete, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "$defs": {
    "claim": {
      "additionalProperties": false,
      "properties": {
        "assumes": {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        "counterexample": {
          "$ref": "#/$defs/counterexample"
        },
        "detail": {
          "type": "string"
        },
        "evidence": {
          "$ref": "#/$defs/evidence"
        },
        "fact": {
          "enum": [
            "no-runtime-error",
            "termination",
            "urls",
            "reachability",
            "controls",
            "requests",
            "single-results"
          ]
        },
        "obligation": {
          "description": "What would decide an unknown fact.",
          "type": "string"
        },
        "verdict": {
          "enum": [
            "held",
            "false",
            "unknown"
          ]
        }
      },
      "required": [
        "fact",
        "verdict",
        "detail",
        "assumes"
      ],
      "type": "object"
    },
    "counterexample": {
      "additionalProperties": false,
      "properties": {
        "checkpoint": {
          "type": "string"
        },
        "inputs": {
          "description": "From launch, as the session's record names them.",
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        "test_contract": {
          "description": "A failing Contract test replayed by the session.",
          "type": "string"
        }
      },
      "required": [
        "inputs",
        "checkpoint"
      ],
      "type": "object"
    },
    "evidence": {
      "additionalProperties": false,
      "properties": {
        "kind": {
          "enum": [
            "proved",
            "checked",
            "exhaustive",
            "tested"
          ]
        },
        "walk": {
          "description": "The bound and what the walk reached and held fixed.",
          "type": "object"
        }
      },
      "required": [
        "kind",
        "walk"
      ],
      "type": "object"
    },
    "property": {
      "additionalProperties": false,
      "properties": {
        "assumes": {
          "items": {
            "type": "string"
          },
          "type": "array"
        },
        "counterexample": {
          "$ref": "#/$defs/counterexample"
        },
        "detail": {
          "type": "string"
        },
        "evidence": {
          "$ref": "#/$defs/evidence"
        },
        "fact": {
          "description": "The authored test name.",
          "type": "string"
        },
        "obligation": {
          "type": "string"
        },
        "verdict": {
          "enum": [
            "held",
            "false",
            "unknown"
          ]
        }
      },
      "required": [
        "fact",
        "verdict",
        "detail",
        "assumes"
      ],
      "type": "object"
    },
    "verification_receipt": {
      "additionalProperties": false,
      "description": "One claim per fact, with its verdict and evidence.",
      "properties": {
        "app": {
          "type": "string"
        },
        "claims": {
          "items": {
            "$ref": "#/$defs/claim"
          },
          "type": "array"
        },
        "coverage": {
          "description": "Whether every in-scope claim has evidence.",
          "enum": [
            "complete",
            "incomplete"
          ]
        },
        "execution": {
          "description": "Whether any claim was falsified.",
          "enum": [
            "zero-defects",
            "failed"
          ]
        },
        "properties": {
          "items": {
            "$ref": "#/$defs/property"
          },
          "type": "array"
        },
        "scope": {
          "enum": [
            "hostless"
          ]
        },
        "verdict": {
          "description": "The verdict is `verified (hostless)` only when execution is zero-defects and coverage is complete. Otherwise it is `incomplete` or `not verified`, with the counts.",
          "type": "string"
        },
        "world": {
          "items": {
            "type": "string"
          },
          "type": "array"
        }
      },
      "required": [
        "app",
        "scope",
        "execution",
        "coverage",
        "verdict",
        "world",
        "claims"
      ],
      "type": "object"
    }
  },
  "anyOf": [
    {
      "$ref": "#/$defs/verification_receipt"
    },
    {
      "additionalProperties": false,
      "properties": {
        "checkpoint": {
          "description": "The walk leaves the session at this checkpoint.",
          "type": "string"
        },
        "handle": {
          "type": "object"
        }
      },
      "required": [
        "checkpoint",
        "handle"
      ],
      "type": "object"
    }
  ]
}
```
