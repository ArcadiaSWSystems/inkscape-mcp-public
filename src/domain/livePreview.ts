import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { DocumentSession } from "../types/models.js";
import type { PreviewActionEvent, PreviewSnapshot } from "../types/preview.js";

let enabled = false;
let host = "127.0.0.1";
let preferredPort = 43191;
let server: ReturnType<typeof createServer> | null = null;
let boundPort: number | null = null;
let nextEventId = 1;
const maxRecentActions = 100;
let recentActions: PreviewActionEvent[] = [];
let currentSession: DocumentSession | null = null;

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function previewHtml(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>inkscape-mcp live preview</title>
  <style>
    :root {
      color-scheme: dark;
      --bg: #0f1117;
      --panel: #161a22;
      --panel-2: #1d2330;
      --muted: #9aa4b2;
      --text: #e8edf3;
      --accent: #63a4ff;
      --ok: #52c47a;
      --warn: #f5c451;
      --err: #ff7373;
      --border: #2a3140;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
      background: var(--bg);
      color: var(--text);
      display: grid;
      grid-template-columns: minmax(320px, 420px) 1fr;
      min-height: 100vh;
    }
    aside, main { padding: 20px; }
    aside { border-right: 1px solid var(--border); background: var(--panel); }
    main { background: #0d1016; }
    h1 { margin: 0 0 12px; font-size: 20px; }
    h2 { margin: 18px 0 10px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); }
    .card {
      background: var(--panel-2);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px;
      margin-bottom: 12px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .label { color: var(--muted); font-size: 12px; margin-bottom: 4px; }
    .value { font-size: 14px; word-break: break-word; }
    .event {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
      margin-bottom: 10px;
      background: rgba(255,255,255,0.01);
    }
    .event-head {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: baseline;
    }
    .tool { font-weight: 600; }
    .time { color: var(--muted); font-size: 12px; }
    .summary { margin-top: 6px; font-size: 14px; }
    .badge {
      display: inline-block;
      margin-top: 8px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 12px;
      border: 1px solid var(--border);
    }
    .badge.ok { color: var(--ok); }
    .badge.err { color: var(--err); }
    .empty {
      color: var(--muted);
      font-style: italic;
    }
    .preview-wrap {
      height: calc(100vh - 40px);
      border: 1px solid var(--border);
      border-radius: 14px;
      overflow: hidden;
      background: white;
    }
    iframe {
      width: 100%;
      height: 100%;
      border: 0;
      background: white;
    }
    .hint {
      color: var(--muted);
      font-size: 13px;
      line-height: 1.5;
    }
    code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
    }
    @media (max-width: 960px) {
      body { grid-template-columns: 1fr; }
      aside { border-right: 0; border-bottom: 1px solid var(--border); }
      .preview-wrap { height: 70vh; }
    }
  </style>
</head>
<body>
  <aside>
    <h1>inkscape-mcp live preview</h1>
    <div class="hint">Watch the active document update while the agent works. The panel refreshes automatically after mutating tool calls.</div>

    <h2>Document</h2>
    <div id="document-card" class="card empty">No active document yet.</div>

    <h2>Recent actions</h2>
    <div id="events" class="empty">No actions recorded yet.</div>
  </aside>

  <main>
    <div class="preview-wrap">
      <iframe id="preview-frame" src="/preview.svg" title="SVG preview"></iframe>
    </div>
  </main>

  <script>
    let lastSvgVersion = "";

    function renderDocument(snapshot) {
      const card = document.getElementById('document-card');
      if (!snapshot.documentOpen || !snapshot.metadata) {
        card.className = 'card empty';
        card.textContent = 'No active document yet.';
        return;
      }
      card.className = 'card';
      card.innerHTML = [
        '<div class="meta-grid">',
        '<div><div class="label">Document</div><div class="value">' + (snapshot.documentId ?? 'active') + '</div></div>',
        '<div><div class="label">Dirty</div><div class="value">' + (snapshot.dirty ? 'yes' : 'no') + '</div></div>',
        '<div><div class="label">Source path</div><div class="value">' + (snapshot.sourcePath ? snapshot.sourcePath : '&lt;unsaved&gt;') + '</div></div>',
        '<div><div class="label">ViewBox</div><div class="value">' + (snapshot.metadata.viewBox ?? '&lt;none&gt;') + '</div></div>',
        '<div><div class="label">Size</div><div class="value">' + (snapshot.metadata.width ?? '?') + ' × ' + (snapshot.metadata.height ?? '?') + '</div></div>',
        '<div><div class="label">Layers / Objects</div><div class="value">' + snapshot.metadata.layerCount + ' / ' + snapshot.metadata.objectCount + '</div></div>',
        '</div>'
      ].join('');
    }

    function renderEvents(events) {
      const container = document.getElementById('events');
      if (!events || events.length === 0) {
        container.className = 'empty';
        container.textContent = 'No actions recorded yet.';
        return;
      }
      container.className = '';
      container.innerHTML = events.map((event) => [
        '<div class="event">',
        '<div class="event-head">',
        '<div class="tool">' + event.tool + '</div>',
        '<div class="time">' + new Date(event.timestamp).toLocaleTimeString() + '</div>',
        '</div>',
        '<div class="summary">' + event.summary + '</div>',
        '<div class="badge ' + (event.success ? 'ok' : 'err') + '">' + (event.success ? 'ok' : 'error') + ' · ' + event.kind + '</div>',
        '</div>'
      ].join('')).join('');
    }

    async function refresh() {
      try {
        const response = await fetch('/api/state', { cache: 'no-store' });
        const snapshot = await response.json();
        renderDocument(snapshot);
        renderEvents(snapshot.recentActions || []);
        const svgVersion = snapshot.documentOpen ? [snapshot.documentId, snapshot.dirty, snapshot.metadata?.objectCount, snapshot.recentActions?.[0]?.id ?? 0].join(':') : 'none';
        if (svgVersion !== lastSvgVersion) {
          lastSvgVersion = svgVersion;
          const frame = document.getElementById('preview-frame');
          frame.src = '/preview.svg?ts=' + Date.now();
        }
      } catch (error) {
        console.error(error);
      }
    }

    refresh();
    setInterval(refresh, 1000);
  </script>
</body>
</html>`;
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload, null, 2));
}

function servePreviewSvg(res: ServerResponse) {
  if (!currentSession) {
    res.statusCode = 404;
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.end(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="100%" height="100%" fill="#f8fafc"/><text x="40" y="80" font-family="system-ui, sans-serif" font-size="28" fill="#334155">No active document yet</text><text x="40" y="120" font-family="system-ui, sans-serif" font-size="18" fill="#64748b">Open or create a document and it will appear here.</text></svg>`);
    return;
  }

  res.statusCode = 200;
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(currentSession.svgText);
}

function handleRequest(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? "/", `http://${host}:${boundPort ?? preferredPort}`);
  if (url.pathname === "/") {
    res.statusCode = 200;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(previewHtml());
    return;
  }
  if (url.pathname === "/preview.svg") {
    servePreviewSvg(res);
    return;
  }
  if (url.pathname === "/api/state") {
    sendJson(res, 200, getPreviewSnapshot());
    return;
  }
  sendJson(res, 404, { error: "not_found" });
}

export async function initLivePreview(options?: { enabled?: boolean; host?: string; port?: number }) {
  enabled = options?.enabled ?? false;
  host = options?.host ?? host;
  preferredPort = options?.port ?? preferredPort;

  if (!enabled) return;
  if (server) return;

  server = createServer(handleRequest);
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(preferredPort, host, () => resolve());
  });

  const address = server.address();
  if (address && typeof address === "object") {
    boundPort = (address as AddressInfo).port;
  }

  process.stderr.write(`inkscape-mcp live preview ready at ${getPreviewUrl()}\n`);
}

export function isLivePreviewEnabled(): boolean {
  return enabled;
}

export function getPreviewUrl(): string | undefined {
  if (!enabled || boundPort === null) return undefined;
  return `http://${host}:${boundPort}/`;
}

export function setPreviewSession(session: DocumentSession | null): void {
  currentSession = session;
}

export function recordPreviewAction(event: Omit<PreviewActionEvent, "id" | "timestamp">): void {
  const fullEvent: PreviewActionEvent = {
    ...event,
    id: nextEventId++,
    timestamp: new Date().toISOString(),
  };
  recentActions = [fullEvent, ...recentActions].slice(0, maxRecentActions);
}

export function getPreviewSnapshot(): PreviewSnapshot {
  return {
    documentOpen: !!currentSession,
    documentId: currentSession?.documentId,
    sourcePath: currentSession?.sourcePath,
    dirty: currentSession?.dirty,
    metadata: currentSession?.metadata,
    svgText: currentSession?.svgText,
    recentActions,
    previewEnabled: enabled,
    previewUrl: getPreviewUrl(),
  };
}
