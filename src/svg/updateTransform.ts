import { InkscapeMcpError } from "../types/errors.js";
import type { DocumentSession } from "../types/models.js";
import { findNodeById } from "./findNodeById.js";
import { rebuildSessionFromSvgRoot } from "./rebuildSession.js";
import { formatNumber } from "./shared.js";
import { xmlParser, type XmlNode } from "./xml.js";

export function updateTransform(
  session: DocumentSession,
  input: { objectId: string; x?: number; y?: number; width?: number; height?: number; rotation?: number },
): DocumentSession {
  const parsed = xmlParser.parse(session.svgText) as { svg?: XmlNode };
  if (!parsed.svg) {
    throw new InkscapeMcpError("DOCUMENT_PARSE_FAILED", "Root <svg> element not found");
  }

  const node = findNodeById(parsed.svg, input.objectId);
  if (!node) {
    throw new InkscapeMcpError("OBJECT_NOT_FOUND", `Object with id '${input.objectId}' was not found`, { objectId: input.objectId });
  }

  if (input.x !== undefined) node.x = formatNumber(input.x);
  if (input.y !== undefined) node.y = formatNumber(input.y);
  if (input.width !== undefined) node.width = formatNumber(input.width);
  if (input.height !== undefined) node.height = formatNumber(input.height);
  if (input.rotation !== undefined) {
    node.transform = `rotate(${formatNumber(input.rotation)})`;
  }

  return rebuildSessionFromSvgRoot(session, parsed.svg);
}
