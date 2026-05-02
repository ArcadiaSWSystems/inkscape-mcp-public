import { getPreviewUrl, isLivePreviewEnabled, recordPreviewAction } from "./livePreview.js";

export function summarizeObjectId(details?: Record<string, unknown>): string | undefined {
  const objectId = details?.objectId;
  return typeof objectId === "string" ? objectId : undefined;
}

export function captureAction(event: {
  tool: string;
  kind: "mutation" | "document" | "export" | "trace" | "inspect";
  summary: string;
  details?: Record<string, unknown>;
  success?: boolean;
}) {
  if (!isLivePreviewEnabled()) return;
  recordPreviewAction({
    tool: event.tool,
    kind: event.kind,
    summary: event.summary,
    details: event.details,
    success: event.success ?? true,
  });
}

export function appendPreviewMetadata<T extends Record<string, unknown>>(payload: T): T & { preview?: { enabled: boolean; url?: string } } {
  if (!isLivePreviewEnabled()) {
    return payload as T & { preview?: { enabled: boolean; url?: string } };
  }

  return {
    ...payload,
    preview: {
      enabled: true,
      url: getPreviewUrl(),
    },
  };
}
