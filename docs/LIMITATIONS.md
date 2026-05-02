# Known Limitations

Honest constraints for the current release. Knowing these upfront prevents surprises.

## Session

**One active document at a time.**
`new_document` and `open_document` replace the current session. There is no way to hold two documents open simultaneously. If you need to work across files, save one and open the other.

## Object creation

**No path editing or boolean operations.**
The creation tools (`create_rect`, `create_ellipse`, `create_line`, `create_text`) cover the most common agent-usable primitives. Arbitrary path data, bezier curves, and boolean ops (union, intersect, difference) are not supported in this release.

## Object identity and IDs

**Generated IDs are not stable across sessions.**
When you call `create_rect` without supplying an `id`, the server generates one (`mcp_rect_1`, `mcp_rect_2`, …) using a counter that resets when the server restarts. To make IDs predictable, pass an explicit `id` in the create call:

```json
{ "name": "create_rect", "arguments": { "x": 0, "y": 0, "width": 100, "height": 100, "id": "background" } }
```

**Layer groups are excluded from `list_objects` by default.**
The default layer group (`layer1`) is hidden from results unless you pass `includeGroups: true`. You can also filter by `type` to restrict to a specific element kind:

```json
{ "name": "list_objects", "arguments": { "type": "rect" } }
```

## Bounding box

**Bbox is geometry-derived, not layout-derived.**
Rect, ellipse, circle, and line return computed bounding boxes from their geometry attributes (e.g., `cx/cy/rx/ry` for ellipse, `x1/y1/x2/y2` for line). Text does not have reliable width/height without a layout engine — `bbox` for text objects reflects only the anchor position, not the rendered extent.

## Text

**Single-node text only.**
`create_text` creates a plain `<text>` element. Multiline text, flowed text, `<tspan>` layout, and rich-text formatting are not supported. For multiline layouts, create multiple text objects.

**`set_text` overwrites content.**
Text replacement replaces the entire text content. Partial inline edits (e.g., changing one word in a long string) are not supported.

## Layer management

**No layer create/rename/delete.**
`new_document` creates one default layer (`layer1`). You can place objects into it. Creating additional layers or renaming/reordering them is not supported in this release.

## Z-order

**Z-order helpers are local to the current parent container.**
`bring_to_front` and `send_to_back` reorder an object among its siblings in the current parent only. They do not move objects across layers or groups, and they do not solve layout automatically.

**Diagram layout is still heuristic.**
These helpers reduce a common pain point (for example text ending up behind boxes), but dense diagram outputs can still need follow-up spacing, text placement, or ordering adjustments.

## Tracing

**Tracing quality depends entirely on source image quality.**
When trace automation is available, the intended use is still simple logos, silhouettes, and high-contrast black-on-white images. Photographs, complex illustrations, or low-contrast sources will still produce poor or unintelligible results. There is no magic — garbage in, garbage out.

**Trace automation is currently runtime-sensitive.**
In this project version, the server now fails honestly if the active Inkscape runtime does not expose a safe automatable trace path. Instead of hanging or pretending success, `trace_bitmap` returns `TRACE_AUTOMATION_UNSUPPORTED`.

**Client-side sandboxed paths may not be accessible to the MCP server runtime.**
In clients such as Claude Desktop, attached/uploaded files or ad-hoc sandbox paths may live in a filesystem namespace the MCP server cannot see or write to directly. For tracing, prefer paths that the MCP server runtime can actually access, or let `trace_bitmap` choose its own fallback output path and use the returned `outputPath`.

**Tracing now verifies that the requested output file was actually produced.**
If Inkscape finishes without creating the target SVG, the server returns `TRACE_OUTPUT_NOT_FOUND` instead of pretending the trace succeeded.

**File paths with semicolons are not supported.**
The Inkscape `--actions` interface uses semicolons as separators and colon-delimited arguments. Output paths containing semicolons are rejected.

**No parameter control in this release.**
The trace uses Inkscape's default brightness cutoff. Multi-scan (color trace), speckle removal, corner angle, and other potrace parameters are not exposed. Future spikes may add narrow parameter control if usage shows a clear need.

## Export

**`export_png` and `export_pdf` require Inkscape.**
These tools write the current SVG to a temp file and invoke the Inkscape CLI. If Inkscape is not installed, they fail with `INKSCAPE_NOT_FOUND`.

Detection order: `INKSCAPE_PATH` env var → PATH → platform fallbacks:
- macOS: `/Applications/Inkscape.app/Contents/MacOS/inkscape`
- Windows: `%ProgramFiles%\Inkscape\bin\inkscape.exe`, `%ProgramFiles(x86)%\Inkscape\bin\inkscape.exe`
- Linux: `/usr/bin/inkscape`, `/usr/local/bin/inkscape`, `/snap/bin/inkscape`

**`export_svg` and `save_document` do not require Inkscape.** They write the in-memory SVG text directly to disk.

## Platform

**Tested on macOS and Windows with Inkscape 1.x.**
Linux should work but has had less validation. File an issue if you encounter platform-specific problems.

## SVG fidelity

**The serializer may reformat SVG attributes.**
`fast-xml-parser` does not guarantee byte-for-byte SVG preservation. Attribute order, whitespace, and XML declaration formatting may differ between input and output. The SVG should render identically, but a diff will show changes.
