---
title: "Studio シナリオ"
description: "Studio シナリオの宣言、ライブ化、入力やトークン編集の送信、古くなったプレビューの更新、およびボードの JSON 読み取りを行います。"
---
## `studio declare`

```text
exact studio declare: Declare scenarios from a JSON file without launching them.

Usage: exact studio declare <scenarios> [--live <integer>] [--refreshes <integer>]

Declare scenarios from a JSON file without launching them.

Hosts: none; it takes no host.
Target: <scenarios>, required. Scenarios.
Arguments:
  --live <integer>  optional. Live.
  --refreshes <integer>  optional. Refreshes.
Global flags: --json, --strict, --help.
Side effects: writes-files, spawns.
Progress: none. Cancellation: per-file.
Refusals: session.no-app, session.not-running, session.conflicting-arguments, studio.unknown, studio.declared, studio.no-host, studio.live-bound, studio.not-reproduced, studio.edit, and the parser's.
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
    "said": {
      "type": "object"
    }
  },
  "required": [
    "checkpoint",
    "said"
  ],
  "type": "object"
}
```

## `studio select`

```text
exact studio select: Make a declared scenario live.

Usage: exact studio select <scenario>

Make a declared scenario live.

Hosts: none; it takes no host.
Target: <scenario>, required. Scenario.
Global flags: --json, --strict, --help.
Side effects: writes-files, spawns.
Progress: none. Cancellation: per-file.
Refusals: session.no-app, session.not-running, session.conflicting-arguments, studio.unknown, studio.declared, studio.no-host, studio.live-bound, studio.not-reproduced, studio.edit, and the parser's.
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
    "said": {
      "type": "object"
    }
  },
  "required": [
    "checkpoint",
    "said"
  ],
  "type": "object"
}
```

## `studio deselect`

```text
exact studio deselect: Close a live scenario and keep its preview.

Usage: exact studio deselect <scenario>

Close a live scenario and keep its preview.

Hosts: none; it takes no host.
Target: <scenario>, required. Scenario.
Global flags: --json, --strict, --help.
Side effects: writes-files, spawns.
Progress: none. Cancellation: per-file.
Refusals: session.no-app, session.not-running, session.conflicting-arguments, studio.unknown, studio.declared, studio.no-host, studio.live-bound, studio.not-reproduced, studio.edit, and the parser's.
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
    "said": {
      "type": "object"
    }
  },
  "required": [
    "checkpoint",
    "said"
  ],
  "type": "object"
}
```

## `studio input`

```text
exact studio input: Send an input to a live scenario, selecting it first.

Usage: exact studio input <scenario> <input> [<id>] [--text <string>]

Send an input to a live scenario, selecting it first.

Hosts: none; it takes no host.
Target: <scenario>, required. Scenario.
Arguments:
  <input>  required. Input.
  <id>  optional. Id.
  --text <string>  optional. Text.
Global flags: --json, --strict, --help.
Side effects: writes-files, spawns.
Progress: none. Cancellation: per-file.
Refusals: session.no-app, session.not-running, session.conflicting-arguments, studio.unknown, studio.declared, studio.no-host, studio.live-bound, studio.not-reproduced, studio.edit, and the parser's.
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
    "said": {
      "type": "object"
    }
  },
  "required": [
    "checkpoint",
    "said"
  ],
  "type": "object"
}
```

## `studio edit`

```text
exact studio edit: Check one token edit and send it to every live copy.

Usage: exact studio edit <token> <value>

Check one token edit and send it to every live copy.

Hosts: none; it takes no host.
Target: <token>, required. Token.
Arguments:
  <value>  required. Value.
Global flags: --json, --strict, --help.
Side effects: writes-files, spawns.
Progress: none. Cancellation: per-file.
Refusals: session.no-app, session.not-running, session.conflicting-arguments, studio.unknown, studio.declared, studio.no-host, studio.live-bound, studio.not-reproduced, studio.edit, and the parser's.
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
    "said": {
      "type": "object"
    }
  },
  "required": [
    "checkpoint",
    "said"
  ],
  "type": "object"
}
```

## `studio tick`

```text
exact studio tick: Finish and start stale previews within the refresh bound.

Usage: exact studio tick [--wait <integer>]

Finish and start stale previews within the refresh bound.

Hosts: none; it takes no host.
Target: none.
Arguments:
  --wait <integer>  optional. Wait.
Global flags: --json, --strict, --help.
Side effects: writes-files, spawns.
Progress: none. Cancellation: per-file.
Refusals: session.no-app, session.not-running, session.conflicting-arguments, studio.unknown, studio.declared, studio.no-host, studio.live-bound, studio.not-reproduced, studio.edit, and the parser's.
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
    "said": {
      "type": "object"
    }
  },
  "required": [
    "checkpoint",
    "said"
  ],
  "type": "object"
}
```

## `studio show`

```text
exact studio show: Read the board as the Studio interface JSON.

Usage: exact studio show

Read the board as the Studio interface JSON.

Hosts: none; it takes no host.
Target: none.
Global flags: --json, --strict, --help.
Side effects: writes-files, spawns.
Progress: none. Cancellation: per-file.
Refusals: session.no-app, session.not-running, session.conflicting-arguments, studio.unknown, studio.declared, studio.no-host, studio.live-bound, studio.not-reproduced, studio.edit, and the parser's.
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
    "said": {
      "type": "object"
    }
  },
  "required": [
    "checkpoint",
    "said"
  ],
  "type": "object"
}
```
