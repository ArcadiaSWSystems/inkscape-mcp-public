# Creation Workflow Example

This example walks through building a simple SVG badge from scratch — no source file needed.

## Scenario

An agent creates a dark-background badge with a colored circle and a text label, exports it as PNG, and saves the SVG.

## Step-by-step

### 1. Create a blank canvas

```json
{
  "name": "new_document",
  "arguments": {
    "width": 400,
    "height": 200
  }
}
```

Response:
```json
{
  "documentId": "active",
  "sourcePath": null,
  "width": 400,
  "height": 200,
  "viewBox": "0 0 400 200",
  "layerCount": 1,
  "objectCount": 1,
  "dirty": true
}
```

Note: `objectCount: 1` on a blank document is expected — the default layer group (`layer1`) is counted as a `g`-type object. Use `list_objects` with a `type` filter to list only user-created shapes.

### 2. Add a dark background

```json
{
  "name": "create_rect",
  "arguments": {
    "x": 0, "y": 0, "width": 400, "height": 200,
    "style": { "fill": "#1a1a2e" }
  }
}
```

Response:
```json
{
  "documentId": "active",
  "created": { "id": "mcp_rect_1", "type": "rect", "layerId": "layer1" },
  "dirty": true
}
```

### 3. Add a colored circle (ellipse with equal rx/ry)

```json
{
  "name": "create_ellipse",
  "arguments": {
    "cx": 80, "cy": 100, "rx": 50, "ry": 50,
    "style": { "fill": "#e94560" }
  }
}
```

Response:
```json
{
  "created": { "id": "mcp_ellipse_1", "type": "ellipse", "layerId": "layer1" },
  "dirty": true
}
```

### 4. Add a text label

```json
{
  "name": "create_text",
  "arguments": {
    "x": 160, "y": 90,
    "text": "inkscape-mcp",
    "style": { "fill": "#ffffff", "fontSize": 28, "fontFamily": "Arial" }
  }
}
```

### 5. Add a subtitle

```json
{
  "name": "create_text",
  "arguments": {
    "x": 160, "y": 125,
    "text": "agent-friendly SVG",
    "style": { "fill": "#a0a0c0", "fontSize": 16, "fontFamily": "Arial" }
  }
}
```

### 6. Inspect what we have

```json
{ "name": "list_objects", "arguments": { "type": "text" } }
```

Response:
```json
{
  "objects": [
    { "id": "mcp_text_1", "type": "text", "layerId": "layer1" },
    { "id": "mcp_text_2", "type": "text", "layerId": "layer1" }
  ]
}
```

### 7. Tweak the circle color

```json
{
  "name": "set_style",
  "arguments": {
    "objectId": "mcp_ellipse_1",
    "fill": "#0f3460"
  }
}
```

### 8. Save the SVG

```json
{
  "name": "save_document",
  "arguments": { "path": "/tmp/badge.svg" }
}
```

Response:
```json
{ "documentId": "active", "savedPath": "/tmp/badge.svg", "dirty": false }
```

### 9. Export PNG (requires Inkscape)

```json
{
  "name": "export_png",
  "arguments": { "outputPath": "/tmp/badge.png" }
}
```

## Key patterns

- Always call `new_document` or `open_document` before any other tool — there is no implicit document state.
- Created objects get auto-generated IDs (`mcp_<type>_N`) unless you supply an `id` parameter.
- `dirty: true` means unsaved in-memory changes exist. Call `save_document` before exiting.
- `list_objects` with a `type` filter is the fastest way to find what you created.
- `export_png` and `export_pdf` require Inkscape installed; `export_svg` and `save_document` do not.

## Editing an existing SVG

To work with an existing file instead of creating from scratch:

```json
{ "name": "open_document", "arguments": { "path": "/path/to/file.svg" } }
```

Then use `list_layers`, `list_objects`, `get_object` to explore, and `set_style`, `set_transform`, `set_text` to edit.
