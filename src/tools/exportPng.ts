import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { getActiveSession } from "../domain/documentSession.js";
import { exportPng } from "../inkscape/exportPng.js";

export const exportPngSchema = {
  outputPath: z.string(),
  width: z.number().optional(),
  height: z.number().optional(),
  scale: z.number().optional(),
};

export async function exportPngTool(input: { outputPath: string }) {
  const session = getActiveSession();
  const dir = await mkdtemp(join(tmpdir(), "inkscape-mcp-"));
  const tempInput = join(dir, "document.svg");
  await writeFile(tempInput, session.svgText, "utf8");
  await exportPng(tempInput, input.outputPath);
  return {
    documentId: session.documentId,
    outputPath: input.outputPath,
  };
}
