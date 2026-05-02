# Client Config Examples

How to wire inkscape-mcp into common MCP clients.

The server communicates over stdio — your MCP client launches it as a subprocess.

---

## Recommended: npx (no clone required)

Once the package is published on npm, this is the simplest config for any client:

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

`-y` skips the npx confirmation prompt. npx downloads and caches the package automatically on first run.

---

## Claude Desktop

**Optional convenience helper: use the Claude Desktop install script**

```bash
npm run install-mcp
```

This builds the project and writes the config entry to the Claude Desktop config location for your OS. Restart Claude Desktop after running it.

---

Config file location by platform:

- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows (Store app):** `%LOCALAPPDATA%\Packages\Claude_<id>\LocalCache\Roaming\Claude\claude_desktop_config.json`
- **Windows (direct install):** `%APPDATA%\Claude\claude_desktop_config.json`
- **Linux:** `~/.config/Claude/claude_desktop_config.json`

To find the exact path on Windows, open Claude Desktop → Settings → Developer → Edit Config.

**Via npx (recommended once published):**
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

**From cloned source — macOS/Linux:**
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

**From cloned source — Windows:**
```json
{
  "mcpServers": {
    "inkscape-mcp": {
      "command": "node",
      "args": ["C:\\absolute\\path\\to\\inkscape-mcp\\dist\\server.js"]
    }
  }
}
```

Build first: `npm install && npm run build` inside the repo.

**Dev mode (active development only):**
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

---

## Cursor

Add to your Cursor MCP settings (`.cursor/mcp.json` or global MCP config):

**Via npx:**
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

**From source:**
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

---

## Generic MCP client

Any client that supports the MCP stdio transport can launch the server with:

```
command: npx
args: ["-y", "inkscape-mcp"]
```

Or from a cloned build:
```
command: node
args: ["/absolute/path/to/inkscape-mcp/dist/server.js"]
```

---

## Verifying the connection

After connecting, the client should discover these 20 tools:

```
new_document, open_document, save_document,
export_svg, export_png, export_pdf,
list_layers, list_objects, get_object,
create_rect, create_ellipse, create_line, create_text,
delete_object,
set_transform, set_style, set_text,
bring_to_front, send_to_back,
trace_bitmap
```

Quick sanity check — ask the agent to:
```
Call new_document with width 400 and height 300, then list_objects.
```

Expected: zero objects (layer group excluded by default). With `includeGroups: true`: one object.

---

## Notes

- When using `npx`, the server starts slightly slower on first run (package download), then uses the cache.
- `export_png`, `export_pdf`, and `trace_bitmap` require Inkscape — see [`LIMITATIONS.md`](LIMITATIONS.md).
- Inkscape detection order: `INKSCAPE_PATH` env var → PATH → platform fallbacks (macOS app bundle, Windows Program Files, Linux `/usr/bin` and `/usr/local/bin`).
- To override: `INKSCAPE_PATH=/your/inkscape node dist/server.js`
- To confirm the server version: `npx inkscape-mcp --version`
