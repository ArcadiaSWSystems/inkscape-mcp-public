import { runInkscape } from "./runInkscape.js";

export async function exportPdf(inputPath: string, outputPath: string): Promise<void> {
  await runInkscape([inputPath, "--export-type=pdf", `--export-filename=${outputPath}`]);
}
