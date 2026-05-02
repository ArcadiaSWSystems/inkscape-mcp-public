import { z } from "zod";
import { setActiveSession } from "../domain/documentSession.js";
import { parseAndBuildSession } from "../svg/loadSvg.js";

export const newDocumentSchema = {
  width: z.number().optional(),
  height: z.number().optional(),
  unit: z.string().optional(),
  name: z.string().optional(),
};

export async function newDocument(input: { width?: number; height?: number; unit?: string; name?: string }) {
  const width = input.width ?? 1024;
  const height = input.height ?? 1024;
  const unitAttr = input.unit ? ` inkscape:document-units="${input.unit}"` : "";
  const labelAttr = input.name ? ` inkscape:label="${input.name}"` : "";

  const svgText = [
    `<svg xmlns="http://www.w3.org/2000/svg"`,
    ` xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"`,
    ` width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"`,
    `${unitAttr}${labelAttr}>`,
    `<g id="layer1" inkscape:groupmode="layer" inkscape:label="Layer 1"/>`,
    `</svg>`,
  ].join("");

  const session = { ...parseAndBuildSession(svgText), dirty: true };
  setActiveSession(session);

  return {
    documentId: session.documentId,
    sourcePath: session.sourcePath ?? null,
    width: session.metadata.width,
    height: session.metadata.height,
    viewBox: session.metadata.viewBox,
    layerCount: session.metadata.layerCount,
    objectCount: session.metadata.objectCount,
    dirty: session.dirty,
  };
}
