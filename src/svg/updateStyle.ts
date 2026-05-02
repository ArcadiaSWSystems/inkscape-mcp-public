import { InkscapeMcpError } from "../types/errors.js";
import type { DocumentSession } from "../types/models.js";
import { findNodeById } from "./findNodeById.js";
import { rebuildSessionFromSvgRoot } from "./rebuildSession.js";
import { buildStyleAttribute, formatNumber, parseStyleAttribute } from "./shared.js";
import { xmlParser, type XmlNode } from "./xml.js";

export function updateStyle(
  session: DocumentSession,
  input: { objectId: string; fill?: string; stroke?: string; strokeWidth?: number; opacity?: number },
): DocumentSession {
  const parsed = xmlParser.parse(session.svgText) as { svg?: XmlNode };
  if (!parsed.svg) {
    throw new InkscapeMcpError("DOCUMENT_PARSE_FAILED", "Root <svg> element not found");
  }

  const node = findNodeById(parsed.svg, input.objectId);
  if (!node) {
    throw new InkscapeMcpError("OBJECT_NOT_FOUND", `Object with id '${input.objectId}' was not found`, { objectId: input.objectId });
  }

  const style = parseStyleAttribute(typeof node.style === "string" ? node.style : undefined);
  if (input.fill !== undefined) {
    node.fill = input.fill;
    style.fill = input.fill;
  }
  if (input.stroke !== undefined) {
    node.stroke = input.stroke;
    style.stroke = input.stroke;
  }
  if (input.strokeWidth !== undefined) {
    const value = formatNumber(input.strokeWidth);
    node["stroke-width"] = value;
    style["stroke-width"] = value;
  }
  if (input.opacity !== undefined) {
    const value = formatNumber(input.opacity);
    node.opacity = value;
    style.opacity = value;
  }

  const styleText = buildStyleAttribute(style);
  if (styleText) {
    node.style = styleText;
  }

  return rebuildSessionFromSvgRoot(session, parsed.svg);
}
