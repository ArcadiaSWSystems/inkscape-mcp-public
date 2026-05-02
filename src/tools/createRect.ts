import { z } from "zod";
import { getActiveSession, setActiveSession } from "../domain/documentSession.js";
import { insertNodeIntoParent, findLayerNode } from "../svg/insertNode.js";
import { generateObjectId } from "../svg/objectIdentity.js";
import { rebuildSessionFromSvgRoot } from "../svg/rebuildSession.js";
import { applyStyleToNode } from "../svg/shared.js";
import { xmlParser, type XmlNode } from "../svg/xml.js";
import { InkscapeMcpError } from "../types/errors.js";

export const createRectSchema = {
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  style: z.object({
    fill: z.string().optional(),
    stroke: z.string().optional(),
    strokeWidth: z.number().optional(),
    opacity: z.number().optional(),
  }).optional(),
  layerId: z.string().optional(),
  id: z.string().optional(),
};

export async function createRect(input: {
  x: number;
  y: number;
  width: number;
  height: number;
  style?: { fill?: string; stroke?: string; strokeWidth?: number; opacity?: number };
  layerId?: string;
  id?: string;
}) {
  const session = getActiveSession();
  const parsed = xmlParser.parse(session.svgText) as { svg?: XmlNode };
  if (!parsed.svg) throw new InkscapeMcpError("DOCUMENT_PARSE_FAILED", "Root <svg> element not found");

  const objectId = input.id ?? generateObjectId("rect");
  const node: XmlNode = {
    id: objectId,
    x: String(input.x),
    y: String(input.y),
    width: String(input.width),
    height: String(input.height),
  };
  if (input.style) applyStyleToNode(node, input.style);

  const parent = findLayerNode(parsed.svg, input.layerId);
  insertNodeIntoParent(parent, "rect", node);

  const newSession = rebuildSessionFromSvgRoot(session, parsed.svg);
  setActiveSession(newSession);

  const created = newSession.objects.find((o) => o.id === objectId);
  return { documentId: newSession.documentId, created, dirty: newSession.dirty };
}
