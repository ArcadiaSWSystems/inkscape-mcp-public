import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clearActiveSession } from "../src/domain/documentSession.js";
import { newDocument } from "../src/tools/newDocument.js";
import { createRect } from "../src/tools/createRect.js";
import { createEllipse } from "../src/tools/createEllipse.js";
import { createLine } from "../src/tools/createLine.js";
import { createText } from "../src/tools/createText.js";
import { deleteObject } from "../src/tools/deleteObject.js";
import { listObjects } from "../src/tools/listObjects.js";
import { setStyle } from "../src/tools/setStyle.js";
import { saveDocument } from "../src/tools/saveDocument.js";

async function main() {
  clearActiveSession();

  // --- new_document ---
  const doc = await newDocument({ width: 800, height: 600 });
  if (doc.width !== 800) throw new Error(`Expected width 800, got ${doc.width}`);
  if (doc.height !== 600) throw new Error(`Expected height 600, got ${doc.height}`);
  if (doc.objectCount !== 1) throw new Error(`Expected 1 object (default layer group), got ${doc.objectCount}`);
  if (doc.layerCount !== 1) throw new Error(`Expected 1 layer, got ${doc.layerCount}`);
  if (!doc.dirty) throw new Error("Expected dirty=true on new document");

  // --- create_rect ---
  const rectResult = await createRect({
    x: 100, y: 100, width: 200, height: 120,
    style: { fill: "#ff6600", stroke: "#000000", strokeWidth: 2 },
  });
  if (!rectResult.created) throw new Error("createRect: no created object returned");
  if (rectResult.created.type !== "rect") throw new Error(`Expected type rect, got ${rectResult.created.type}`);
  const rectId = rectResult.created.id;
  if (!rectId.startsWith("mcp_rect_")) throw new Error(`Unexpected rect id: ${rectId}`);

  // --- create_ellipse ---
  const ellipseResult = await createEllipse({
    cx: 400, cy: 200, rx: 80, ry: 50,
    style: { fill: "#66ccff" },
  });
  if (!ellipseResult.created) throw new Error("createEllipse: no created object returned");
  if (ellipseResult.created.type !== "ellipse") throw new Error(`Expected type ellipse, got ${ellipseResult.created.type}`);
  const ellipseId = ellipseResult.created.id;

  // --- create_line ---
  const lineResult = await createLine({
    x1: 0, y1: 0, x2: 800, y2: 600,
    style: { stroke: "#333333", strokeWidth: 1 },
  });
  if (!lineResult.created) throw new Error("createLine: no created object returned");
  if (lineResult.created.type !== "line") throw new Error(`Expected type line, got ${lineResult.created.type}`);
  const lineId = lineResult.created.id;

  // --- create_text ---
  const textResult = await createText({
    x: 120, y: 90, text: "Hello from MCP",
    style: { fill: "#111111", fontSize: 32 },
  });
  if (!textResult.created) throw new Error("createText: no created object returned");
  if (textResult.created.type !== "text") throw new Error(`Expected type text, got ${textResult.created.type}`);

  // --- list_objects (default: layer groups excluded) ---
  const allObjects = await listObjects({});
  if (allObjects.objects.length !== 4) throw new Error(`Expected 4 objects (layer group excluded by default), got ${allObjects.objects.length}`);

  // --- list_objects with includeGroups: true shows layer group ---
  const withGroups = await listObjects({ includeGroups: true });
  if (withGroups.objects.length !== 5) throw new Error(`Expected 5 objects with includeGroups:true, got ${withGroups.objects.length}`);

  // --- list_objects filter by type ---
  const rects = await listObjects({ type: "rect" });
  if (rects.objects.length !== 1) throw new Error(`Expected 1 rect, got ${rects.objects.length}`);

  const texts = await listObjects({ type: "text" });
  if (texts.objects.length !== 1) throw new Error(`Expected 1 text, got ${texts.objects.length}`);

  // --- list_objects filter by ids ---
  const byIds = await listObjects({ ids: [rectId, textResult.created.id] });
  if (byIds.objects.length !== 2) throw new Error(`Expected 2 objects by ids, got ${byIds.objects.length}`);

  // --- bbox computed for ellipse ---
  const ellipseObj = allObjects.objects.find((o) => o.id === ellipseId);
  if (!ellipseObj) throw new Error("ellipse not found in list");
  if (ellipseObj.bbox?.x !== 320) throw new Error(`Expected ellipse bbox.x=320, got ${ellipseObj.bbox?.x}`);
  if (ellipseObj.bbox?.y !== 150) throw new Error(`Expected ellipse bbox.y=150, got ${ellipseObj.bbox?.y}`);
  if (ellipseObj.bbox?.width !== 160) throw new Error(`Expected ellipse bbox.width=160, got ${ellipseObj.bbox?.width}`);
  if (ellipseObj.bbox?.height !== 100) throw new Error(`Expected ellipse bbox.height=100, got ${ellipseObj.bbox?.height}`);

  // --- bbox computed for line ---
  const lineObj = allObjects.objects.find((o) => o.id === lineId);
  if (!lineObj) throw new Error("line not found in list");
  if (lineObj.bbox?.x !== 0) throw new Error(`Expected line bbox.x=0, got ${lineObj.bbox?.x}`);
  if (lineObj.bbox?.y !== 0) throw new Error(`Expected line bbox.y=0, got ${lineObj.bbox?.y}`);
  if (lineObj.bbox?.width !== 800) throw new Error(`Expected line bbox.width=800, got ${lineObj.bbox?.width}`);
  if (lineObj.bbox?.height !== 600) throw new Error(`Expected line bbox.height=600, got ${lineObj.bbox?.height}`);

  // --- set_style on created object ---
  await setStyle({ objectId: rectId, fill: "#00cc44" });
  const afterStyle = await listObjects({ ids: [rectId] });
  if (!afterStyle.objects[0]) throw new Error("rect not found after set_style");

  // --- delete_object ---
  const deleteResult = await deleteObject({ objectId: ellipseId });
  if (deleteResult.deleted !== ellipseId) throw new Error("deleteObject: wrong id returned");
  const afterDelete = await listObjects({});
  if (afterDelete.objects.length !== 3) throw new Error(`Expected 3 objects after delete, got ${afterDelete.objects.length}`);
  if (afterDelete.objects.some((o) => o.id === ellipseId)) throw new Error("Deleted object still in list");

  // --- delete_object: refuse to delete layer group ---
  let layerDeleteError: string | null = null;
  try {
    await deleteObject({ objectId: "layer1" });
  } catch (e) {
    layerDeleteError = e instanceof Error ? e.message : String(e);
  }
  if (!layerDeleteError) throw new Error("Expected error when deleting layer group");

  // --- save_document ---
  const dir = await mkdtemp(join(tmpdir(), "inkscape-mcp-create-test-"));
  const outputPath = join(dir, "created.svg");
  const saved = await saveDocument({ path: outputPath });
  if (saved.dirty) throw new Error("Expected dirty=false after save");

  const svgContent = await readFile(outputPath, "utf8");
  if (!svgContent.includes("<rect")) throw new Error("Saved SVG missing <rect>");
  if (svgContent.includes(`id="${ellipseId}"`)) throw new Error("Deleted ellipse should not be in saved SVG");
  if (!svgContent.includes("<line")) throw new Error("Saved SVG missing <line>");
  if (!svgContent.includes("<text")) throw new Error("Saved SVG missing <text>");
  if (!svgContent.includes("Hello from MCP")) throw new Error("Saved SVG missing text content");
  if (!svgContent.includes("#00cc44")) throw new Error("Saved SVG missing updated fill");

  console.log("smoke:create ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
