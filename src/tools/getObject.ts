import { z } from "zod";
import { getActiveSession } from "../domain/documentSession.js";
import { InkscapeMcpError } from "../types/errors.js";

export const getObjectSchema = {
  objectId: z.string(),
};

export async function getObject(input: { objectId: string }) {
  const session = getActiveSession();
  const object = session.objects.find((item) => item.id === input.objectId);
  if (!object) {
    throw new InkscapeMcpError("OBJECT_NOT_FOUND", `Object with id '${input.objectId}' was not found`, { objectId: input.objectId });
  }

  return {
    documentId: session.documentId,
    object,
  };
}
