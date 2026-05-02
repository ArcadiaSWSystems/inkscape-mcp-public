import { copyFile } from "node:fs/promises";

export async function exportSvg(inputPath: string, outputPath: string): Promise<void> {
  await copyFile(inputPath, outputPath);
}
