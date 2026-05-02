import { asArray } from "./shared.js";
import type { XmlNode } from "./xml.js";

export function removeNodeById(node: XmlNode, targetId: string): boolean {
  for (const [tag, value] of Object.entries(node)) {
    if (tag === "#text" || typeof value !== "object" || value === null) continue;
    const entries = asArray(value as XmlNode | XmlNode[]);

    const matchIdx = entries.findIndex(
      (e) => e && typeof e === "object" && (e as XmlNode).id === targetId,
    );

    if (matchIdx !== -1) {
      const remaining = entries.filter((_, i) => i !== matchIdx);
      if (remaining.length === 0) {
        delete node[tag];
      } else if (remaining.length === 1) {
        node[tag] = remaining[0];
      } else {
        node[tag] = remaining;
      }
      return true;
    }

    for (const entry of entries) {
      if (!entry || typeof entry !== "object") continue;
      if (removeNodeById(entry as XmlNode, targetId)) return true;
    }
  }
  return false;
}
