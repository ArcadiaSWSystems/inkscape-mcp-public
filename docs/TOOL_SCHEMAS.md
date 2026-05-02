# Tool Schemas

Full input/output contracts for every tool. All tools operate on the single active document session.

For the session model and ID policy, see [`SESSION_MODEL.md`](SESSION_MODEL.md).
For error codes, see [`ERROR_MODEL.md`](ERROR_MODEL.md).

---

## Document tools

### `new_document`

Create a blank SVG document in memory and make it the active session.

Input:
```json
{
  "width": 1024,
  "height": 1024,
  "unit": "px",
  "name": "My Document"
}
```
All fields optional. Defaults: `width=1024`, `height=1024`.

Output:
```json
{
  "documentId": "active",
  "sourcePath": null,
  "width": 1024,
  "height": 1024,
  "viewBox": "0 0 1024 1024",
  "layerCount": 1,
  "objectCount": 1,
  "dirty": true
}
```

Notes:
- `sourcePath` is null until first `save_document`.
- `objectCount: 1` reflects the default layer group (`layer1`), which the object model counts as a `g`-type object. Use `list_objects` with `type: "rect"` etc. to list only user-created objects.
- `unit` sets `inkscape:document-units` on the SVG root (controls display units in Inkscape's GUI; does not change the coordinate system or width/height values).
- `name` sets `inkscape:label` on the SVG root (the document label shown in Inkscape's title bar).
- `dirty: true` because the document exists only in memory.

---

### `open_document`

Open an SVG file and make it the active session.

Input:
```json
{ "path": "/absolute/or/relative/path.svg" }
```

Output:
```json
{
  "documentId": "active",
  "sourcePath": "/path/file.svg",
  "width": 1024,
  "height": 1024,
  "viewBox": "0 0 1024 1024",
  "layerCount": 3,
  "objectCount": 12,
  "dirty": false
}
```

---

### `save_document`

Save the active document to disk.

Input:
```json
{ "path": "/optional/output.svg" }
```

Output:
```json
{
  "documentId": "active",
  "savedPath": "/path/file.svg",
  "dirty": false
}
```

Notes:
- If `path` is omitted, saves in place (uses `sourcePath`).
- Fails with `INVALID_ARGUMENT` if no `path` and no source path exists (e.g., after `new_document` before first save).

---

### `export_svg`

Write the current document state to an SVG path. Does not require Inkscape.

Input:
```json
{ "outputPath": "/path/output.svg" }
```

Output:
```json
{ "documentId": "active", "outputPath": "/path/output.svg" }
```

---

### `export_png`

Export the active document to PNG via Inkscape.

Input:
```json
{
  "outputPath": "/path/output.png"
}
```

Output:
```json
{ "documentId": "active", "outputPath": "/path/output.png" }
```

Notes: requires Inkscape. See [`LIMITATIONS.md`](LIMITATIONS.md).

---

### `trace_bitmap`

Trace a raster image (PNG/JPG) to SVG vector paths using Inkscape's built-in potrace integration. Requires Inkscape.

Input:
```json
{
  "inputPath": "/path/to/logo.png",
  "outputPath": "/path/to/traced.svg",
  "openResult": true
}
```
Required: `inputPath`. `outputPath` is optional. `openResult` defaults to `true`.

Output (with `openResult: true`):
```json
{
  "inputPath": "/path/to/logo.png",
  "outputPath": "/path/to/traced.svg",
  "documentId": "active",
  "sourcePath": "/path/to/traced.svg",
  "objectCount": 3,
  "layerCount": 1
}
```

Output (with `openResult: false`):
```json
{
  "inputPath": "/path/to/logo.png",
  "outputPath": "/path/to/traced.svg"
}
```

Notes:
- Best results are intended for simple logos, silhouettes, and high-contrast black-on-white source images.
- `outputPath` may be omitted; the server will choose a writable fallback path and return it.
- With `openResult: true` (default), the traced/exported SVG becomes the active session immediately after processing.
- If the active runtime cannot automate Inkscape tracing safely, the tool returns `TRACE_AUTOMATION_UNSUPPORTED` instead of hanging or pretending success.
- See [`LIMITATIONS.md`](LIMITATIONS.md) for tracing quality constraints and current automation limits.

---

### `export_pdf`

Export the active document to PDF via Inkscape.

Input:
```json
{ "outputPath": "/path/output.pdf" }
```

Output:
```json
{ "documentId": "active", "outputPath": "/path/output.pdf" }
```

Notes: requires Inkscape. See [`LIMITATIONS.md`](LIMITATIONS.md).

---

## Inspect tools

### `list_layers`

List layers in document order.

Input: `{}`

Output:
```json
{
  "documentId": "active",
  "layers": [
    { "id": "layer1", "label": "Layer 1", "visible": true, "locked": false, "index": 0 }
  ]
}
```

---

### `list_objects`

List object summaries, with optional filters.

Input:
```json
{
  "layerId": "layer1",
  "type": "rect",
  "ids": ["hero_box", "badge"],
  "includeGroups": false
}
```
All fields optional. Filters are AND-ed.

Output:
```json
{
  "documentId": "active",
  "objects": [
    {
      "id": "rect1",
      "type": "rect",
      "label": "Hero Box",
      "layerId": "layer1",
      "visible": true,
      "locked": false,
      "bbox": { "x": 10, "y": 20, "width": 100, "height": 80 }
    }
  ]
}
```

Notes:
- Layer groups (`g` type) are excluded by default. Pass `includeGroups: true` to include them.
- `bbox` is best-effort. Ellipse and line return a computed bbox from their geometry attributes. Text has no reliable width/height without a layout engine.

---

### `get_object`

Full detail for one object.

Input:
```json
{ "objectId": "rect1" }
```

Output:
```json
{
  "documentId": "active",
  "object": {
    "id": "rect1",
    "type": "rect",
    "label": "Hero Box",
    "layerId": "layer1",
    "visible": true,
    "locked": false,
    "bbox": { "x": 10, "y": 20, "width": 100, "height": 80 },
    "style": { "fill": "#ff0000", "stroke": "#000000", "strokeWidth": 2, "opacity": 1 },
    "transform": { "x": 10, "y": 20, "width": 100, "height": 80, "rotation": 0 },
    "text": null
  }
}
```

---

## Creation tools

All creation tools:
- Require an active session (`new_document` or `open_document` first)
- Create exactly one object per call
- Return the created object summary including its final `id`
- Mark the session `dirty: true`
- Accept optional `layerId` (defaults to first layer) and optional `id`

### `create_rect`

Input:
```json
{
  "x": 100, "y": 100, "width": 240, "height": 120,
  "style": { "fill": "#ff6600", "stroke": "#000000", "strokeWidth": 2, "opacity": 1 },
  "layerId": "layer1",
  "id": "hero_box"
}
```
Required: `x`, `y`, `width`, `height`.

Output:
```json
{
  "documentId": "active",
  "created": { "id": "hero_box", "type": "rect", "layerId": "layer1", "bbox": { "x": 100, "y": 100, "width": 240, "height": 120 } },
  "dirty": true
}
```

---

### `create_ellipse`

Input:
```json
{
  "cx": 300, "cy": 200, "rx": 80, "ry": 50,
  "style": { "fill": "#66ccff" },
  "layerId": "layer1",
  "id": "badge"
}
```
Required: `cx`, `cy`, `rx`, `ry`. Set `rx == ry` for a circle.

Output:
```json
{
  "created": { "id": "badge", "type": "ellipse", "layerId": "layer1",
               "bbox": { "x": 220, "y": 150, "width": 160, "height": 100 } },
  "dirty": true
}
```

---

### `create_line`

Input:
```json
{
  "x1": 0, "y1": 0, "x2": 400, "y2": 400,
  "style": { "stroke": "#000000", "strokeWidth": 2 },
  "layerId": "layer1",
  "id": "divider"
}
```
Required: `x1`, `y1`, `x2`, `y2`.

Output:
```json
{
  "created": { "id": "divider", "type": "line", "layerId": "layer1",
               "bbox": { "x": 0, "y": 0, "width": 400, "height": 400 } },
  "dirty": true
}
```

---

### `create_text`

Input:
```json
{
  "x": 120, "y": 90,
  "text": "Hello world",
  "style": { "fill": "#111111", "fontSize": 32, "fontFamily": "Arial" },
  "layerId": "layer1",
  "id": "title"
}
```
Required: `x`, `y`, `text`.

Notes:
- Single-node text only — no multiline or tspan layout.
- `fontSize` and `fontFamily` are accepted in `style`.

---

## Delete tools

### `delete_object`

Remove an object from the active document by id.

Input:
```json
{ "objectId": "mcp_rect_1" }
```

Output:
```json
{
  "documentId": "active",
  "deleted": "mcp_rect_1",
  "dirty": true
}
```

Notes:
- Fails with `OBJECT_NOT_FOUND` if the id does not exist.
- Fails with `INVALID_ARGUMENT` if the id belongs to a layer group (`inkscape:groupmode="layer"`). Use layer management tools (not yet implemented) to remove layers.

---

## Edit tools

### `set_transform`

Update position and size fields on an object.

Input:
```json
{
  "objectId": "rect1",
  "x": 30, "y": 40, "width": 120, "height": 90, "rotation": 15
}
```
All fields except `objectId` are optional (partial update supported).

Output:
```json
{
  "documentId": "active",
  "object": { "id": "rect1", "type": "rect", "bbox": { "x": 30, "y": 40, "width": 120, "height": 90 } },
  "dirty": true
}
```

---

### `set_style`

Update style fields on an object.

Input:
```json
{
  "objectId": "rect1",
  "fill": "#00ff00",
  "stroke": "#000000",
  "strokeWidth": 1,
  "opacity": 0.8
}
```
All fields except `objectId` are optional.

Output:
```json
{
  "documentId": "active",
  "object": { "id": "rect1", "style": { "fill": "#00ff00", "stroke": "#000000", "strokeWidth": 1, "opacity": 0.8 } },
  "dirty": true
}
```

---

### `set_text`

Replace the text content of a text element.

Input:
```json
{ "objectId": "text1", "text": "Hello world" }
```

Output:
```json
{
  "documentId": "active",
  "object": { "id": "text1", "type": "text", "text": "Hello world" },
  "dirty": true
}
```

Notes:
- Fails with `UNSUPPORTED_OBJECT_TYPE` on non-text objects.
- Replaces the full text content; partial edits are not supported.

---

## Z-order tools

### `bring_to_front`

Move an object to the top of the stacking order within its parent, so it renders in front of all siblings.

Input:
```json
{ "objectId": "text1" }
```

Output:
```json
{
  "documentId": "active",
  "object": { "id": "text1", "type": "text" },
  "dirty": true
}
```

Notes:
- In SVG, elements later in document order render on top. This tool moves the object to the end of its parent's child sequence.
- Fails with `OBJECT_NOT_FOUND` if the id does not exist.
- Fails with `INVALID_ARGUMENT` if the id belongs to a layer group.

---

### `send_to_back`

Move an object to the bottom of the stacking order within its parent, so it renders behind all siblings.

Input:
```json
{ "objectId": "rect1" }
```

Output:
```json
{
  "documentId": "active",
  "object": { "id": "rect1", "type": "rect" },
  "dirty": true
}
```

Notes:
- Moves the object to the start of its parent's child sequence.
- Fails with `OBJECT_NOT_FOUND` if the id does not exist.
- Fails with `INVALID_ARGUMENT` if the id belongs to a layer group.
