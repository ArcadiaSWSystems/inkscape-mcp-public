# SESSION MODEL

## V0.1 Rule
Support one active document session only.

Use constant document id:
- `active`

## Why
- simpler tool inputs
- less state complexity
- enough for first release

## Stored Session State
- `documentId`
- `sourcePath`
- `svgText` or parsed document
- object index
- document metadata
- `dirty`

## Open behavior
`open_document` replaces the current active session.

## New-document behavior
`new_document` replaces the current active session with a blank in-memory SVG document.

Recommended v0.2 behavior:
- no source path until first save
- `dirty` starts as true
- default layer may be created automatically if that simplifies placement

## Save behavior
- `save_document` saves active session in place or to given path
- `export_svg` writes current state to explicit output path

## Future expansion
Possible v0.2+:
- multiple open documents
- explicit `documentId` in every tool
- named sessions or handles

Do not design v0.1 around future complexity unless it is nearly free.
