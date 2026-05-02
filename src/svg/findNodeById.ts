import type { XmlNode } from "./xml.js";
import { asArray } from "./shared.js";

export function findNodeById(node: XmlNode, targetId: string): XmlNode | null {
  if (node.id === targetId) {
    return node;
  }

  for (const [tag, value] of Object.entries(node)) {
    if (tag === "#text" || typeof value !== "object" || value === null) continue;
    const entries = asArray(value as XmlNode | XmlNode[]);
    for (const entry of entries) {
      if (!entry || typeof entry !== "object") continue;
      const found = findNodeById(entry as XmlNode, targetId);
      if (found) return found;
    }
  }

  return null;
}
