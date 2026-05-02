import type { DocumentSession, ObjectDetail } from "../types/models.js";
import type { XmlNode } from "./xml.js";
import { xmlBuilder } from "./xml.js";
import { collectLayers, collectObjects, parseNumber } from "./shared.js";

export function rebuildSessionFromSvgRoot(previous: DocumentSession, svg: XmlNode): DocumentSession {
  const layers = collectLayers(svg);
  const objects: ObjectDetail[] = [];
  collectObjects(svg, undefined, objects);

  return {
    ...previous,
    svgText: xmlBuilder.build({ svg }),
    metadata: {
      width: parseNumber(svg.width),
      height: parseNumber(svg.height),
      viewBox: typeof svg.viewBox === "string" ? svg.viewBox : undefined,
      layerCount: layers.length,
      objectCount: objects.length,
    },
    layers,
    objects,
    dirty: true,
  };
}
