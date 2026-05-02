import { z } from "zod";
import { getActiveSession, setActiveSession } from "../domain/documentSession.js";
import { InkscapeMcpError } from "../types/errors.js";
import { updateTransform } from "../svg/updateTransform.js";

export const setTransformSchema = {
  objectId: z.string(),
  x: z.number().optional(),
  y: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  rotation: z.number().optional(),
};

export async function setTransform(input: {
  objectId: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  rotation?: number;
}) {
  const session = getActiveSession();
  if (
    input.x === undefined &&
    input.y === undefined &&
    input.width === undefined &&
    input.height === undefined &&
    input.rotation === undefined
  ) {
    throw new InkscapeMcpError("INVALID_ARGUMENT", "At least one transform field must be provided", {
      objectId: input.objectId,
    });
  }

  const updated = updateTransform(session, input);
  setActiveSession(updated);
  const object = updated.objects.find((item) => item.id === input.objectId);
  if (!object) {
    throw new InkscapeMcpError("OBJECT_NOT_FOUND", `Object with id '${input.objectId}' was not found`, { objectId: input.objectId });
  }

  return {
    documentId: updated.documentId,
    object,
    dirty: updated.dirty,
  };
}
