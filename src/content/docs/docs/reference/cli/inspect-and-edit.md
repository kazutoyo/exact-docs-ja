---
title: "検査と編集"
description: "ノードの選択、ソースへのトレース、スタイルとトークンの読み取り、Forma トークンまたはスタイルリテラルの設定、および直前のソース編集の取り消しを行います。"
---
## `select`

```text
exact select: Select a mounted node in the development session.

Usage: exact select [host] [test-id-or-node] [--point <string>]

Give a test id, a current node number as "node <n>", or --point x,y in web viewport
pixels. A missing or ambiguous target is refused. The answer carries the node,
authored range, source revision and presented revision.

Hosts: web; or none, for the session's engine.
Target: <test-id-or-node>, optional. The mounted node's test id or node number.
Arguments:
  --point <string>  optional. Web viewport coordinates x,y in CSS pixels.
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
      "type": "string"
    },
    "selection": {
      "additionalProperties": false,
      "properties": {
        "node": {
          "additionalProperties": false,
          "properties": {
            "keys": {
              "items": {
                "type": "string"
              },
              "type": "array"
            },
            "node": {
              "minimum": 0,
              "type": "integer"
            },
            "site": {
              "minimum": 0,
              "type": "integer"
            },
            "test_id": {
              "type": [
                "string",
                "null"
              ]
            },
            "use_id": {
              "description": "The compiled caller of a shared declaration.",
              "minimum": 0,
              "type": "integer"
            }
          },
          "required": [
            "site",
            "keys",
            "node",
            "test_id"
          ],
          "type": "object"
        },
        "place": {
          "additionalProperties": false,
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
        "presented_revision": {
          "minimum": 0,
          "type": "integer"
        },
        "source_revision": {
          "type": "string"
        }
      },
      "required": [
        "node",
        "place",
        "source_revision",
        "presented_revision"
      ],
      "type": "object"
    }
  },
  "required": [
    "checkpoint",
    "selection"
  ],
  "type": "object"
}
```

## `deselect`

```text
exact deselect: Clear the development session's selection.

Usage: exact deselect [host]

Clear the working selection on this host.

Hosts: web; or none, for the session's engine.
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
  "additionalProperties": false,
  "properties": {
    "checkpoint": {
      "type": "string"
    },
    "selection": {
      "additionalProperties": false,
      "properties": {
        "reason": {
          "const": "unselected"
        }
      },
      "required": [
        "reason"
      ],
      "type": "object"
    }
  },
  "required": [
    "checkpoint",
    "selection"
  ],
  "type": "object"
}
```

## `provenance`

```text
exact provenance: Look up the compiler nodes at a source place or test id.

Usage: exact provenance [host] [place-or-test-id]

A file:line:col answers the smallest declarations containing the position,
including every copy expanded at the same source range. A rendered test id answers
the plan node that produced it. Repeated instances of one plan node share its number.
A place producing nothing is refused as session.no-target. With no target, read the selected declaration.

Hosts: web, ios; or none, for the session's engine.
Target: <place-or-test-id>, optional. A file:line:col or test id.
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
      "type": "string"
    },
    "nodes": {
      "items": {
        "additionalProperties": false,
        "properties": {
          "node": {
            "type": "integer"
          },
          "place": {
            "additionalProperties": false,
            "properties": {
              "col": {
                "type": "integer"
              },
              "end": {
                "type": "integer"
              },
              "end_col": {
                "type": "integer"
              },
              "end_line": {
                "type": "integer"
              },
              "file": {
                "type": "string"
              },
              "line": {
                "type": "integer"
              },
              "start": {
                "type": "integer"
              }
            },
            "required": [
              "file",
              "start",
              "end",
              "line",
              "col",
              "end_line",
              "end_col"
            ],
            "type": "object"
          }
        },
        "required": [
          "node",
          "place"
        ],
        "type": "object"
      },
      "type": "array"
    },
    "subject": {
      "type": "string"
    }
  },
  "required": [
    "checkpoint",
    "subject",
    "nodes"
  ],
  "type": "object"
}
```

## `lookup`

```text
exact lookup: List the nodes on screen a source place's declaration made.

Usage: exact lookup [host] <place>

The inverse of inspect. A place selects declarations as provenance does; each
node presented now that they made is listed with its plan site and row keys.
A place that is no declaration is refused; one with no node mounted answers none.
On the web, reopen after changing the source before looking up a place.

Hosts: web, ios; or none, for the session's engine.
Target: <place>, required. A file:line:col or file:line.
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
      "type": "string"
    },
    "declaration": {
      "description": "The declaration's file, byte range, and line and column at both ends.",
      "type": "object"
    },
    "nodes": {
      "items": {
        "additionalProperties": false,
        "properties": {
          "keys": {
            "description": "Row keys, outermost first; null where the host carries none.",
            "items": {
              "type": "string"
            },
            "type": [
              "array",
              "null"
            ]
          },
          "node": {
            "description": "The engine's node number; null on the web.",
            "type": [
              "integer",
              "null"
            ]
          },
          "site": {
            "type": "integer"
          },
          "test_id": {
            "type": [
              "string",
              "null"
            ]
          },
          "use_id": {
            "description": "The compiled component use that mounted the node, when present.",
            "type": "integer"
          }
        },
        "required": [
          "site",
          "keys",
          "node",
          "test_id"
        ],
        "type": "object"
      },
      "type": "array"
    },
    "sites": {
      "description": "The plan sites the declaration made.",
      "items": {
        "type": "integer"
      },
      "type": "array"
    },
    "subject": {
      "type": "string"
    }
  },
  "required": [
    "checkpoint",
    "subject",
    "declaration",
    "sites",
    "nodes"
  ],
  "type": "object"
}
```

## `inspect`

```text
exact inspect: Print where a node was declared and the tokens its style read.

Usage: exact inspect [host] [test-id]

The declaring component, its inlined calls from inner to outer, the use site
of a shared instance, and the style tokens the node reads. The text_color and row_gap observations include the
presented value and origin. Omit the target to inspect the held selection.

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
    "chain": {
      "description": "Inlined calls from the node outwards, ending at the enclosing shared definition or app.",
      "items": {
        "additionalProperties": false,
        "properties": {
          "col": {
            "type": "integer"
          },
          "component": {
            "type": "string"
          },
          "end_col": {
            "type": "integer"
          },
          "file": {
            "type": "string"
          },
          "line": {
            "type": "integer"
          }
        },
        "required": [
          "component",
          "file",
          "line",
          "col",
          "end_col"
        ],
        "type": "object"
      },
      "type": "array"
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "component": {
      "description": "The component that declares the node.",
      "type": "string"
    },
    "file": {
      "type": "string"
    },
    "instance": {
      "additionalProperties": false,
      "description": "Where the inspected instance of a compiled component is used.",
      "properties": {
        "col": {
          "type": "integer"
        },
        "end": {
          "type": "integer"
        },
        "end_col": {
          "type": "integer"
        },
        "end_line": {
          "type": "integer"
        },
        "file": {
          "type": "string"
        },
        "line": {
          "type": "integer"
        },
        "start": {
          "type": "integer"
        }
      },
      "required": [
        "file",
        "start",
        "end",
        "line",
        "col",
        "end_line",
        "end_col"
      ],
      "type": "object"
    },
    "place": {
      "additionalProperties": false,
      "properties": {
        "col": {
          "type": "integer"
        },
        "end": {
          "type": "integer"
        },
        "end_col": {
          "type": "integer"
        },
        "end_line": {
          "type": "integer"
        },
        "file": {
          "type": "string"
        },
        "line": {
          "type": "integer"
        },
        "start": {
          "type": "integer"
        }
      },
      "required": [
        "file",
        "start",
        "end",
        "line",
        "col",
        "end_line",
        "end_col"
      ],
      "type": "object"
    },
    "styles": {
      "items": {
        "additionalProperties": false,
        "properties": {
          "origin": {
            "additionalProperties": false,
            "properties": {
              "kind": {
                "enum": [
                  "token",
                  "literal",
                  "rule"
                ],
                "type": "string"
              },
              "name": {
                "type": "string"
              },
              "place": {
                "properties": {
                  "col": {
                    "type": "integer"
                  },
                  "end_col": {
                    "type": "integer"
                  },
                  "file": {
                    "type": "string"
                  },
                  "line": {
                    "type": "integer"
                  }
                },
                "type": [
                  "object",
                  "null"
                ]
              }
            },
            "required": [
              "kind",
              "place"
            ],
            "type": "object"
          },
          "property": {
            "type": "string"
          },
          "value": {
            "type": [
              "string",
              "null"
            ]
          }
        },
        "required": [
          "property",
          "value",
          "origin"
        ],
        "type": "object"
      },
      "type": "array"
    },
    "target": {
      "type": "string"
    },
    "text": {
      "description": "The declaration's source text.",
      "type": "string"
    },
    "tokens": {
      "items": {
        "additionalProperties": false,
        "properties": {
          "property": {
            "type": "string"
          },
          "token": {
            "type": "string"
          }
        },
        "required": [
          "property",
          "token"
        ],
        "type": "object"
      },
      "type": "array"
    }
  },
  "required": [
    "checkpoint",
    "target",
    "file",
    "text",
    "tokens",
    "component",
    "chain",
    "place",
    "styles"
  ],
  "type": "object"
}
```

## `style`

```text
exact style: Print the value a style property has on a node.

Usage: exact style [host] [test-id] <property>

The resolved value and source chain for any schema style property. Reading moves no checkpoint. Use --property with no target to read the selected node.

Hosts: web, ios; or none, for the session's engine.
Target: <test-id>, optional. The node's test id.
Arguments:
  <property>  required. A schema style property.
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
    "chain": {
      "type": "array"
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "origin": {
      "type": "object"
    },
    "property": {
      "type": "string"
    },
    "target": {
      "type": "string"
    },
    "value": {
      "type": "string"
    }
  },
  "required": [
    "checkpoint",
    "target",
    "property",
    "value"
  ],
  "type": "object"
}
```

## `set-token`

```text
exact set-token: Set a Forma token or dial.

Usage: exact set-token [host] <token> --value <string> [--in <string>] [--step <string>]

Checks and writes the declaration's value. On web, --in supplies a missing
numeric dial range with the first authored value. --step adds its step.
An existing range and step are retained. Prints the changed lines.

Hosts: web, ios; or none, for the session's engine.
Target: <token>, required. The token or dial name, such as accent.
Arguments:
  --value <string>  required. Its new value.
  --in <string>  optional. The closed range, low..high.
  --step <string>  optional. A positive increment of the dial's kind, with --in.
Global flags: --json, --strict, --help.
Side effects: writes-files.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "applied": {
      "description": "On a host: how its app took the edit.",
      "enum": [
        "kept",
        "replayed",
        "reopen"
      ]
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "design": {
      "description": "The revision the host accepted.",
      "type": "string"
    },
    "diff": {
      "items": {
        "type": "string"
      },
      "type": "array"
    },
    "edit": {
      "description": "The accepted edit's id.",
      "type": "string"
    }
  },
  "required": [
    "checkpoint",
    "diff",
    "edit"
  ],
  "type": "object"
}
```

## `set-style`

```text
exact set-style: Set or remove an authored style literal on an element.

Usage: exact set-style [host] [test-id] --property <string> [--value <string>] [--expect <string>] [--remove]

Name an element by literal test id or omit it to edit the held selection. Use
one of --value and --remove. A value replaces or adds a property, or replaces
a compiled use's literal argument, including testId. --expect checks the
present spelling. Removal deletes an authored, unbound attribute. The compiler
checks the edit and prints its changed lines.

Hosts: web, ios; or none, for the session's engine.
Target: <test-id>, optional. The test id the element writes. Omit to edit the held selection.
Arguments:
  --property <string>  required. A style property, such as gap.
  --value <string>  optional. A literal of its type, such as 16 or 20px.
  --expect <string>  optional. The literal's present spelling; any other refuses.
Flags:
  --remove  Delete the authored property.
Global flags: --json, --strict, --help.
Side effects: writes-files.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.no-target, session.no-selection, session.expectation, session.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "applied": {
      "description": "How the engine or host took the edit.",
      "enum": [
        "kept",
        "replayed",
        "reopen"
      ]
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "diff": {
      "items": {
        "type": "string"
      },
      "type": "array"
    },
    "edit": {
      "description": "The accepted edit's id.",
      "type": "string"
    },
    "place": {
      "additionalProperties": false,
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
        },
        "was": {
          "type": "string"
        }
      },
      "required": [
        "file",
        "start",
        "end",
        "was"
      ],
      "type": "object"
    }
  },
  "required": [
    "checkpoint",
    "diff",
    "applied",
    "edit",
    "place"
  ],
  "type": "object"
}
```

## `undo`

```text
exact undo: Undo the session's last accepted source edit.

Usage: exact undo [host] [--expect <string>]

Restores the bytes the last accepted edit replaced, through the same checked
writer, and presents the result. --expect names the edit to undo and refuses
if another edit was accepted after it. An undone edit cannot be undone again;
make the edit again to restore it. Prints the changed lines.

Hosts: web; or none, for the session's engine.
Target: none.
Arguments:
  --expect <string>  optional. The edit id to undo, from the edit's answer.
Global flags: --json, --strict, --help.
Side effects: writes-files.
Progress: none. Cancellation: instant.
Refusals: session.no-app, session.not-running, session.nothing-to-undo, session.expectation, session.source-moved, session.refused, and the parser's.
`exact explain <id>` explains a refusal.
```

成功時の出力結果は次のとおりです:

```json
{
  "additionalProperties": false,
  "properties": {
    "applied": {
      "description": "How the engine or host took the edit.",
      "enum": [
        "kept",
        "replayed",
        "reopen"
      ]
    },
    "checkpoint": {
      "description": "`<turns>.<digest>`: what `exact reopen` takes.",
      "type": "string"
    },
    "diff": {
      "items": {
        "type": "string"
      },
      "type": "array"
    },
    "edit": {
      "description": "The accepted edit's id.",
      "type": "string"
    },
    "place": {
      "additionalProperties": false,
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
        },
        "was": {
          "type": "string"
        }
      },
      "required": [
        "file",
        "start",
        "end",
        "was"
      ],
      "type": "object"
    },
    "undid": {
      "description": "The id of the edit taken back.",
      "type": "string"
    }
  },
  "required": [
    "checkpoint",
    "diff",
    "applied",
    "edit",
    "undid",
    "place"
  ],
  "type": "object"
}
```
