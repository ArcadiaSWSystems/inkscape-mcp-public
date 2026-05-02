import { asArray } from "./shared.js";
import type { XmlNode } from "./xml.js";

export interface NodeLocation {
  parent: XmlNode;
  tag: string;
  index: number;
}

export function findNodeParent(node: XmlNode, targetId: string): NodeLocation | null {
  for (const [tag, value] of Object.entries(node)) {
    if (tag === "#text" || typeof value !== "object" || value === null) continue;
    const entries = asArray(value as XmlNode | XmlNode[]);

    const idx = entries.findIndex(
      (e) => e && typeof e === "object" && (e as XmlNode).id === targetId,
    );

    if (idx !== -1) {
      return { parent: node, tag, index: idx };
    }

    for (const entry of entries) {
      if (!entry || typeof entry !== "object") continue;
      const result = findNodeParent(entry as XmlNode, targetId);
      if (result) return result;
    }
  }
  return null;
}

// Move target to last position among same-tag siblings, and move its tag key to
// the end of the parent's key order. In SVG, later elements render on top.
export function reorderNodeToFront(loc: NodeLocation): void {
  const { parent, tag, index } = loc;
  const entries = asArray(parent[tag] as XmlNode | XmlNode[]);

  if (entries.length > 1) {
    const [moved] = entries.splice(index, 1);
    entries.push(moved);
    parent[tag] = entries;
  }

  const value = parent[tag];
  delete parent[tag];
  parent[tag] = value;
}

// Move target to first position among same-tag siblings, and move its tag key to
// just after attribute keys in the parent's key order. In SVG, earlier elements render behind.
export function reorderNodeToBack(loc: NodeLocation): void {
  const { parent, tag, index } = loc;
  const entries = asArray(parent[tag] as XmlNode | XmlNode[]);

  if (entries.length > 1) {
    const [moved] = entries.splice(index, 1);
    entries.unshift(moved);
    parent[tag] = entries;
  }

  const value = parent[tag];
  const allEntries = Object.entries(parent);
  const attrEntries = allEntries.filter(([k, v]) => k !== tag && (typeof v !== "object" || v === null));
  const elemEntries = allEntries.filter(([k, v]) => k !== tag && typeof v === "object" && v !== null);

  for (const k of Object.keys(parent)) delete parent[k];
  for (const [k, v] of attrEntries) parent[k] = v;
  parent[tag] = value;
  for (const [k, v] of elemEntries) parent[k] = v;
}
