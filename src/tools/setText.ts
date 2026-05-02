import { z } from "zod";
import { getActiveSession, setActiveSession } from "../domain/documentSession.js";
import { InkscapeMcpError } from "../types/errors.js";
import { updateText } from "../svg/updateText.js";

export const setTextSchema = {
  objectId: z.string(),
  text: z.string(),
};

export async function setText(input: { objectId: string; text: string }) {
  const session = getActiveSession();
  const target = session.objects.find((object) => object.id === input.objectId);
  if (!target) {
    throw new InkscapeMcpError("OBJECT_NOT_FOUND", `Object with id '${input.objectId}' was not found`, { objectId: input.objectId });
  }

  const updated = updateText(session, input);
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
