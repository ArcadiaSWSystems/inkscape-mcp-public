import { z } from "zod";
import { getActiveSession, setActiveSession } from "../domain/documentSession.js";
import { insertNodeIntoParent, findLayerNode } from "../svg/insertNode.js";
import { generateObjectId } from "../svg/objectIdentity.js";
import { rebuildSessionFromSvgRoot } from "../svg/rebuildSession.js";
import { applyStyleToNode } from "../svg/shared.js";
import { xmlParser, type XmlNode } from "../svg/xml.js";
import { InkscapeMcpError } from "../types/errors.js";

export const createTextSchema = {
  x: z.number(),
  y: z.number(),
  text: z.string(),
  style: z.object({
    fill: z.string().optional(),
    stroke: z.string().optional(),
    strokeWidth: z.number().optional(),
    opacity: z.number().optional(),
    fontSize: z.number().optional(),
    fontFamily: z.string().optional(),
  }).optional(),
  layerId: z.string().optional(),
  id: z.string().optional(),
};

export async function createText(input: {
  x: number;
  y: number;
  text: string;
  style?: { fill?: string; stroke?: string; strokeWidth?: number; opacity?: number; fontSize?: number; fontFamily?: string };
  layerId?: string;
  id?: string;
}) {
  const session = getActiveSession();
  const parsed = xmlParser.parse(session.svgText) as { svg?: XmlNode };
  if (!parsed.svg) throw new InkscapeMcpError("DOCUMENT_PARSE_FAILED", "Root <svg> element not found");

  const objectId = input.id ?? generateObjectId("text");
  const node: XmlNode = {
    id: objectId,
    x: String(input.x),
    y: String(input.y),
    "#text": input.text,
  };
  if (input.style) applyStyleToNode(node, input.style);

  const parent = findLayerNode(parsed.svg, input.layerId);
  insertNodeIntoParent(parent, "text", node);

  const newSession = rebuildSessionFromSvgRoot(session, parsed.svg);
  setActiveSession(newSession);

  const created = newSession.objects.find((o) => o.id === objectId);
  return { documentId: newSession.documentId, created, dirty: newSession.dirty };
}
