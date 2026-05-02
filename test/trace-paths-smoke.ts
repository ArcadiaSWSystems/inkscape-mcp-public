import { mkdtemp, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clearActiveSession } from "../src/domain/documentSession.js";
import { newDocument } from "../src/tools/newDocument.js";
import { createRect } from "../src/tools/createRect.js";
import { saveDocument } from "../src/tools/saveDocument.js";
import { exportPngTool } from "../src/tools/exportPng.js";
import { traceBitmapTool } from "../src/tools/traceBitmap.js";

async function main() {
  clearActiveSession();

  const dir = await mkdtemp(join(tmpdir(), "inkscape-mcp-trace-paths-"));
  const svgPath = join(dir, "input.svg");
  const pngPath = join(dir, "input.png");

  await newDocument({ width: 100, height: 100 });
  await createRect({ x: 20, y: 20, width: 60, height: 60, style: { fill: "#000000" } });
  await saveDocument({ path: svgPath });
  await exportPngTool({ outputPath: pngPath });

  const traced = await traceBitmapTool({ inputPath: pngPath, openResult: false });
  if (!traced.fallbackUsed) throw new Error("Expected fallbackUsed=true when outputPath is omitted");
  if (!traced.outputPath.endsWith("-traced.svg")) throw new Error(`Unexpected fallback output path: ${traced.outputPath}`);
  await stat(traced.outputPath);

  console.log("trace-paths smoke ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
