---
title: "チェック、フォーマット、修正"
description: "Contract ファイルとホスト適合性（host admission）のチェック、Contract ファイルのフォーマット、および診断（diagnostic）レコードに基づく自動修正の適用を行います。"
---
## `check`

```text
exact check: Check Contract files and host admission or emit editor grammars.

Usage: exact check [host] [path] [--stdin-as <string>] [--stdin] [--overlays-stdin] [--grammar-textmate] [--grammar-treesitter]

Checks a Contract entry (default `app.contract`) and its imports. Reports parse,
type, analysis, assertion and lowering diagnostics with `exact fix` edits.
A named host checks target admission. Without a host, `--strict` checks preview
session admission. Both run without Cargo or a platform SDK (LLP 1258.003 D4.2).
For one editor buffer, use `--stdin` with optional `--stdin-as <path>`.

Hosts: web, ios, macos, android, linux; optional (with none, checks Contract and skips target admission).
Target: <path>, optional. Contract file to check (default app.contract).
Arguments:
  --stdin-as <string>  optional. Virtual path for resolving relative `use` imports with `--stdin`.
Flags:
  --stdin               Read the root Contract file from stdin.
  --overlays-stdin      For web, read unsaved Contract buffers as JSON from stdin.
  --grammar-textmate    Emit the P15 table-generated TextMate grammar JSON.
  --grammar-treesitter  Emit the P15 table-generated Tree-sitter grammar.js.
Global flags: --json, --strict, --help.
Side effects: none.
Progress: none. Cancellation: instant.
Refusals: check.finding, check.warning, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "errors": {
      "minimum": 0,
      "type": "integer"
    },
    "file": {
      "type": [
        "string",
        "null"
      ]
    },
    "grammar": {},
    "holes": {
      "type": "array"
    },
    "ok": {
      "type": "boolean"
    }
  },
  "required": [
    "file",
    "ok",
    "errors",
    "holes",
    "grammar"
  ],
  "type": "object"
}
```

## `fmt`

```text
exact fmt: Format a Contract source file without changing literal spelling.

Usage: exact fmt [path] [--canonical] [--check] [--stdout]

Formats a Contract source file (default `app.contract`) using the compiler's
source-preserving formatter (LLP 1209.009 D3, LLP 1223.003 D2). Pass `--canonical`
to normalize into canonical Contract Slate v1 syntax, `--check` to exit nonzero
with `fmt.unformatted` if formatting would change the file, or `--stdout` to
return formatted text.

Hosts: none; it takes no host.
Target: <path>, optional. Contract file to format (default app.contract).
Flags:
  --canonical  Normalize into canonical Contract Slate v1 syntax.
  --check      Check formatting without writing files.
  --stdout     Return formatted source in the result without writing.
Global flags: --json, --strict, --help.
Side effects: writes-files.
Progress: none. Cancellation: per-file.
Refusals: fmt.unformatted, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "changed": {
      "type": "boolean"
    },
    "file": {
      "type": "string"
    },
    "formatted": {
      "type": [
        "string",
        "null"
      ]
    }
  },
  "required": [
    "file",
    "changed",
    "formatted"
  ],
  "type": "object"
}
```

## `fix`

```text
exact fix: Apply the machine-applicable fixes in a file of records.

Usage: exact fix <records> [--dry-run]

Reads a result envelope (any `exact <verb> --json`) or a JSON array of
diagnostic records, and applies every machine-applicable edit, consequences'
included. Each file is decided on its own: replaced atomically with all its
edits, or left as it was. Every edit is listed with its outcome and reason.
Command fixes are not run; they are next commands, with their applicability.

Hosts: none; it takes no host.
Target: <records>, required. The file of records, or of an envelope, to apply (`-` reads stdin).
Flags:
  --dry-run  Rehearse every step but the rename; change no file.
Global flags: --json, --strict, --help.
Side effects: writes-files.
Progress: none. Cancellation: per-file.
Refusals: fix.records-malformed, fix.io-failed, fix.stale-revision, fix.edit-invalid, fix.not-machine-applicable, fix.unrepaired, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "$defs": {
    "fix_outcome": {
      "enum": [
        "applied",
        "would-apply",
        "skipped",
        "failed"
      ]
    },
    "fix_reason": {
      "anyOf": [
        {
          "type": "null"
        },
        {
          "additionalProperties": false,
          "properties": {
            "detail": {
              "type": "string"
            },
            "id": {
              "type": "string"
            }
          },
          "required": [
            "id",
            "detail"
          ],
          "type": "object"
        }
      ],
      "description": "Why it was skipped or failed; null when applied or it would be."
    }
  },
  "additionalProperties": false,
  "description": "`exact fix` lists every edit of every record, consequences included, as one item with one outcome: applied, would-apply, skipped or failed, with a reason that names a diagnostic id. An edit that is not machine-applicable is skipped. Each file is decided on its own, all its edits or none: one that is not a regular file (a directory, FIFO, socket, device, or nothing) is skipped without being opened, as is one with a second hard link (Unix only: on Windows the standard library does not give the count, and there is no check); one whose content is not the revision its edits name is skipped as stale; one whose edits do not fit or overlap is skipped. Otherwise the new content is written into a copy of the file, which keeps its mode (and on macOS its ACLs and extended attributes; the owner only when the process may set it), checked, and renamed over it: interrupted, the file is wholly old or wholly new. An I/O error fails the file and leaves it as it was. A dry run rehearses every step but the rename. The verdict is findings when any item is skipped or failed, or when an error record is left that no applied edit repairs.",
  "properties": {
    "counts": {
      "additionalProperties": false,
      "description": "How many items had each outcome.",
      "properties": {
        "applied": {
          "minimum": 0,
          "type": "integer"
        },
        "failed": {
          "minimum": 0,
          "type": "integer"
        },
        "skipped": {
          "minimum": 0,
          "type": "integer"
        },
        "would_apply": {
          "minimum": 0,
          "type": "integer"
        }
      },
      "required": [
        "applied",
        "would_apply",
        "skipped",
        "failed"
      ],
      "type": "object"
    },
    "dry_run": {
      "type": "boolean"
    },
    "files": {
      "description": "The items grouped by file and outcome, in order of first appearance: a file has two rows only when it holds edits that need a reader beside machine-applicable ones.",
      "items": {
        "additionalProperties": false,
        "properties": {
          "items": {
            "description": "How many items it groups.",
            "minimum": 1,
            "type": "integer"
          },
          "outcome": {
            "$ref": "#/$defs/fix_outcome"
          },
          "path": {
            "description": "The first spelling of the file among its items.",
            "type": "string"
          },
          "reason": {
            "$ref": "#/$defs/fix_reason"
          }
        },
        "required": [
          "path",
          "outcome",
          "reason",
          "items"
        ],
        "type": "object"
      },
      "type": "array"
    },
    "items": {
      "description": "One per edit of every record, consequences included: records depth first, in file order.",
      "items": {
        "additionalProperties": false,
        "properties": {
          "file": {
            "description": "The path as the edit writes it.",
            "type": "string"
          },
          "fix": {
            "description": "The fix's title.",
            "type": "string"
          },
          "outcome": {
            "$ref": "#/$defs/fix_outcome"
          },
          "reason": {
            "$ref": "#/$defs/fix_reason"
          },
          "record": {
            "description": "The id of the record whose fix it is.",
            "type": "string"
          }
        },
        "required": [
          "record",
          "fix",
          "file",
          "outcome",
          "reason"
        ],
        "type": "object"
      },
      "type": "array"
    }
  },
  "required": [
    "dry_run",
    "items",
    "files",
    "counts"
  ],
  "type": "object"
}
```
