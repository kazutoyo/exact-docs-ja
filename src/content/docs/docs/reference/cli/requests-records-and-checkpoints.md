---
title: "リクエスト、レコード、チェックポイント"
description: "アプリの未処理リクエストの一覧表示と応答、各ターンでの実行内容と理由の確認、チェックポイントの読み取りや再開、およびリースと長時間実行中の処理の一覧表示を行います。"
---
## `requests`

```text
exact requests: List the work the app released that is not yet answered.

Usage: exact requests [host]

Each request the session holds for an answer, by ticket. Nothing goes to a
network; `exact answer` gives each its reply. Then each app call, settled or not.

Hosts: web, ios; or none, for the session's engine.
Target: none.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "$defs": {
    "app_call": {
      "additionalProperties": false,
      "properties": {
        "args": {
          "description": "The arguments, as JSON.",
          "type": "string"
        },
        "settled": {
          "description": "`outstanding`, `answered`, `failed: <message>`, `refused: <cause>` or `cancelled`.",
          "type": "string"
        },
        "source": {
          "description": "The app source's name.",
          "type": "string"
        },
        "target": {
          "description": "The resource or mutation that asked.",
          "type": "string"
        },
        "ticket": {
          "minimum": 0,
          "type": "integer"
        }
      },
      "required": [
        "ticket",
        "target",
        "source",
        "args",
        "settled"
      ],
      "type": "object"
    },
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
  "properties": {
    "calls": {
      "items": {
        "$ref": "#/$defs/app_call"
      },
      "type": "array"
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "outstanding": {
      "items": {
        "$ref": "#/$defs/released_request"
      },
      "type": "array"
    }
  },
  "required": [
    "checkpoint",
    "outstanding",
    "calls"
  ],
  "type": "object"
}
```

## `answer`

```text
exact answer: Answer one outstanding request with a response file or a failure.

Usage: exact answer [host] <ticket> [--body <path>] [--status <integer>] [--failed <string>]

Delivers the response file (HTTP 200 by default) or a failure to the named ticket.
Reports settlement, including any reply or commit refusal.

Hosts: web, ios; or none, for the session's engine.
Target: <ticket>, required. The request's ticket, from `exact requests`.
Arguments:
  --body <path>  optional. The response's body.
  --status <integer>  optional. The response's status.
  --failed <string>  optional. Why the request failed.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.conflicting-arguments, session.refused, session.stale-generation, and the parser's.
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
  "description": "The delivered reply and the work it released and cancelled.",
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
    "commit": {
      "additionalProperties": false,
      "description": "A spent reply was refused as invalid or its commit was refused.",
      "properties": {
        "cause": {
          "type": "string"
        },
        "verdict": {
          "enum": [
            "CommitRefused",
            "ReplyRefused"
          ],
          "type": "string"
        }
      },
      "required": [
        "verdict"
      ],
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
  "required": [
    "checkpoint",
    "url",
    "released",
    "cancelled"
  ],
  "type": "object"
}
```

## `record`

```text
exact record: Print what turns did, from the session's record.

Usage: exact record [checkpoint] [--since]

The last turn, the turn a checkpoint ends at, or with `--since` each turn
after it (or every turn): input, handler, writes, requests, commit, URL and
revisions. Moves no checkpoint.

Hosts: the session's engine.
Target: <checkpoint>, optional. The checkpoint whose turn to print.
Flags:
  --since  Print every turn after the checkpoint.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.unknown-checkpoint, and the parser's.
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
    "session": {
      "description": "The session's name, which qualifies its tickets.",
      "type": "string"
    },
    "text": {
      "description": "The turns as lines, as printed.",
      "type": "string"
    },
    "turns": {
      "items": {
        "description": "One turn: input, handler, writes, issued, cancelled, completed, commit, url, revisions.",
        "type": "object"
      },
      "type": "array"
    }
  },
  "required": [
    "checkpoint",
    "session",
    "text",
    "turns"
  ],
  "type": "object"
}
```

## `why`

```text
exact why: Explain a request, state, node, style or build target from its record.

Usage: exact why [host] <subject> [<property>]

Read the causal record or a node’s style origin chain. `<host>/publication` reads a session build's key, source ranges and step reuse. `macos/publication` explains the last dev host build. `./output` or an absolute path reads a standalone receipt. Reads leave publications and checkpoints unchanged.

Hosts: web, ios; or none, for the session's engine.
Target: <subject>, required. A ticket, state path, test id, `node <n>`, `<host>/publication` or `./output`.
Arguments:
  <property>  optional. A style property to explain on this node.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.why-unanswered, and the parser's.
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
    "session": {
      "type": "string"
    },
    "subject": {
      "type": "string"
    },
    "text": {
      "description": "The answer as lines, as printed.",
      "type": "string"
    },
    "why": {
      "description": "`request`, `state`, `node`, `absent`, `style` or `build`, with its causal record.",
      "properties": {
        "absent": {
          "properties": {
            "declarations": {
              "items": {
                "properties": {
                  "caller": {
                    "additionalProperties": false,
                    "description": "The caller's authored byte range in its public source file.",
                    "properties": {
                      "end": {
                        "minimum": 0,
                        "type": "integer"
                      },
                      "file": {
                        "type": "string"
                      },
                      "start": {
                        "minimum": 0,
                        "type": "integer"
                      }
                    },
                    "required": [
                      "file",
                      "start",
                      "end"
                    ],
                    "type": "object"
                  },
                  "use_id": {
                    "minimum": 0,
                    "type": "integer"
                  }
                },
                "type": "object"
              },
              "type": "array"
            }
          },
          "type": "object"
        }
      },
      "type": "object"
    }
  },
  "required": [
    "subject",
    "text",
    "why"
  ],
  "type": "object"
}
```

## `checkpoint`

```text
exact checkpoint: Read the session checkpoint.

Usage: exact checkpoint

Read the journal position without moving it.

Hosts: none; it takes no host.
Target: none.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "checkpoint": {
      "type": "string"
    }
  },
  "required": [
    "checkpoint"
  ],
  "type": "object"
}
```

## `reopen`

```text
exact reopen: Reopen a checkpoint: a fresh engine replayed to it.

Usage: exact reopen [host] <checkpoint>

Builds the app's engine again and replays the session's journal to the
checkpoint. It stands only if the replay gives the same turn records; the
session then continues from there.

Hosts: web, ios; or none, for the session's engine.
Target: <checkpoint>, required. A checkpoint id, from any session verb's result.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.unknown-checkpoint, session.not-reproduced, and the parser's.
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
    "text_verified": {
      "description": "Whether scoped replay verified any recorded text at this checkpoint.",
      "type": "boolean"
    },
    "url": {
      "type": "string"
    }
  },
  "required": [
    "checkpoint",
    "url"
  ],
  "type": "object"
}
```

## `leases`

```text
exact leases: List machine leases across sessions and worktrees.

Usage: exact leases

Read every resource, holder session and app, taken time, expiry and holder liveness. A dead holder stays visible until the next claim reclaims its lease.

Hosts: none; it takes no host.
Target: none.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "leases": {
      "items": {
        "type": "object"
      },
      "type": "array"
    }
  },
  "required": [
    "leases"
  ],
  "type": "object"
}
```

## `handles`

```text
exact handles: List this session's long work and its verdicts.

Usage: exact handles

List handles with kind, host, URL, start time, state, named stage and stage elapsed time. Finished handles retain the blocking operation's result or refusal. Reading moves no checkpoint.

Hosts: none; it takes no host.
Target: none.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "checkpoint": {
      "type": "string"
    },
    "handles": {
      "items": {
        "type": "object"
      },
      "type": "array"
    }
  },
  "required": [
    "checkpoint",
    "handles"
  ],
  "type": "object"
}
```
