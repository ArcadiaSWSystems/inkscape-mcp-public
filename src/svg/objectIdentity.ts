import type { XmlNode } from "./xml.js";
import { asArray } from "./shared.js";

let generatedIdCounter = 0;
let createdIdCounter = 0;

function nextGeneratedId() {
  generatedIdCounter += 1;
  return `inkscape_mcp_generated_${generatedIdCounter}`;
}

export function generateObjectId(type: string): string {
  createdIdCounter += 1;
  return `mcp_${type}_${createdIdCounter}`;
}

export function ensureObjectIds(node: XmlNode): void {
  for (const [tag, value] of Object.entries(node)) {
    if (tag === "#text" || typeof value !== "object" || value === null) continue;
    const entries = asArray(value as XmlNode | XmlNode[]);
    for (const entry of entries) {
      if (!entry || typeof entry !== "object") continue;
      const child = entry as XmlNode;
      if (isDrawableNode(tag) && typeof child.id !== "string") {
        child.id = nextGeneratedId();
      }
      ensureObjectIds(child);
    }
  }
}

function isDrawableNode(tag: string): boolean {
  return ![
    "svg",
    "defs",
    "metadata",
    "namedview",
    "sodipodi:namedview",
    "title",
    "desc",
  ].includes(tag);
}
