import { access, mkdtemp } from "node:fs/promises";
import { constants } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setActiveSession } from "../src/domain/documentSession.js";
import { loadSvg } from "../src/svg/loadSvg.js";
import { exportPngTool } from "../src/tools/exportPng.js";

async function main() {
  const source = join(process.cwd(), "examples/basic.svg");
  const session = await loadSvg(source);
  setActiveSession(session);

  const dir = await mkdtemp(join(tmpdir(), "inkscape-mcp-export-"));
  const output = join(dir, "output.png");

  await exportPngTool({ outputPath: output });
  await access(output, constants.F_OK);

  console.log("export smoke ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
