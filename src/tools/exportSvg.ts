import { z } from "zod";
import { getActiveSession } from "../domain/documentSession.js";
import { saveSvg } from "../svg/saveSvg.js";

export const exportSvgSchema = {
  outputPath: z.string(),
};

export async function exportSvgTool(input: { outputPath: string }) {
  const session = getActiveSession();
  await saveSvg(session, input.outputPath);
  return {
    documentId: session.documentId,
    outputPath: input.outputPath,
  };
}
