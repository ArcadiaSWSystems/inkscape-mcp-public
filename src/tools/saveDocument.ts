import { z } from "zod";
import { getActiveSession, setActiveSession } from "../domain/documentSession.js";
import { InkscapeMcpError } from "../types/errors.js";
import { saveSvg } from "../svg/saveSvg.js";

export const saveDocumentSchema = {
  path: z.string().optional(),
};

export async function saveDocument(input: { path?: string }) {
  const session = getActiveSession();
  const outputPath = input.path ?? session.sourcePath;
  if (!outputPath) {
    throw new InkscapeMcpError("INVALID_ARGUMENT", "Parameter 'path' is required when no source path exists");
  }

  await saveSvg(session, outputPath);
  const updated = { ...session, sourcePath: outputPath, dirty: false };
  setActiveSession(updated);
  return {
    documentId: updated.documentId,
    savedPath: outputPath,
    dirty: updated.dirty,
  };
}
