import { getActiveSession } from "../domain/documentSession.js";

export async function listLayers() {
  const session = getActiveSession();
  return {
    documentId: session.documentId,
    layers: session.layers,
  };
}
