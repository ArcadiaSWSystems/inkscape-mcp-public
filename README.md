# inkscape-mcp

`inkscape-mcp` is an MCP server for creating, inspecting, editing, and exporting SVG artwork with AI agents.

It is designed for a simple promise:

- start from a blank canvas or an existing SVG
- add and edit common objects
- export useful results
- optionally watch the document update live while the agent works

This project is **not** trying to expose every Inkscape feature through brittle GUI automation. It focuses on a smaller toolset that is easier to trust, easier to test, and more useful in real agent workflows.

## Why this exists

A lot of AI design workflows fail in one of two ways:

- they can describe graphics, but not actually produce them
- or they depend on fragile GUI scripting that is hard to reproduce and hard to trust

`inkscape-mcp` takes the middle path:

- structured enough for agents
- practical enough for real SVG work
- honest about what is still limited

## What it is good for

Right now, `inkscape-mcp` is strongest for:

- simple diagrams
- labels, badges, and basic layouts
- SVG cleanup and modification
- PNG/PDF export through Inkscape
- agent workflows where a live preview makes the work easier to verify

## Status

**v0.2.2** — first public release candidate.

Strong today for:

- document creation
- object creation and editing
- SVG save/export flows
- PNG/PDF export through Inkscape
- local live preview / action visibility
- simple z-order fixes for diagram work

Still intentionally limited in some areas, especially tracing and layout polish.

## Core capabilities

### Document
- `new_document` — create a blank SVG canvas
- `open_document` — open an existing SVG file
- `save_document` — save the active document
- `export_svg` — write SVG to an explicit output path
- `export_png` — export PNG via Inkscape
- `export_pdf` — export PDF via Inkscape

### Inspect
- `list_layers` — list layers in document order
- `list_objects` — list objects with optional filtering
- `get_object` — inspect a single object in detail

### Create
- `create_rect`
- `create_ellipse`
- `create_line`
- `create_text`

### Edit
- `set_transform` — move or resize an object
- `set_style` — update fill, stroke, opacity
- `set_text` — update text content
- `bring_to_front` — move an object in front of siblings in its current parent container
- `send_to_back` — move an object behind siblings in its current parent container

### Delete
- `delete_object` — remove an object by id (layer groups protected)

### Trace
- `trace_bitmap` — limited raster-to-SVG workflow; see the tracing note below

Full contracts: [`docs/TOOL_SCHEMAS.md`](docs/TOOL_SCHEMAS.md)

## Quick example

```text
new_document { width: 800, height: 600 }
→ { documentId: "active", width: 800, height: 600, layerCount: 1, objectCount: 1, dirty: true }

create_rect { x: 40, y: 40, width: 720, height: 520, style: { fill: "#1a1a2e" } }
→ { created: { id: "mcp_rect_1", type: "rect", layerId: "layer1" }, dirty: true }

create_text { x: 400, y: 300, text: "Hello", style: { fill: "#ffffff", fontSize: 64 } }
→ { created: { id: "mcp_text_1", type: "text" }, dirty: true }

bring_to_front { objectId: "mcp_text_1" }
save_document { path: "/tmp/output.svg" }
export_png { outputPath: "/tmp/output.png" }
```

A fuller walkthrough: [`examples/creation-workflow.md`](examples/creation-workflow.md)

## Installation

### Easiest: use with `npx`

```bash
npx inkscape-mcp --help
```

Example MCP config:

```json
{
  "mcpServers": {
    "inkscape-mcp": {
      "command": "npx",
      "args": ["-y", "inkscape-mcp"]
    }
  }
}
```

### From source

```bash
git clone <repo-url>
cd inkscape-mcp
npm install
npm run build
```

Then point your MCP client at the built server:

```json
{
  "mcpServers": {
    "inkscape-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/inkscape-mcp/dist/server.js"]
    }
  }
}
```

### Claude Desktop helper

If you are using Claude Desktop from a cloned checkout, you can also run:

```bash
npm run install-mcp
```

This helper builds the project and writes an `inkscape-mcp` entry into the Claude Desktop config file for your OS. Restart Claude Desktop afterward.

Client-specific examples: [`docs/CLIENT_CONFIG_EXAMPLES.md`](docs/CLIENT_CONFIG_EXAMPLES.md)

## Requirements

- Node.js 18+
- Inkscape for:
  - `export_png`
  - `export_pdf`
  - `trace_bitmap`

Binary lookup order:

1. `INKSCAPE_PATH` environment variable
2. `inkscape` / `inkscape.exe` on `PATH`
3. platform fallbacks:
   - macOS: `/Applications/Inkscape.app/Contents/MacOS/inkscape`
   - Windows: `%ProgramFiles%\Inkscape\bin\inkscape.exe`
   - Linux: `/usr/bin/inkscape`, `/usr/local/bin/inkscape`, `/snap/bin/inkscape`

## Live preview

Start the server with preview enabled:

```bash
npx inkscape-mcp --preview
```

Or from source:

```bash
npm run build
node dist/server.js --preview
```

When preview is enabled, the server prints a local preview URL to stderr. Open it in a browser to:

- watch the active SVG update while the agent works
- see recent actions and status
- verify that create/edit/delete/export operations really happened

This preview is intentionally lightweight. It is a trust/debug surface, not a browser-based design app.

## Tracing note

`trace_bitmap` is available, but it is **not one of the strongest day-one promises** for this release.

The manual Inkscape tracing workflow is real, but the tested runtime automation path is still environment-sensitive. In practice, that means:

- tracing may work in some runtimes
- tracing may return an explicit unsupported-runtime error in others
- the server now fails honestly instead of hanging or pretending success

If you want the most reliable part of the project today, think:

- create
- inspect
- edit
- export
- preview

More detail: [`docs/LIMITATIONS.md`](docs/LIMITATIONS.md)

## Current limitations

A few important ones up front:

- one active document at a time
- no path editing or boolean operations
- no advanced layer management
- text layout is simple and not rich-text aware
- bounding boxes are geometry-derived for supported shapes, not full rendered text layout
- z-order helpers only reorder within the current parent container
- tracing is runtime-sensitive and not a release-critical feature

See [`docs/LIMITATIONS.md`](docs/LIMITATIONS.md) for the full version.

## Validation

```bash
npm run check            # TypeScript check
npm run smoke            # open/edit/save flow
npm run smoke:create     # blank-document creation flow
npm run smoke:layers     # layers and groups
npm run smoke:transform  # transform mutations
npm run smoke:style      # style parsing / rewrite
npm run smoke:z-order    # bring_to_front / send_to_back
npm run smoke:export     # PNG export (requires Inkscape)
npm run smoke:trace      # trace workflow or honest unsupported-runtime behavior
npm run validate:host    # MCP SDK end-to-end validation
```

## Documentation

- [`docs/TOOL_SCHEMAS.md`](docs/TOOL_SCHEMAS.md) — tool contracts
- [`docs/USAGE.md`](docs/USAGE.md) — usage and workflow examples
- [`docs/CLIENT_CONFIG_EXAMPLES.md`](docs/CLIENT_CONFIG_EXAMPLES.md) — MCP client configs
- [`docs/LIMITATIONS.md`](docs/LIMITATIONS.md) — constraints and caveats
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — design and module structure
- [`docs/ERROR_MODEL.md`](docs/ERROR_MODEL.md) — error codes and shape
- [`docs/SESSION_MODEL.md`](docs/SESSION_MODEL.md) — session lifecycle
- [`ROADMAP.md`](ROADMAP.md) — phased roadmap

## Contributing

Contributions are welcome, especially around:

- real-world agent workflows
- better fixtures and smoke coverage
- export/runtime validation across platforms
- careful capability expansion without bloating the tool surface

Start here: [`CONTRIBUTING.md`](CONTRIBUTING.md)

## License

MIT — see [`LICENSE`](LICENSE).
