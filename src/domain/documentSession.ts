import { InkscapeMcpError } from "../types/errors.js";
import type { DocumentSession } from "../types/models.js";
import { setPreviewSession } from "./livePreview.js";

let activeSession: DocumentSession | null = null;

export function setActiveSession(session: DocumentSession): void {
  activeSession = session;
  setPreviewSession(session);
}

export function getActiveSession(): DocumentSession {
  if (!activeSession) {
    throw new InkscapeMcpError("NO_DOCUMENT_OPEN", "No document is currently open");
  }

  return activeSession;
}

export function clearActiveSession(): void {
  activeSession = null;
  setPreviewSession(null);
}
