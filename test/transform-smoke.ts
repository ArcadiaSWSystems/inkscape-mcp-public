import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getActiveSession, setActiveSession } from "../src/domain/documentSession.js";
import { loadSvg } from "../src/svg/loadSvg.js";
import { saveSvg } from "../src/svg/saveSvg.js";
import { setTransform } from "../src/tools/setTransform.js";
import { fixturePath } from "./fixtures.js";

async function main() {
  const session = await loadSvg(fixturePath("transforms-and-layers.svg"));
  setActiveSession(session);

  await setTransform({ objectId: "card1", x: 140, y: 160, width: 90, height: 45, rotation: 12 });

  const updated = getActiveSession().objects.find((item) => item.id === "card1");
  if (!updated) throw new Error("Expected card1 after transform");
  if (updated.transform?.x !== 140) throw new Error(`Expected x 140, got ${updated.transform?.x}`);
  if (updated.transform?.y !== 160) throw new Error(`Expected y 160, got ${updated.transform?.y}`);
  if (updated.transform?.width !== 90) throw new Error(`Expected width 90, got ${updated.transform?.width}`);
  if (updated.transform?.height !== 45) throw new Error(`Expected height 45, got ${updated.transform?.height}`);

  const dir = await mkdtemp(join(tmpdir(), "inkscape-mcp-transform-"));
  const output = join(dir, "transform-output.svg");
  await saveSvg(getActiveSession(), output);
  const saved = await readFile(output, "utf8");

  if (!saved.includes('x="140"')) throw new Error("Expected updated x");
  if (!saved.includes('y="160"')) throw new Error("Expected updated y");
  if (!saved.includes('width="90"')) throw new Error("Expected updated width");
  if (!saved.includes('height="45"')) throw new Error("Expected updated height");
  if (!saved.includes('transform="rotate(12)"')) throw new Error("Expected updated rotation");

  console.log("transform smoke ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
