# USAGE

## What It Is
- Node/TypeScript MCP server
- stdio transport — launched by an MCP client, not run standalone
- Supports full creation-first workflows starting from a blank document

## What It Is Not
- Not an Electron app or desktop GUI
- Not full Inkscape coverage
- Not a path/boolean-ops editor

## Tool Set (v0.2.2)

**Document**
- `new_document` — create a blank SVG canvas
- `open_document` — open an existing SVG
- `save_document` — save (in-place or to a new path)
- `export_svg` — write SVG to explicit path
- `export_png` — export PNG via Inkscape
- `export_pdf` — export PDF via Inkscape

**Inspect**
- `list_layers` — list layers
- `list_objects` — list objects; filter by `type`, `layerId`, `ids`; pass `includeGroups: true` to include layer groups
- `get_object` — full detail for one object

**Create**
- `create_rect` — add a rectangle
- `create_ellipse` — add an ellipse or circle
- `create_line` — add a line
- `create_text` — add a text element

**Delete**
- `delete_object` — remove an object by id (layer groups are protected)

**Edit**
- `set_transform` — move/resize
- `set_style` — update fill/stroke/opacity
- `set_text` — update text content
- `bring_to_front` — move an object in front of all siblings within its current parent container
- `send_to_back` — move an object behind all siblings within its current parent container

**Trace (requires Inkscape)**
- `trace_bitmap` — limited raster-to-SVG workflow; opens result as active session by default, but may return runtime-sensitive automation errors instead of succeeding in all environments

## Local Development Run
```bash
npm install
npm run check
npm run smoke
npm run smoke:create
npm run dev
```

## Built Run
```bash
npm run build
npm start
```

## Live Preview Run
```bash
npm run build
node dist/server.js --preview
```

Optional flags:
- `--preview-host=127.0.0.1`
- `--preview-port=43191`
- `--preview-port=0` to let the OS choose a free port

When preview is enabled, the server prints a local preview URL to stderr. Open it in a browser to watch the active SVG update while the agent works and to see a recent action/status feed.

## Creation Workflow Example
```
1. new_document { width: 800, height: 600 }
2. create_rect { x: 50, y: 50, width: 200, height: 100, style: { fill: "#ff6600" } }
3. create_text { x: 60, y: 40, text: "Hello", style: { fontSize: 24, fill: "#ffffff" } }
4. list_objects { type: "rect" }
5. set_style { objectId: "mcp_rect_1", fill: "#cc4400" }
6. save_document { path: "/Users/you/result.svg" }        # macOS/Linux
   save_document { path: "C:\\Users\\you\\result.svg" }   # Windows
7. export_png { outputPath: "/Users/you/result.png" }
```

## Edit Workflow Example (existing SVG)
```
1. open_document { path: "/path/to/file.svg" }
2. list_layers {}
3. list_objects { layerId: "layer1" }
4. get_object { objectId: "rect1" }
5. set_style { objectId: "rect1", fill: "#00ff00", opacity: 0.5 }
6. save_document {}
7. export_png { outputPath: "/path/to/output.png" }
```

## MCP Client Config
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

Dev mode:
```json
{
  "mcpServers": {
    "inkscape-mcp": {
      "command": "npm",
      "args": ["run", "dev"],
      "cwd": "/absolute/path/to/inkscape-mcp"
    }
  }
}
```

## Inkscape Requirement
`export_png` and `export_pdf` require Inkscape installed. `trace_bitmap` also requires Inkscape, but tracing is currently more runtime-sensitive than export and should not be treated as equally validated.

Detection order: `INKSCAPE_PATH` env var → PATH → platform fallbacks:
- macOS: `/Applications/Inkscape.app/Contents/MacOS/inkscape`
- Windows: `%ProgramFiles%\Inkscape\bin\inkscape.exe`
- Linux: `/usr/bin/inkscape`, `/usr/local/bin/inkscape`, `/snap/bin/inkscape`

To override: set `INKSCAPE_PATH` to the full path of the Inkscape binary.

## Tracing Workflow Example
```
1. trace_bitmap { inputPath: "/path/to/logo.png", outputPath: "/path/to/traced.svg" }
   // opens traced SVG as active session
   // if outputPath is omitted, the server chooses a fallback writable path and returns it
2. list_objects { type: "path" }
   // see the traced path elements (filter out the embedded image)
3. set_style { objectId: "mcp_path_1", fill: "#ff6600" }
4. save_document { path: "/path/to/final.svg" }
```

## Known Limitations
- One active document session at a time
- No object creation API for paths or boolean operations
- No advanced layer management (cannot create, rename, or delete layers)
- Bbox is geometry-derived; text has no reliable width/height
- Text is simple single-node (no rich text, no multiline layout)
- Object IDs are auto-generated with prefix `mcp_<type>_N` unless supplied by caller
- `bring_to_front` and `send_to_back` only reorder within the object's current parent container; they do not move objects across layers/groups
- Diagram/text layout is still heuristic; dense outputs may still need follow-up positioning or z-order cleanup
- Tracing quality depends on source image quality; best for simple high-contrast images
- Tracing is runtime-sensitive and may fail honestly with explicit automation-related errors depending on the local Inkscape build/runtime
- Traced SVG output, when tracing is available, may retain the original embedded raster alongside the new path elements

## Related Docs
- `README.md`
- `docs/TOOL_SCHEMAS.md`
- `docs/ARCHITECTURE.md`
- `docs/SESSION_MODEL.md`
- `docs/ERROR_MODEL.md`
- `docs/CLIENT_CONFIG_EXAMPLES.md`
