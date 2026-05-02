import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clearActiveSession } from "../src/domain/documentSession.js";
import { newDocument } from "../src/tools/newDocument.js";
import { createRect } from "../src/tools/createRect.js";
import { saveDocument } from "../src/tools/saveDocument.js";
import { exportPngTool } from "../src/tools/exportPng.js";
import { traceBitmapTool } from "../src/tools/traceBitmap.js";
import { listObjects } from "../src/tools/listObjects.js";
import { InkscapeMcpError } from "../src/types/errors.js";

async function main() {
  clearActiveSession();

  const dir = await mkdtemp(join(tmpdir(), "inkscape-mcp-trace-smoke-"));
  const svgPath = join(dir, "input.svg");
  const pngPath = join(dir, "input.png");
  const tracedPath = join(dir, "traced.svg");

  // Build a simple high-contrast SVG: black rect on white background
  await newDocument({ width: 100, height: 100 });
  await createRect({ x: 20, y: 20, width: 60, height: 60, style: { fill: "#000000" } });
  await saveDocument({ path: svgPath });

  // Export to PNG (requires Inkscape)
  await exportPngTool({ outputPath: pngPath });

  try {
    // --- trace_bitmap: default openResult: true ---
    const result = await traceBitmapTool({
      inputPath: pngPath,
      outputPath: tracedPath,
    });

    if (result.outputPath !== tracedPath) throw new Error(`trace_bitmap: wrong outputPath: ${result.outputPath}`);
    if (typeof result.documentId !== "string") throw new Error("trace_bitmap: missing documentId");
    if (typeof result.objectCount !== "number") throw new Error("trace_bitmap: missing objectCount");
    if (result.objectCount < 1) throw new Error(`trace_bitmap: expected at least 1 object, got ${result.objectCount}`);

    // The session should now be the traced SVG; list_objects should see path and/or image elements
    const all = await listObjects({ includeGroups: true });
    if (all.objects.length < 1) throw new Error(`trace_bitmap: expected objects in opened result, got ${all.objects.length}`);

    // Traced result must contain at least one path
    const paths = await listObjects({ type: "path" });
    if (paths.objects.length < 1) throw new Error(`trace_bitmap: expected at least 1 traced path, got ${paths.objects.length}`);

    // --- trace_bitmap: openResult: false should not replace active session ---
    const before = await listObjects({ type: "path" });
    const resultNoOpen = await traceBitmapTool({
      inputPath: pngPath,
      openResult: false,
    });

    if (!resultNoOpen.outputPath.endsWith("-traced.svg")) throw new Error(`trace_bitmap: unexpected fallback output path on openResult:false: ${resultNoOpen.outputPath}`);
    if (!resultNoOpen.fallbackUsed) throw new Error("trace_bitmap: expected fallbackUsed=true when outputPath omitted");
    if ("documentId" in resultNoOpen) throw new Error("trace_bitmap: unexpected documentId when openResult:false");

    // Active session should be unchanged (still the first traced SVG)
    const after = await listObjects({ type: "path" });
    if (after.objects.length !== before.objects.length) throw new Error("trace_bitmap: session changed unexpectedly when openResult:false");

    console.log("smoke:trace ok (trace supported in this runtime)");
  } catch (error) {
    if (error instanceof InkscapeMcpError && error.code === "TRACE_AUTOMATION_UNSUPPORTED") {
      console.log("smoke:trace ok (runtime reported TRACE_AUTOMATION_UNSUPPORTED honestly)");
      return;
    }
    throw error;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
