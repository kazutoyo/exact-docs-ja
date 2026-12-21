---
title: "ヘルプとフィードバック"
description: "ヘルプ・バージョン・操作一覧の表示、診断（diagnostic）ID の解説、パスを統括する設計ドキュメントの一覧表示、オーサリングフィードバックの送信を行います。"
---
## `help`

```text
exact help: Print help for exact or for one verb.

Usage: exact help [verb]

Without a target, lists every verb with its summary, the hosts and the global
flags. With a verb, prints its usage, hosts, target, flags, effects and
refusals. `exact <verb> --help` is the same.

Hosts: none; it takes no host.
Target: <verb>, optional. The verb to describe.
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
    "text": {
      "description": "The help page.",
      "type": "string"
    },
    "verb": {
      "description": "The verb described, or null for the list.",
      "type": [
        "string",
        "null"
      ]
    }
  },
  "required": [
    "verb",
    "text"
  ],
  "type": "object"
}
```

## `version`

```text
exact version: Print exact's version.

Usage: exact version

Prints the version of exact and of the envelope it returns, and how many verbs
and diagnostic ids it holds.

Hosts: none; it takes no host.
Target: none.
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
    "diagnostics": {
      "description": "The number of diagnostic ids.",
      "type": "integer"
    },
    "envelope": {
      "description": "The version of the envelope's shape.",
      "type": "integer"
    },
    "tool": {
      "const": "exact"
    },
    "verbs": {
      "type": "integer"
    },
    "version": {
      "type": "string"
    }
  },
  "required": [
    "tool",
    "version",
    "envelope",
    "verbs",
    "diagnostics"
  ],
  "type": "object"
}
```

## `ops`

```text
exact ops: Print the operation table and each operation's schemas.

Usage: exact ops [verb]

Prints every row of the operation table, or one verb's: its hosts, target,
flags, side effects, progress, cancellation and refusals, with the JSON schema
of its input and of the envelope it returns. With --json, the schemas are data
for a tool to read.

Hosts: none; it takes no host.
Target: <verb>, optional. Print only this verb's row.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "$defs": {
    "flag": {
      "additionalProperties": false,
      "properties": {
        "help": {
          "type": "string"
        },
        "name": {
          "type": "string"
        }
      },
      "required": [
        "name",
        "help"
      ],
      "type": "object"
    }
  },
  "additionalProperties": false,
  "properties": {
    "budget": {
      "additionalProperties": false,
      "properties": {
        "help_bytes": {
          "type": "integer"
        },
        "verbs": {
          "type": "integer"
        }
      },
      "required": [
        "verbs",
        "help_bytes"
      ],
      "type": "object"
    },
    "flags": {
      "items": {
        "$ref": "#/$defs/flag"
      },
      "type": "array"
    },
    "hosts": {
      "items": {
        "type": "string"
      },
      "type": "array"
    },
    "operations": {
      "items": {
        "additionalProperties": false,
        "properties": {
          "args": {
            "items": {
              "additionalProperties": false,
              "properties": {
                "help": {
                  "type": "string"
                },
                "name": {
                  "type": "string"
                },
                "required": {
                  "type": "boolean"
                },
                "type": {
                  "enum": [
                    "string",
                    "path",
                    "integer"
                  ]
                }
              },
              "required": [
                "name",
                "type",
                "required",
                "help"
              ],
              "type": "object"
            },
            "type": "array"
          },
          "cancellation": {
            "enum": [
              "instant",
              "per-file"
            ]
          },
          "description": {
            "type": "string"
          },
          "engine": {
            "description": "With no host, it acts on the session's own engine.",
            "type": "boolean"
          },
          "flags": {
            "items": {
              "$ref": "#/$defs/flag"
            },
            "type": "array"
          },
          "hosts": {
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "input_schema": {
            "type": "object"
          },
          "output_schema": {
            "type": "object"
          },
          "progress": {
            "enum": [
              "none",
              "events"
            ]
          },
          "refusals": {
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "side_effects": {
            "items": {
              "enum": [
                "writes-files",
                "network",
                "spawns",
                "device"
              ]
            },
            "type": "array"
          },
          "summary": {
            "type": "string"
          },
          "target": {
            "anyOf": [
              {
                "type": "null"
              },
              {
                "additionalProperties": false,
                "properties": {
                  "help": {
                    "type": "string"
                  },
                  "name": {
                    "type": "string"
                  },
                  "required": {
                    "type": "boolean"
                  }
                },
                "required": [
                  "name",
                  "required",
                  "help"
                ],
                "type": "object"
              }
            ]
          },
          "verb": {
            "type": "string"
          }
        },
        "required": [
          "verb",
          "summary",
          "description",
          "hosts",
          "engine",
          "target",
          "flags",
          "args",
          "side_effects",
          "progress",
          "cancellation",
          "refusals",
          "input_schema",
          "output_schema"
        ],
        "type": "object"
      },
      "type": "array"
    },
    "refusals": {
      "items": {
        "type": "string"
      },
      "type": "array"
    }
  },
  "required": [
    "hosts",
    "flags",
    "refusals",
    "budget",
    "operations"
  ],
  "type": "object"
}
```

## `explain`

```text
exact explain: Explain a diagnostic id, with a failing and a repaired example.

Usage: exact explain [id]

Without a target, lists every diagnostic id with its class and title. With an
id, prints its rule, the failing input of its fixture, the record that input
produces and, when the record has a machine-applicable fix, the repaired
input.

Hosts: none; it takes no host.
Target: <id>, optional. A diagnostic id, such as cli.unknown-verb.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: explain.unknown-id, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "$defs": {
    "files": {
      "items": {
        "additionalProperties": false,
        "properties": {
          "path": {
            "type": "string"
          },
          "text": {
            "type": "string"
          }
        },
        "required": [
          "path",
          "text"
        ],
        "type": "object"
      },
      "type": "array"
    }
  },
  "additionalProperties": false,
  "properties": {
    "entries": {
      "items": {
        "additionalProperties": false,
        "properties": {
          "class": {
            "enum": [
              "finding",
              "usage",
              "environment",
              "internal"
            ]
          },
          "failing": {
            "$ref": "#/$defs/files"
          },
          "id": {
            "type": "string"
          },
          "layer": {
            "type": "string"
          },
          "record": {
            "$ref": "#/$defs/record"
          },
          "repaired": {
            "anyOf": [
              {
                "type": "null"
              },
              {
                "$ref": "#/$defs/files"
              }
            ]
          },
          "rule": {
            "type": "string"
          },
          "severity": {
            "enum": [
              "error",
              "warning"
            ]
          },
          "title": {
            "type": "string"
          }
        },
        "required": [
          "id",
          "layer",
          "class",
          "severity",
          "title"
        ],
        "type": "object"
      },
      "type": "array"
    }
  },
  "required": [
    "entries"
  ],
  "type": "object"
}
```

## `governs`

```text
exact governs: Print the LLPs, properties, decisions and checks that govern a path.

Usage: exact governs <path>

The LLPs whose `**Governs:**` line covers the path, nearest first, with their
properties; the LLPs cited under it; the commands that judge it; its owner. A
path nothing governs is a finding.

Hosts: none; it takes no host.
Target: <path>, required. A file or directory, read from the current directory.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: governs.ungoverned, governs.unknown-llp, governs.malformed, governs.no-record, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "checks": {
      "items": {
        "additionalProperties": false,
        "properties": {
          "command": {
            "type": "string"
          },
          "gate": {
            "description": "Whether it runs in the 30 s gate; null when nothing records it.",
            "type": [
              "boolean",
              "null"
            ]
          },
          "judges": {
            "description": "Property ids, and copy records as `copied/<file>:<path>`.",
            "items": {
              "type": "string"
            },
            "type": "array"
          }
        },
        "required": [
          "command",
          "gate",
          "judges"
        ],
        "type": "object"
      },
      "type": "array"
    },
    "decisions": {
      "description": "Each LLP cited in the files under the path, in number order. A number with no document is a finding instead.",
      "items": {
        "additionalProperties": false,
        "properties": {
          "number": {
            "type": "string"
          },
          "sections": {
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "sites": {
            "minimum": 1,
            "type": "integer"
          },
          "status": {
            "enum": [
              "full",
              "stub"
            ]
          },
          "title": {
            "type": "string"
          }
        },
        "required": [
          "number",
          "title",
          "status",
          "sites",
          "sections"
        ],
        "type": "object"
      },
      "type": "array"
    },
    "documents": {
      "description": "The LLPs that govern it, nearest first: scope `path` (a pattern covers it, the most specific first), then `within` (a pattern lies inside it).",
      "items": {
        "additionalProperties": false,
        "properties": {
          "file": {
            "type": "string"
          },
          "number": {
            "type": "string"
          },
          "patterns": {
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "properties": {
            "items": {
              "additionalProperties": false,
              "properties": {
                "check": {
                  "description": "Null only while unmeasured.",
                  "type": [
                    "string",
                    "null"
                  ]
                },
                "id": {
                  "type": "string"
                },
                "statement": {
                  "type": "string"
                },
                "status": {
                  "enum": [
                    "holds",
                    "fails",
                    "unmeasured"
                  ]
                }
              },
              "required": [
                "id",
                "statement",
                "check",
                "status"
              ],
              "type": "object"
            },
            "type": "array"
          },
          "scope": {
            "enum": [
              "path",
              "within"
            ]
          },
          "stated": {
            "description": "Its `**Status:**` line.",
            "type": "string"
          },
          "status": {
            "enum": [
              "full",
              "stub"
            ]
          },
          "superseded_by": {
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "supersedes": {
            "items": {
              "type": "string"
            },
            "type": "array"
          },
          "title": {
            "type": "string"
          }
        },
        "required": [
          "number",
          "title",
          "file",
          "status",
          "stated",
          "scope",
          "patterns",
          "supersedes",
          "superseded_by",
          "properties"
        ],
        "type": "object"
      },
      "type": "array"
    },
    "files_from": {
      "description": "`git`: the files git tracks and the untracked files it does not ignore; `walk`: a walk, where git does not answer for the root.",
      "enum": [
        "git",
        "walk"
      ]
    },
    "files_read": {
      "description": "The files under the path read for citations.",
      "minimum": 0,
      "type": "integer"
    },
    "kind": {
      "enum": [
        "file",
        "directory",
        "absent"
      ]
    },
    "owner": {
      "description": "`map` is `absent` with no owners.toml, `malformed` when it cannot be read or does not parse, else `owners.toml` with the most specific entry covering the path (null for none).",
      "properties": {
        "entry": {
          "type": [
            "object",
            "null"
          ]
        },
        "map": {
          "enum": [
            "absent",
            "malformed",
            "owners.toml"
          ]
        }
      },
      "required": [
        "map"
      ],
      "type": "object"
    },
    "path": {
      "description": "From the repository's root, with no trailing slash; empty for the root.",
      "type": "string"
    }
  },
  "required": [
    "path",
    "kind",
    "files_read",
    "files_from",
    "documents",
    "decisions",
    "checks",
    "owner"
  ],
  "type": "object"
}
```

## `feedback`

```text
exact feedback: Capture, audit, stage, and submit Authoring Diaries v2 feedback.

Usage: exact feedback [action] [--kind <string>] [--area <string>] [--capability <string>] [--status <string>] [--code <string>] [--seam <string>] [--for <string>] [--cost-min <integer>] [--expected <string>] [--observed <string>] [--workaround <string>] [--detail <string>] [--summary <string>] [--receipt <string>] [--reason <string>] [--label <string>] [--staged <string>] [--repro-url <string>] [--repro-input <string>] [--agent <string>] [--endpoint <string>] [--id <string>] [--surface] [--include-surface] [--yes]

Record feedback locally and preview it before sending (LLP 1172.025 A10).
Actions: status, begin, note, need, checkpoint, ack, audit, preview, stage,
send, delete, ask, local, always, never, allow-source-disclosure,
disallow-source-disclosure, cohort, reset-id, clear.

`send` submits without asking. In this project, `ask` confirms each send;
`local` and `never` refuse it. If the secret scan flags a diary, confirm it
in a terminal.

Hosts: none; it takes no host.
Target: <action>, optional. Feedback subcommand (defaults to `status`).
Arguments:
  --kind <string>  optional. Note kind: workaround | rough | win.
  --area <string>  optional. Feature area or checkpoint stage.
  --capability <string>  optional. Needed capability name.
  --status <string>  optional. Status: provided|by-hand|missing or smooth|rough.
  --code <string>  optional. Documented diagnostic code.
  --seam <string>  optional. Cross-product seam: snapback6 | exact3 | ibex3.
  --for <string>  optional. Blocking audit receipt id this note explains.
  --cost-min <integer>  optional. Time cost in minutes.
  --expected <string>  optional. What you expected.
  --observed <string>  optional. What happened.
  --workaround <string>  optional. What you did instead.
  --detail <string>  optional. Optional multi-line narrative detail.
  --summary <string>  optional. One factual summary line.
  --receipt <string>  optional. Command id to attach to a note, or receipt id to acknowledge.
  --reason <string>  optional. Factual reason for acknowledgement.
  --label <string>  optional. Cohort project label.
  --staged <string>  optional. Staged session id to send.
  --repro-url <string>  optional. HTTPS fixture URL for this note or submission.
  --repro-input <string>  optional. Sample input for this note, up to 4096 bytes. Redacted like detail.
  --agent <string>  optional. Caller label (e.g. agent, human, ci).
  --endpoint <string>  optional. Override collector endpoint URL.
  --id <string>  optional. Diary id for delete.
Flags:
  --surface          Attach compiler-emitted identifier-free Tier 2 structural summary.
  --include-surface  With `always`, allow unattended Tier 2 structural summary.
  --yes              Accepted for scripts. Does not override `ask` or the secret scan.
Global flags: --json, --strict, --help.
Side effects: writes-files, network.
Progress: none. Cancellation: per-file.
Refusals: feedback.audit-incomplete, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "action": {
      "type": "string"
    },
    "data": {},
    "ok": {
      "type": "boolean"
    }
  },
  "required": [
    "action",
    "ok",
    "data"
  ],
  "type": "object"
}
```
