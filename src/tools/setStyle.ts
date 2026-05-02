import { z } from "zod";
import { getActiveSession, setActiveSession } from "../domain/documentSession.js";
import { InkscapeMcpError } from "../types/errors.js";
import { updateStyle } from "../svg/updateStyle.js";

export const setStyleSchema = {
  objectId: z.string(),
  fill: z.string().optional(),
  stroke: z.string().optional(),
  strokeWidth: z.number().optional(),
  opacity: z.number().optional(),
};

export async function setStyle(input: {
  objectId: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
}) {
  const session = getActiveSession();
  if (
    input.fill === undefined &&
    input.stroke === undefined &&
    input.strokeWidth === undefined &&
    input.opacity === undefined
  ) {
    throw new InkscapeMcpError("INVALID_ARGUMENT", "At least one style field must be provided", {
      objectId: input.objectId,
    });
  }

  const updated = updateStyle(session, input);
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
