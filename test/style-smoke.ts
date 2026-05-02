import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getActiveSession, setActiveSession } from "../src/domain/documentSession.js";
import { loadSvg } from "../src/svg/loadSvg.js";
import { saveSvg } from "../src/svg/saveSvg.js";
import { getObject } from "../src/tools/getObject.js";
import { setStyle } from "../src/tools/setStyle.js";
import { fixturePath } from "./fixtures.js";

async function main() {
  const session = await loadSvg(fixturePath("style-edge.svg"));
  setActiveSession(session);

  const before = await getObject({ objectId: "styled1" });
  if (before.object.style?.fill !== "#123456") throw new Error("Expected initial fill from style attribute");
  if (before.object.style?.stroke !== "#654321") throw new Error("Expected initial stroke from style attribute");
  if (before.object.style?.strokeWidth !== 3) throw new Error("Expected initial stroke width from style attribute");
  if (before.object.style?.opacity !== 0.7) throw new Error("Expected initial opacity from style attribute");

  await setStyle({ objectId: "styled1", fill: "#abcdef", strokeWidth: 5, opacity: 0.9 });

  const after = await getObject({ objectId: "styled1" });
  if (after.object.style?.fill !== "#abcdef") throw new Error("Expected updated fill");
  if (after.object.style?.stroke !== "#654321") throw new Error("Expected preserved stroke");
  if (after.object.style?.strokeWidth !== 5) throw new Error("Expected updated stroke width");
  if (after.object.style?.opacity !== 0.9) throw new Error("Expected updated opacity");

  const dir = await mkdtemp(join(tmpdir(), "inkscape-mcp-style-"));
  const output = join(dir, "style-output.svg");
  await saveSvg(getActiveSession(), output);
  const saved = await readFile(output, "utf8");

  if (!saved.includes('#abcdef')) throw new Error("Expected saved fill value");
  if (!saved.includes('#654321')) throw new Error("Expected saved stroke value");
  if (!saved.includes('stroke-width:5') && !saved.includes('stroke-width="5"')) throw new Error("Expected saved stroke-width value");
  if (!saved.includes('opacity:0.9') && !saved.includes('opacity="0.9"')) throw new Error("Expected saved opacity value");

  console.log("style smoke ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
