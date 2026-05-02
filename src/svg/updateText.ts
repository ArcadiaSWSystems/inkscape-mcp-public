import { InkscapeMcpError } from "../types/errors.js";
import type { DocumentSession } from "../types/models.js";
import { findNodeById } from "./findNodeById.js";
import { rebuildSessionFromSvgRoot } from "./rebuildSession.js";
import { xmlParser, type XmlNode } from "./xml.js";

export function updateText(session: DocumentSession, input: { objectId: string; text: string }): DocumentSession {
  const parsed = xmlParser.parse(session.svgText) as { svg?: XmlNode };
  if (!parsed.svg) {
    throw new InkscapeMcpError("DOCUMENT_PARSE_FAILED", "Root <svg> element not found");
  }

  const node = findNodeById(parsed.svg, input.objectId);
  if (!node) {
    throw new InkscapeMcpError("OBJECT_NOT_FOUND", `Object with id '${input.objectId}' was not found`, { objectId: input.objectId });
  }

  if (!("#text" in node) && node.tspan === undefined) {
    throw new InkscapeMcpError("UNSUPPORTED_OBJECT_TYPE", `Object '${input.objectId}' is not a text object`, {
      objectId: input.objectId,
    });
  }

  node["#text"] = input.text;
  if (node.tspan !== undefined) {
    delete node.tspan;
  }

  return rebuildSessionFromSvgRoot(session, parsed.svg);
}
