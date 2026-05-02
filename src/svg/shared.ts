import type { LayerSummary, ObjectDetail } from "../types/models.js";
import type { XmlNode } from "./xml.js";

export interface StyleInput {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  fontSize?: number;
  fontFamily?: string;
}

export function applyStyleToNode(node: XmlNode, style: StyleInput): void {
  if (style.fill !== undefined) node.fill = style.fill;
  if (style.stroke !== undefined) node.stroke = style.stroke;
  if (style.strokeWidth !== undefined) node["stroke-width"] = String(style.strokeWidth);
  if (style.opacity !== undefined) node.opacity = String(style.opacity);
  if (style.fontSize !== undefined) node["font-size"] = String(style.fontSize);
  if (style.fontFamily !== undefined) node["font-family"] = style.fontFamily;
}

export function asArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export function parseNumber(value: unknown): number | undefined {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  const n = Number.parseFloat(String(value));
  return Number.isFinite(n) ? n : undefined;
}

export function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value);
}

export function getInkscapeLabel(node: XmlNode): string | undefined {
  const label = node["inkscape:label"];
  return typeof label === "string" ? label : undefined;
}

export function parseStyleAttribute(style: string | undefined): Record<string, string> {
  if (!style) return {};
  return style
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((acc, part) => {
      const [key, ...rest] = part.split(":");
      if (!key || rest.length === 0) return acc;
      acc[key.trim()] = rest.join(":").trim();
      return acc;
    }, {});
}

export function buildStyleAttribute(style: Record<string, string>): string {
  return Object.entries(style)
    .filter(([, value]) => value !== "")
    .map(([key, value]) => `${key}:${value}`)
    .join(";");
}

export function getNodeStyle(node: XmlNode) {
  const inline = parseStyleAttribute(typeof node.style === "string" ? node.style : undefined);
  const fill = typeof node.fill === "string" ? node.fill : inline.fill;
  const stroke = typeof node.stroke === "string" ? node.stroke : inline.stroke;
  const strokeWidth = parseNumber(node["stroke-width"] ?? inline["stroke-width"]);
  const opacity = parseNumber(node.opacity ?? inline.opacity);
  return {
    fill,
    stroke,
    strokeWidth,
    opacity,
  };
}

function extractText(node: XmlNode): string | null {
  if (typeof node["#text"] === "string") return String(node["#text"]).trim() || null;
  const tspan = node.tspan;
  if (Array.isArray(tspan)) {
    const texts = tspan
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object" && typeof (item as XmlNode)["#text"] === "string") {
          return String((item as XmlNode)["#text"]).trim();
        }
        return "";
      })
      .filter(Boolean);
    return texts.length > 0 ? texts.join(" ") : null;
  }
  if (typeof tspan === "string") {
    return tspan.trim() || null;
  }
  if (tspan && typeof tspan === "object" && typeof (tspan as XmlNode)["#text"] === "string") {
    return String((tspan as XmlNode)["#text"]).trim() || null;
  }
  return null;
}

function computeBbox(tag: string, node: XmlNode): import("../types/models.js").BoundingBox {
  if (tag === "ellipse") {
    const cx = parseNumber(node.cx);
    const cy = parseNumber(node.cy);
    const rx = parseNumber(node.rx);
    const ry = parseNumber(node.ry);
    if (cx !== undefined && cy !== undefined && rx !== undefined && ry !== undefined) {
      return { x: cx - rx, y: cy - ry, width: rx * 2, height: ry * 2 };
    }
  }
  if (tag === "circle") {
    const cx = parseNumber(node.cx);
    const cy = parseNumber(node.cy);
    const r = parseNumber(node.r);
    if (cx !== undefined && cy !== undefined && r !== undefined) {
      return { x: cx - r, y: cy - r, width: r * 2, height: r * 2 };
    }
  }
  if (tag === "line") {
    const x1 = parseNumber(node.x1);
    const y1 = parseNumber(node.y1);
    const x2 = parseNumber(node.x2);
    const y2 = parseNumber(node.y2);
    if (x1 !== undefined && y1 !== undefined && x2 !== undefined && y2 !== undefined) {
      return {
        x: Math.min(x1, x2),
        y: Math.min(y1, y2),
        width: Math.abs(x2 - x1),
        height: Math.abs(y2 - y1),
      };
    }
  }
  return {
    x: parseNumber(node.x),
    y: parseNumber(node.y),
    width: parseNumber(node.width),
    height: parseNumber(node.height),
  };
}

export function summarizeObject(tag: string, node: XmlNode, layerId?: string): ObjectDetail | null {
  const id = typeof node.id === "string" ? node.id : undefined;
  if (!id) return null;

  return {
    id,
    type: tag,
    label: getInkscapeLabel(node),
    layerId,
    visible: true,
    locked: false,
    bbox: computeBbox(tag, node),
    style: getNodeStyle(node),
    transform: {
      x: parseNumber(node.x),
      y: parseNumber(node.y),
      width: parseNumber(node.width),
      height: parseNumber(node.height),
    },
    text: extractText(node),
  };
}

export function collectLayers(svg: XmlNode): LayerSummary[] {
  const layers: LayerSummary[] = [];
  const groups = asArray(svg.g as XmlNode | XmlNode[] | undefined);
  groups.forEach((group, index) => {
    if (group["inkscape:groupmode"] === "layer" && typeof group.id === "string") {
      layers.push({
        id: group.id,
        label: getInkscapeLabel(group),
        visible: true,
        locked: false,
        index,
      });
    }
  });
  return layers;
}

export function collectObjects(node: XmlNode, currentLayerId: string | undefined, objects: ObjectDetail[]): void {
  for (const [tag, value] of Object.entries(node)) {
    if (tag === "#text" || tag === "style") continue;
    if (["id", "x", "y", "width", "height", "fill", "stroke", "stroke-width", "opacity", "viewBox", "xmlns", "xmlns:inkscape", "inkscape:label", "inkscape:groupmode", "transform"].includes(tag)) continue;
    const entries = asArray(value);

    for (const entry of entries) {
      if (!entry || typeof entry !== "object") continue;
      const child = entry as XmlNode;
      const isLayerGroup = tag === "g" && child["inkscape:groupmode"] === "layer";
      const nextLayerId = isLayerGroup && typeof child.id === "string" ? child.id : currentLayerId;
      const summary = summarizeObject(tag, child, nextLayerId);
      if (summary) objects.push(summary);
      collectObjects(child, nextLayerId, objects);
    }
  }
}
