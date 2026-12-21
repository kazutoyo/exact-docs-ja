---
title: "セッションの操作"
description: "アプリのセッションで URL を開き、押下・入力・戻る・スクロール・時刻の進行・条件待機・画面テキストの読み取り・セッションの終了を行います。"
---
## `open`

```text
exact open: Open a URL in the app's session, starting the session if none runs.

Usage: exact open [host] <url> [--handle]

Opens this directory's app.contract at the URL. Later opens navigate.
Web starts from the development publication. The session starts its
hostless engine when an operation first needs it.

Hosts: web, ios; or none, for the session's engine.
Target: <url>, required. A URL the app's routes declare, such as /notes/2.
Flags:
  --handle  Return a session handle immediately; wait for its verdict with exact wait.
Global flags: --json, --strict, --help.
Side effects: writes-files, spawns.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.refused, session.conflicting-arguments, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "$defs": {
    "released_request": {
      "additionalProperties": false,
      "properties": {
        "body": {
          "type": "string"
        },
        "forced": {
          "type": "boolean"
        },
        "method": {
          "type": "string"
        },
        "target": {
          "description": "The resource or mutation that asked.",
          "type": "string"
        },
        "ticket": {
          "minimum": 0,
          "type": "integer"
        },
        "url": {
          "type": "string"
        }
      },
      "required": [
        "ticket",
        "target",
        "method",
        "url",
        "forced",
        "body"
      ],
      "type": "object"
    }
  },
  "additionalProperties": false,
  "anyOf": [
    {
      "required": [
        "checkpoint",
        "url",
        "released",
        "cancelled"
      ]
    },
    {
      "required": [
        "handle"
      ]
    }
  ],
  "description": "Every turn the input caused was accepted: the work those turns released and the tickets they cancelled.",
  "properties": {
    "cancelled": {
      "description": "Tickets the app let go.",
      "items": {
        "type": "integer"
      },
      "type": "array"
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "handle": {
      "type": "object"
    },
    "released": {
      "items": {
        "$ref": "#/$defs/released_request"
      },
      "type": "array"
    },
    "url": {
      "type": "string"
    }
  },
  "type": "object"
}
```

## `press`

```text
exact press: Press the node with a test id, as one turn.

Usage: exact press [host] <test-id>

Presses the first node carrying the test id, and reports what its turn
released and cancelled.

Hosts: web, ios; or none, for the session's engine.
Target: <test-id>, required. The node's test id.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.no-target, session.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "$defs": {
    "released_request": {
      "additionalProperties": false,
      "properties": {
        "body": {
          "type": "string"
        },
        "forced": {
          "type": "boolean"
        },
        "method": {
          "type": "string"
        },
        "target": {
          "description": "The resource or mutation that asked.",
          "type": "string"
        },
        "ticket": {
          "minimum": 0,
          "type": "integer"
        },
        "url": {
          "type": "string"
        }
      },
      "required": [
        "ticket",
        "target",
        "method",
        "url",
        "forced",
        "body"
      ],
      "type": "object"
    }
  },
  "additionalProperties": false,
  "description": "Every turn the input caused was accepted: the work those turns released and the tickets they cancelled.",
  "properties": {
    "cancelled": {
      "description": "Tickets the app let go.",
      "items": {
        "type": "integer"
      },
      "type": "array"
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "released": {
      "items": {
        "$ref": "#/$defs/released_request"
      },
      "type": "array"
    },
    "through": {
      "description": "On a host: `platform`, or `engine: ` and why the input skipped the platform's own path.",
      "type": "string"
    },
    "url": {
      "type": "string"
    }
  },
  "required": [
    "checkpoint",
    "url",
    "released",
    "cancelled"
  ],
  "type": "object"
}
```

## `type`

```text
exact type: Set a field's text, as one turn.

Usage: exact type [host] <test-id> --text <string>

Gives the field with the test id its whole new text, as typing it would.

Hosts: web, ios; or none, for the session's engine.
Target: <test-id>, required. The field's test id.
Arguments:
  --text <string>  required. The field's new text.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.no-target, session.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "$defs": {
    "released_request": {
      "additionalProperties": false,
      "properties": {
        "body": {
          "type": "string"
        },
        "forced": {
          "type": "boolean"
        },
        "method": {
          "type": "string"
        },
        "target": {
          "description": "The resource or mutation that asked.",
          "type": "string"
        },
        "ticket": {
          "minimum": 0,
          "type": "integer"
        },
        "url": {
          "type": "string"
        }
      },
      "required": [
        "ticket",
        "target",
        "method",
        "url",
        "forced",
        "body"
      ],
      "type": "object"
    }
  },
  "additionalProperties": false,
  "description": "Every turn the input caused was accepted: the work those turns released and the tickets they cancelled.",
  "properties": {
    "cancelled": {
      "description": "Tickets the app let go.",
      "items": {
        "type": "integer"
      },
      "type": "array"
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "released": {
      "items": {
        "$ref": "#/$defs/released_request"
      },
      "type": "array"
    },
    "through": {
      "description": "On a host: `platform`, or `engine: ` and why the input skipped the platform's own path.",
      "type": "string"
    },
    "url": {
      "type": "string"
    }
  },
  "required": [
    "checkpoint",
    "url",
    "released",
    "cancelled"
  ],
  "type": "object"
}
```

## `back`

```text
exact back: Go Back, as the platform's Back does.

Usage: exact back [host]

Runs the platform's Back from the selected visit, as one turn.

Hosts: web, ios; or none, for the session's engine.
Target: none.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "$defs": {
    "released_request": {
      "additionalProperties": false,
      "properties": {
        "body": {
          "type": "string"
        },
        "forced": {
          "type": "boolean"
        },
        "method": {
          "type": "string"
        },
        "target": {
          "description": "The resource or mutation that asked.",
          "type": "string"
        },
        "ticket": {
          "minimum": 0,
          "type": "integer"
        },
        "url": {
          "type": "string"
        }
      },
      "required": [
        "ticket",
        "target",
        "method",
        "url",
        "forced",
        "body"
      ],
      "type": "object"
    }
  },
  "additionalProperties": false,
  "description": "Every turn the input caused was accepted: the work those turns released and the tickets they cancelled.",
  "properties": {
    "cancelled": {
      "description": "Tickets the app let go.",
      "items": {
        "type": "integer"
      },
      "type": "array"
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "released": {
      "items": {
        "$ref": "#/$defs/released_request"
      },
      "type": "array"
    },
    "through": {
      "description": "On a host: `platform`, or `engine: ` and why the input skipped the platform's own path.",
      "type": "string"
    },
    "url": {
      "type": "string"
    }
  },
  "required": [
    "checkpoint",
    "url",
    "released",
    "cancelled"
  ],
  "type": "object"
}
```

## `scroll`

```text
exact scroll: Scroll a container to an edge or by pixels.

Usage: exact scroll [host] <test-id> [--to <string>] [--by <string>]

Move the container and deliver its edge observations. Refuse a target that does not scroll. The checkpoint replays the movement.

Hosts: web, ios; or none, for the session's engine.
Target: <test-id>, required. The scroll container test id.
Arguments:
  --to <string>  optional. start, end or px.
  --by <string>  optional. Signed logical pixels.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.no-target, session.conflicting-arguments, session.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "$defs": {
    "released_request": {
      "additionalProperties": false,
      "properties": {
        "body": {
          "type": "string"
        },
        "forced": {
          "type": "boolean"
        },
        "method": {
          "type": "string"
        },
        "target": {
          "description": "The resource or mutation that asked.",
          "type": "string"
        },
        "ticket": {
          "minimum": 0,
          "type": "integer"
        },
        "url": {
          "type": "string"
        }
      },
      "required": [
        "ticket",
        "target",
        "method",
        "url",
        "forced",
        "body"
      ],
      "type": "object"
    }
  },
  "additionalProperties": false,
  "description": "Every turn the input caused was accepted: the work those turns released and the tickets they cancelled.",
  "properties": {
    "cancelled": {
      "description": "Tickets the app let go.",
      "items": {
        "type": "integer"
      },
      "type": "array"
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "now_ms": {
      "type": "number"
    },
    "position": {
      "additionalProperties": false,
      "properties": {
        "maximum": {
          "type": "number"
        },
        "offset": {
          "type": "number"
        }
      },
      "required": [
        "offset",
        "maximum"
      ],
      "type": "object"
    },
    "released": {
      "items": {
        "$ref": "#/$defs/released_request"
      },
      "type": "array"
    },
    "through": {
      "description": "On a host: `platform`, or `engine: ` and why the input skipped the platform's own path.",
      "type": "string"
    },
    "url": {
      "type": "string"
    }
  },
  "required": [
    "checkpoint",
    "url",
    "released",
    "cancelled",
    "position"
  ],
  "type": "object"
}
```

## `clock`

```text
exact clock: Advance the session clock.

Usage: exact clock [host] <advance>

Advance virtual time by +<ms>, firing deadlines in order, or settle to the next deadline. iOS moves its development clock.

Hosts: web, ios; or none, for the session's engine.
Target: <advance>, required. +<ms> or settle.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.no-target, session.conflicting-arguments, session.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "$defs": {
    "released_request": {
      "additionalProperties": false,
      "properties": {
        "body": {
          "type": "string"
        },
        "forced": {
          "type": "boolean"
        },
        "method": {
          "type": "string"
        },
        "target": {
          "description": "The resource or mutation that asked.",
          "type": "string"
        },
        "ticket": {
          "minimum": 0,
          "type": "integer"
        },
        "url": {
          "type": "string"
        }
      },
      "required": [
        "ticket",
        "target",
        "method",
        "url",
        "forced",
        "body"
      ],
      "type": "object"
    }
  },
  "additionalProperties": false,
  "description": "Every turn the input caused was accepted: the work those turns released and the tickets they cancelled.",
  "properties": {
    "cancelled": {
      "description": "Tickets the app let go.",
      "items": {
        "type": "integer"
      },
      "type": "array"
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "now_ms": {
      "type": "number"
    },
    "position": {
      "additionalProperties": false,
      "properties": {
        "maximum": {
          "type": "number"
        },
        "offset": {
          "type": "number"
        }
      },
      "required": [
        "offset",
        "maximum"
      ],
      "type": "object"
    },
    "released": {
      "items": {
        "$ref": "#/$defs/released_request"
      },
      "type": "array"
    },
    "through": {
      "description": "On a host: `platform`, or `engine: ` and why the input skipped the platform's own path.",
      "type": "string"
    },
    "url": {
      "type": "string"
    }
  },
  "required": [
    "checkpoint",
    "url",
    "released",
    "cancelled",
    "now_ms"
  ],
  "type": "object"
}
```

## `wait`

```text
exact wait: Wait for a condition or handle.

Usage: exact wait [host] [test-id] [--state <string>] [--shows <string>] [--settled <integer>] --within <integer> [--presented]

Check after each turn. A miss gives the last value or the running stage
and elapsed time. Handles return open results or verify receipts.

Hosts: web, ios; or none, for the session's engine.
Target: <test-id>, optional. Handle, test id, or revision.
Arguments:
  --state <string>  optional. Boolean Contract expression.
  --shows <string>  optional. A text the node shows.
  --settled <integer>  optional. A ticket, answered or cancelled.
  --within <integer>  required. The bound, in milliseconds.
Flags:
  --presented  Wait for presentation (default: latest revision).
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.conflicting-arguments, session.wait-missed, session.refused, verify.false, verify.incomplete, and the parser's.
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
      "additionalProperties": false,
      "properties": {
        "checkpoint": {
          "type": "string"
        },
        "held": {
          "description": "What satisfied the condition.",
          "type": "string"
        }
      },
      "required": [
        "checkpoint",
        "held"
      ],
      "type": "object"
    },
    {
      "additionalProperties": false,
      "properties": {
        "cancelled": {
          "type": "array"
        },
        "checkpoint": {
          "type": "string"
        },
        "released": {
          "type": "array"
        },
        "url": {
          "type": "string"
        }
      },
      "required": [
        "checkpoint",
        "url",
        "released",
        "cancelled"
      ],
      "type": "object"
    },
    {
      "$ref": "#/$defs/verification_receipt"
    }
  ]
}
```

## `show`

```text
exact show: Read screen or node text.

Usage: exact show [host] [test-id]

Without a test id, read the screen. With one, read its subtree's texts and field values in tree order. Also print the selection when one has been made.

Hosts: web, ios; or none, for the session's engine.
Target: <test-id>, optional. The node's test id.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.no-target, session.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "selection": {
      "type": "object"
    },
    "target": {
      "type": "string"
    },
    "texts": {
      "items": {
        "type": "string"
      },
      "type": "array"
    }
  },
  "required": [
    "checkpoint",
    "target",
    "texts"
  ],
  "type": "object"
}
```

## `close`

```text
exact close: End the session, or close one of its hosts.

Usage: exact close [host]

With no host, closes every host, each releasing what it holds, and ends the
session, removing its socket and directory. With a host, closes it alone; the
next verb aimed at it launches it fresh. An app with an origin collection waits
up to 10 s for its writer to answer the edits it took. Each edit not saved as
the session ends is a finding: refused by the writer, not confirmed by it, or
unanswered, which the writer may still have saved as it stopped.

Hosts: web, ios; or none, for the session's engine.
Target: none.
Global flags: --json, --strict, --help.
Side effects: writes-files, device.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "closed": {
      "description": "The hosts that released their resources. Includes `engine` only when the session closes a running engine.",
      "items": {
        "type": "string"
      },
      "type": "array"
    },
    "session": {
      "description": "`closed`: its socket and directory are gone, and a session verb is refused until `exact open`.",
      "enum": [
        "closed",
        "running"
      ]
    },
    "unsaved": {
      "description": "Edits the app took that its origin collection did not save as the session ended: refused, unconfirmed or unanswered; 0 for an app without one and for a host's close. Over 0 is a finding.",
      "minimum": 0,
      "type": "integer"
    }
  },
  "required": [
    "closed",
    "session",
    "unsaved"
  ],
  "type": "object"
}
```
