import { z } from "zod";
import { getActiveSession, setActiveSession } from "../domain/documentSession.js";
import { findNodeById } from "../svg/findNodeById.js";
import { rebuildSessionFromSvgRoot } from "../svg/rebuildSession.js";
import { findNodeParent, reorderNodeToFront } from "../svg/reorderNode.js";
import { xmlParser, type XmlNode } from "../svg/xml.js";
import { InkscapeMcpError } from "../types/errors.js";

export const bringToFrontSchema = {
  objectId: z.string(),
};

export async function bringToFront(input: { objectId: string }) {
  const session = getActiveSession();
  const parsed = xmlParser.parse(session.svgText) as { svg?: XmlNode };
  if (!parsed.svg) throw new InkscapeMcpError("DOCUMENT_PARSE_FAILED", "Root <svg> element not found");

  const node = findNodeById(parsed.svg, input.objectId);
  if (!node) {
    throw new InkscapeMcpError("OBJECT_NOT_FOUND", `Object with id '${input.objectId}' was not found`, {
      objectId: input.objectId,
    });
  }

  if (node["inkscape:groupmode"] === "layer") {
    throw new InkscapeMcpError("INVALID_ARGUMENT", `Cannot reorder layer '${input.objectId}' with bring_to_front`, {
      objectId: input.objectId,
    });
  }

  const loc = findNodeParent(parsed.svg, input.objectId);
  if (!loc) {
    throw new InkscapeMcpError("OBJECT_NOT_FOUND", `Parent of '${input.objectId}' could not be located`, {
      objectId: input.objectId,
    });
  }

  reorderNodeToFront(loc);

  const newSession = rebuildSessionFromSvgRoot(session, parsed.svg);
  setActiveSession(newSession);

  const object = newSession.objects.find((item) => item.id === input.objectId);

  return {
    documentId: newSession.documentId,
    object: object ?? { id: input.objectId },
    dirty: newSession.dirty,
  };
}
