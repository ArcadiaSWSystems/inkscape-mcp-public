import { z } from "zod";
import { getActiveSession, setActiveSession } from "../domain/documentSession.js";
import { findNodeById } from "../svg/findNodeById.js";
import { rebuildSessionFromSvgRoot } from "../svg/rebuildSession.js";
import { removeNodeById } from "../svg/removeNode.js";
import { xmlParser, type XmlNode } from "../svg/xml.js";
import { InkscapeMcpError } from "../types/errors.js";

export const deleteObjectSchema = {
  objectId: z.string(),
};

export async function deleteObject(input: { objectId: string }) {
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
    throw new InkscapeMcpError(
      "INVALID_ARGUMENT",
      `Cannot delete layer '${input.objectId}' with delete_object`,
      { objectId: input.objectId },
    );
  }

  removeNodeById(parsed.svg, input.objectId);

  const newSession = rebuildSessionFromSvgRoot(session, parsed.svg);
  setActiveSession(newSession);

  return {
    documentId: newSession.documentId,
    deleted: input.objectId,
    dirty: newSession.dirty,
  };
}
