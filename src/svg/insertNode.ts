import { InkscapeMcpError } from "../types/errors.js";
import { asArray } from "./shared.js";
import type { XmlNode } from "./xml.js";

export function findLayerNode(svg: XmlNode, layerId?: string): XmlNode {
  const groups = asArray(svg.g as XmlNode | XmlNode[] | undefined);
  if (layerId) {
    const layer = groups.find((g) => g.id === layerId && g["inkscape:groupmode"] === "layer");
    if (!layer) throw new InkscapeMcpError("LAYER_NOT_FOUND", `Layer '${layerId}' not found`, { layerId });
    return layer;
  }
  const defaultLayer = groups.find((g) => g["inkscape:groupmode"] === "layer");
  return defaultLayer ?? svg;
}

export function insertNodeIntoParent(parent: XmlNode, tag: string, node: XmlNode): void {
  const existing = asArray(parent[tag] as XmlNode | XmlNode[] | undefined);
  parent[tag] = existing.length === 0 ? node : [...existing, node];
}
