# Architecture

## Design philosophy

Three thin layers. Each layer has one job.

```
MCP tool layer       ← validates input, calls domain helpers, formats output
Document/SVG layer   ← parses SVG, manages session, inserts/mutates nodes
Inkscape layer       ← finds binary, runs export commands, wraps failures
```

SVG is manipulated in-process with `fast-xml-parser`. Inkscape is only invoked for PNG and PDF export. This keeps the common case (create/edit/save) fast and dependency-free.

---

## Module map

### MCP tool layer (`src/server.ts`, `src/tools/`)

```
src/server.ts              — registers all tools, routes requests, serializes responses
src/tools/newDocument.ts
src/tools/openDocument.ts
src/tools/saveDocument.ts
src/tools/exportSvg.ts
src/tools/exportPng.ts
src/tools/exportPdf.ts
src/tools/listLayers.ts
src/tools/listObjects.ts
src/tools/getObject.ts
src/tools/createRect.ts
src/tools/createEllipse.ts
src/tools/createLine.ts
src/tools/createText.ts
src/tools/deleteObject.ts
src/tools/traceBitmap.ts
src/tools/setTransform.ts
src/tools/setStyle.ts
src/tools/setText.ts
```

### Document/SVG layer (`src/domain/`, `src/svg/`)

```
src/domain/documentSession.ts  — holds the single active DocumentSession in memory
src/domain/livePreview.ts      — local HTTP preview server, preview snapshot state, recent action feed
src/domain/actionVisibility.ts — helper layer for recording visible action summaries + preview metadata
src/svg/loadSvg.ts             — reads SVG file → DocumentSession; also exports parseAndBuildSession
src/svg/saveSvg.ts             — writes session svgText to disk
src/svg/rebuildSession.ts      — recomputes session metadata from a modified SVG root node
src/svg/insertNode.ts          — findLayerNode + insertNodeIntoParent (used by creation tools)
src/svg/removeNode.ts          — removeNodeById (used by deleteObject)
src/svg/findNodeById.ts        — recursive search through the parsed XML tree
src/svg/objectIdentity.ts      — ensureObjectIds (on load), generateObjectId (for creation tools)
src/svg/updateTransform.ts     — applies position/size mutations to a node
src/svg/updateStyle.ts         — applies fill/stroke/opacity mutations to a node
src/svg/updateText.ts          — replaces text content on a text node
src/svg/shared.ts              — parseNumber, formatNumber, parseStyleAttribute, buildStyleAttribute,
                                 getNodeStyle, summarizeObject, collectLayers, collectObjects,
                                 applyStyleToNode, StyleInput
src/svg/xml.ts                 — shared xmlParser and xmlBuilder instances (fast-xml-parser)
```

### Inkscape layer (`src/inkscape/`)

```
src/inkscape/runInkscape.ts    — finds Inkscape binary (PATH → macOS app bundle), spawns process
src/inkscape/exportPng.ts      — --export-filename=<path>.png
src/inkscape/exportPdf.ts      — --export-type=pdf --export-filename=<path>.pdf
src/inkscape/exportSvg.ts      — file copy (no Inkscape needed)
src/inkscape/traceBitmap.ts    — --actions file-open;select-all;trace-bitmap;file-save-as (potrace)
```

### Types (`src/types/`)

```
src/types/models.ts            — DocumentSession, ObjectDetail, ObjectSummary, LayerSummary, …
src/types/errors.ts            — InkscapeMcpError, toErrorPayload
```

---

## Session model

One active `DocumentSession` lives in memory at a time (in `src/domain/documentSession.ts`).

```ts
interface DocumentSession {
  documentId: "active";
  sourcePath?: string;   // null for new_document until first save
  svgText: string;       // serialized SVG — source of truth
  metadata: DocumentMetadata;
  layers: LayerSummary[];
  objects: ObjectDetail[];
  dirty: boolean;
}
```

`svgText` is the canonical document state. All edits parse it, mutate the XML tree, and call `rebuildSessionFromSvgRoot` to serialize back and rebuild `metadata`, `layers`, and `objects`.

---

## Data model

### Object types collected by `list_objects`

The server collects any SVG element that has an `id` attribute. That includes layer `<g>` groups (reported as type `g`), as well as `rect`, `ellipse`, `line`, `text`, and any other tagged element the SVG contains.

Filter with `type` to restrict to a specific element kind:
```json
{ "name": "list_objects", "arguments": { "type": "rect" } }
```

### Object ID policy

On `open_document`: any SVG element that lacks an `id` gets one auto-assigned (`inkscape_mcp_generated_N`).

On `create_*`: if no `id` is passed, one is generated (`mcp_<type>_N`). Supply an explicit `id` to control naming.

---

## Key constraints

- Favor predictable behavior over clever completeness.
- Prefer explicit failures over silent partial behavior.
- No matrix-heavy transform semantics — only simple x/y/width/height/rotation.
- No arbitrary Inkscape action passthrough.
- Bounding box is best-effort; not all object types expose reliable width/height from SVG attributes alone.
