# ERROR MODEL

## Goal
Return simple, predictable errors that agents can react to.

## Error Shape
```json
{
  "code": "OBJECT_NOT_FOUND",
  "message": "Object with id 'rect123' was not found",
  "details": {
    "objectId": "rect123"
  }
}
```

## V0.1 Error Codes
- `NO_DOCUMENT_OPEN`
- `DOCUMENT_NOT_FOUND`
- `DOCUMENT_PARSE_FAILED`
- `INVALID_ARGUMENT`
- `OBJECT_NOT_FOUND`
- `LAYER_NOT_FOUND`
- `UNSUPPORTED_OBJECT_TYPE`
- `EXPORT_FAILED`
- `SAVE_FAILED`
- `INKSCAPE_NOT_FOUND`
- `INKSCAPE_COMMAND_FAILED`
- `INKSCAPE_COMMAND_TIMEOUT`
- `TRACE_OUTPUT_NOT_FOUND`
- `TRACE_AUTOMATION_UNSUPPORTED`

## Rules
- Use stable uppercase snake case codes.
- Include short human-readable messages.
- Add `details` only when useful.
- Do not dump raw stack traces into user-facing tool output.
- Wrap lower-level failures into project-level errors.

## Examples

### No active document
```json
{
  "code": "NO_DOCUMENT_OPEN",
  "message": "No document is currently open"
}
```

### Bad argument
```json
{
  "code": "INVALID_ARGUMENT",
  "message": "Parameter 'outputPath' is required"
}
```

### Inkscape missing
```json
{
  "code": "INKSCAPE_NOT_FOUND",
  "message": "Inkscape executable was not found in PATH"
}
```
