import { writeFile } from "node:fs/promises";
import type { DocumentSession } from "../types/models.js";

export async function saveSvg(session: DocumentSession, outputPath: string): Promise<void> {
  await writeFile(outputPath, session.svgText, "utf8");
}
