import { z } from "zod";
import { getActiveSession } from "../domain/documentSession.js";

export const listObjectsSchema = {
  layerId: z.string().optional(),
  type: z.string().optional(),
  ids: z.array(z.string()).optional(),
  includeGroups: z.boolean().optional(),
};

export async function listObjects(input: {
  layerId?: string;
  type?: string;
  ids?: string[];
  includeGroups?: boolean;
}) {
  const session = getActiveSession();
  const layerIds = new Set(session.layers.map((l) => l.id));

  const objects = session.objects.filter((object) => {
    // Exclude layer-group objects by default; opt in with includeGroups: true
    if (!input.includeGroups && object.type === "g" && layerIds.has(object.id)) return false;
    if (input.layerId && object.layerId !== input.layerId) return false;
    if (input.type && object.type !== input.type) return false;
    if (input.ids && input.ids.length > 0 && !input.ids.includes(object.id)) return false;
    return true;
  });

  return {
    documentId: session.documentId,
    objects,
  };
}
