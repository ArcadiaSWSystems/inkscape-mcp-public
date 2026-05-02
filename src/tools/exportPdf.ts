import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { getActiveSession } from "../domain/documentSession.js";
import { exportPdf } from "../inkscape/exportPdf.js";

export const exportPdfSchema = {
  outputPath: z.string(),
};

export async function exportPdfTool(input: { outputPath: string }) {
  const session = getActiveSession();
  const dir = await mkdtemp(join(tmpdir(), "inkscape-mcp-"));
  const tempInput = join(dir, "document.svg");
  await writeFile(tempInput, session.svgText, "utf8");
  await exportPdf(tempInput, input.outputPath);
  return {
    documentId: session.documentId,
    outputPath: input.outputPath,
  };
}
