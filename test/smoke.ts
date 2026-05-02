import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setActiveSession } from "../src/domain/documentSession.js";
import { loadSvg } from "../src/svg/loadSvg.js";
import { saveSvg } from "../src/svg/saveSvg.js";
import { setStyle } from "../src/tools/setStyle.js";
import { setText } from "../src/tools/setText.js";
import { setTransform } from "../src/tools/setTransform.js";

async function main() {
  const source = join(process.cwd(), "examples/basic.svg");
  const session = await loadSvg(source);
  setActiveSession(session);

  await setStyle({ objectId: "rect1", fill: "#00ff00", opacity: 0.5 });
  await setTransform({ objectId: "rect1", x: 33, y: 44, width: 90, height: 70 });
  await setText({ objectId: "text1", text: "Updated" });

  const dir = await mkdtemp(join(tmpdir(), "inkscape-mcp-test-"));
  const output = join(dir, "output.svg");
  const { getActiveSession } = await import("../src/domain/documentSession.js");
  await saveSvg(getActiveSession(), output);

  const saved = await readFile(output, "utf8");

  if (!saved.includes('#00ff00')) throw new Error('Expected updated fill');
  if (!saved.includes('opacity="0.5"')) throw new Error('Expected updated opacity');
  if (!saved.includes('x="33"')) throw new Error('Expected updated x');
  if (!saved.includes('y="44"')) throw new Error('Expected updated y');
  if (!saved.includes('width="90"')) throw new Error('Expected updated width');
  if (!saved.includes('height="70"')) throw new Error('Expected updated height');
  if (!saved.includes('>Updated<')) throw new Error('Expected updated text');

  console.log('smoke ok');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
