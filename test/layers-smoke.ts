import { setActiveSession } from "../src/domain/documentSession.js";
import { loadSvg } from "../src/svg/loadSvg.js";
import { listLayers } from "../src/tools/listLayers.js";
import { listObjects } from "../src/tools/listObjects.js";
import { fixturePath } from "./fixtures.js";

async function main() {
  const session = await loadSvg(fixturePath("transforms-and-layers.svg"));
  setActiveSession(session);

  const layers = await listLayers();
  if (layers.layers.length !== 2) throw new Error(`Expected 2 layers, got ${layers.layers.length}`);
  if (layers.layers[0]?.id !== "layer1") throw new Error("Expected layer1 first");
  if (layers.layers[1]?.id !== "layer2") throw new Error("Expected layer2 second");

  const allObjects = await listObjects({});
  const ids = allObjects.objects.map((item) => item.id);
  if (!ids.includes("shapeGroup")) throw new Error("Expected shapeGroup listed");
  if (!ids.includes("bg1")) throw new Error("Expected bg1 listed");
  if (!ids.includes("circle1")) throw new Error("Expected circle1 listed");
  if (!ids.includes("card1")) throw new Error("Expected card1 listed");

  const layer2Objects = await listObjects({ layerId: "layer2" });
  const layer2Ids = layer2Objects.objects.map((item) => item.id);
  if (!layer2Ids.includes("shapeGroup")) throw new Error("Expected shapeGroup in layer2 list");
  if (!layer2Ids.includes("circle1")) throw new Error("Expected circle1 in layer2 list");
  if (!layer2Ids.includes("card1")) throw new Error("Expected card1 in layer2 list");
  if (layer2Ids.includes("bg1")) throw new Error("Did not expect bg1 in layer2 list");

  const rects = await listObjects({ type: "rect" });
  const rectIds = rects.objects.map((item) => item.id);
  if (!rectIds.includes("bg1") || !rectIds.includes("card1")) {
    throw new Error("Expected both rects in rect filter");
  }
  if (rectIds.includes("shapeGroup")) throw new Error("Did not expect group in rect filter");

  console.log("layers smoke ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
