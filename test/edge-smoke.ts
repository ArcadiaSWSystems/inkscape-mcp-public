import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setActiveSession, getActiveSession } from "../src/domain/documentSession.js";
import { loadSvg } from "../src/svg/loadSvg.js";
import { saveSvg } from "../src/svg/saveSvg.js";
import { listObjects } from "../src/tools/listObjects.js";
import { setText } from "../src/tools/setText.js";
import { fixturePath } from "./fixtures.js";

async function main() {
  const session = await loadSvg(fixturePath("grouped-text.svg"));
  setActiveSession(session);

  const listed = await listObjects({});
  const ids = listed.objects.map((item) => item.id);
  if (!ids.includes("group1")) throw new Error("Expected group1 in object list");
  if (!ids.includes("text2")) throw new Error("Expected text2 in object list");
  if (!ids.some((id) => id.startsWith("inkscape_mcp_generated_"))) {
    throw new Error("Expected generated id for anonymous rect");
  }

  const textObject = listed.objects.find((item) => item.id === "text2");
  if (!textObject) throw new Error("Expected text object");
  if (textObject.text !== "Hello World") throw new Error(`Expected joined tspan text, got: ${textObject.text}`);

  await setText({ objectId: "text2", text: "Updated edge text" });

  const dir = await mkdtemp(join(tmpdir(), "inkscape-mcp-edge-"));
  const output = join(dir, "edge-output.svg");
  await saveSvg(getActiveSession(), output);
  const saved = await readFile(output, "utf8");

  if (!saved.includes(">Updated edge text<")) throw new Error("Expected updated grouped text");
  if (saved.includes("<tspan>")) throw new Error("Expected tspans removed by simple text replacement");

  console.log("edge smoke ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
