import { z } from "zod";
import { setActiveSession } from "../domain/documentSession.js";
import { loadSvg } from "../svg/loadSvg.js";

export const openDocumentSchema = {
  path: z.string(),
};

export async function openDocument(input: { path: string }) {
  const session = await loadSvg(input.path);
  setActiveSession(session);
  return {
    documentId: session.documentId,
    sourcePath: session.sourcePath,
    width: session.metadata.width,
    height: session.metadata.height,
    viewBox: session.metadata.viewBox,
    layerCount: session.metadata.layerCount,
    objectCount: session.metadata.objectCount,
    dirty: session.dirty,
  };
}
