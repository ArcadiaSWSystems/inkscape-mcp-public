import { z } from "zod";
import { getActiveSession, setActiveSession } from "../domain/documentSession.js";
import { insertNodeIntoParent, findLayerNode } from "../svg/insertNode.js";
import { generateObjectId } from "../svg/objectIdentity.js";
import { rebuildSessionFromSvgRoot } from "../svg/rebuildSession.js";
import { applyStyleToNode } from "../svg/shared.js";
import { xmlParser, type XmlNode } from "../svg/xml.js";
import { InkscapeMcpError } from "../types/errors.js";

export const createLineSchema = {
  x1: z.number(),
  y1: z.number(),
  x2: z.number(),
  y2: z.number(),
  style: z.object({
    stroke: z.string().optional(),
    strokeWidth: z.number().optional(),
    opacity: z.number().optional(),
  }).optional(),
  layerId: z.string().optional(),
  id: z.string().optional(),
};

export async function createLine(input: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  style?: { stroke?: string; strokeWidth?: number; opacity?: number };
  layerId?: string;
  id?: string;
}) {
  const session = getActiveSession();
  const parsed = xmlParser.parse(session.svgText) as { svg?: XmlNode };
  if (!parsed.svg) throw new InkscapeMcpError("DOCUMENT_PARSE_FAILED", "Root <svg> element not found");

  const objectId = input.id ?? generateObjectId("line");
  const node: XmlNode = {
    id: objectId,
    x1: String(input.x1),
    y1: String(input.y1),
    x2: String(input.x2),
    y2: String(input.y2),
  };
  if (input.style) applyStyleToNode(node, input.style);

  const parent = findLayerNode(parsed.svg, input.layerId);
  insertNodeIntoParent(parent, "line", node);

  const newSession = rebuildSessionFromSvgRoot(session, parsed.svg);
  setActiveSession(newSession);

  const created = newSession.objects.find((o) => o.id === objectId);
  return { documentId: newSession.documentId, created, dirty: newSession.dirty };
}
