import { readFile } from "node:fs/promises";
import { InkscapeMcpError } from "../types/errors.js";
import type { DocumentSession, ObjectDetail } from "../types/models.js";
import { ensureObjectIds } from "./objectIdentity.js";
import { collectLayers, collectObjects, parseNumber } from "./shared.js";
import { xmlBuilder, xmlParser, type XmlNode } from "./xml.js";

export function parseAndBuildSession(svgText: string): DocumentSession {
  let parsed: { svg?: XmlNode };
  try {
    parsed = xmlParser.parse(svgText) as { svg?: XmlNode };
  } catch {
    throw new InkscapeMcpError("DOCUMENT_PARSE_FAILED", "Failed to parse SVG");
  }

  const svg = parsed.svg;
  if (!svg) {
    throw new InkscapeMcpError("DOCUMENT_PARSE_FAILED", "Root <svg> element not found");
  }

  ensureObjectIds(svg);

  const layers = collectLayers(svg);
  const objects: ObjectDetail[] = [];
  collectObjects(svg, undefined, objects);

  return {
    documentId: "active",
    svgText: xmlBuilder.build({ svg }),
    metadata: {
      width: parseNumber(svg.width),
      height: parseNumber(svg.height),
      viewBox: typeof svg.viewBox === "string" ? svg.viewBox : undefined,
      layerCount: layers.length,
      objectCount: objects.length,
    },
    layers,
    objects,
    dirty: false,
  };
}

export async function loadSvg(path: string): Promise<DocumentSession> {
  let svgText: string;

  try {
    svgText = await readFile(path, "utf8");
  } catch {
    throw new InkscapeMcpError("DOCUMENT_NOT_FOUND", `Document not found: ${path}`, { path });
  }

  let parsed: { svg?: XmlNode };
  try {
    parsed = xmlParser.parse(svgText) as { svg?: XmlNode };
  } catch {
    throw new InkscapeMcpError("DOCUMENT_PARSE_FAILED", `Failed to parse SVG: ${path}`, { path });
  }

  const svg = parsed.svg;
  if (!svg) {
    throw new InkscapeMcpError("DOCUMENT_PARSE_FAILED", "Root <svg> element not found", { path });
  }

  ensureObjectIds(svg);

  const layers = collectLayers(svg);
  const objects: ObjectDetail[] = [];
  collectObjects(svg, undefined, objects);

  return {
    documentId: "active",
    sourcePath: path,
    svgText: xmlBuilder.build({ svg }),
    metadata: {
      width: parseNumber(svg.width),
      height: parseNumber(svg.height),
      viewBox: typeof svg.viewBox === "string" ? svg.viewBox : undefined,
      layerCount: layers.length,
      objectCount: objects.length,
    },
    layers,
    objects,
    dirty: false,
  };
}
