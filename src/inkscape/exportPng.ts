import { runInkscape } from "./runInkscape.js";

export async function exportPng(inputPath: string, outputPath: string): Promise<void> {
  await runInkscape([inputPath, `--export-filename=${outputPath}`]);
}
