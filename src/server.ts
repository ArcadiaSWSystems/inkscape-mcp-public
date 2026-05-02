const VERSION = "0.2.2";
const cliArgs = process.argv.slice(2);
const previewEnabled = cliArgs.includes("--preview");
const previewHostArg = cliArgs.find((arg) => arg.startsWith("--preview-host="));
const previewPortArg = cliArgs.find((arg) => arg.startsWith("--preview-port="));
const previewHost = previewHostArg ? previewHostArg.slice("--preview-host=".length) : "127.0.0.1";
const previewPort = previewPortArg ? Number(previewPortArg.slice("--preview-port=".length)) : 43191;

if (cliArgs.includes("--version") || cliArgs.includes("-v")) {
  process.stdout.write(`inkscape-mcp ${VERSION}\n`);
  process.exit(0);
}
if (cliArgs.includes("--help") || cliArgs.includes("-h")) {
  process.stdout.write(
    [
      `inkscape-mcp ${VERSION}`,
      "MCP stdio server for Inkscape SVG workflows.",
      "",
      "Usage:",
      "  inkscape-mcp                             Start as MCP stdio server",
      "  inkscape-mcp --preview                   Start with live preview UI enabled",
      "  inkscape-mcp --preview --preview-port=0  Start preview on an OS-assigned port",
      "  inkscape-mcp --version                   Print version and exit",
      "  inkscape-mcp --help                      Print this help and exit",
      "",
      "Add to your MCP client config:",
      '  { "command": "npx", "args": ["-y", "inkscape-mcp"] }',
      "",
      "See docs/ for full setup and tool documentation.",
    ].join("\n") + "\n",
  );
  process.exit(0);
}

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { appendPreviewMetadata, captureAction } from "./domain/actionVisibility.js";
import { initLivePreview } from "./domain/livePreview.js";
import { toErrorPayload } from "./types/errors.js";
import { deleteObject, deleteObjectSchema } from "./tools/deleteObject.js";
import { createEllipse, createEllipseSchema } from "./tools/createEllipse.js";
import { createLine, createLineSchema } from "./tools/createLine.js";
import { createRect, createRectSchema } from "./tools/createRect.js";
import { createText, createTextSchema } from "./tools/createText.js";
import { exportPdfSchema, exportPdfTool } from "./tools/exportPdf.js";
import { exportPngSchema, exportPngTool } from "./tools/exportPng.js";
import { exportSvgSchema, exportSvgTool } from "./tools/exportSvg.js";
import { getObject, getObjectSchema } from "./tools/getObject.js";
import { listLayers } from "./tools/listLayers.js";
import { listObjects, listObjectsSchema } from "./tools/listObjects.js";
import { newDocument, newDocumentSchema } from "./tools/newDocument.js";
import { openDocument, openDocumentSchema } from "./tools/openDocument.js";
import { saveDocument, saveDocumentSchema } from "./tools/saveDocument.js";
import { setStyle, setStyleSchema } from "./tools/setStyle.js";
import { setText, setTextSchema } from "./tools/setText.js";
import { setTransform, setTransformSchema } from "./tools/setTransform.js";
import { traceBitmapTool, traceBitmapSchema } from "./tools/traceBitmap.js";
import { bringToFront, bringToFrontSchema } from "./tools/bringToFront.js";
import { sendToBack, sendToBackSchema } from "./tools/sendToBack.js";

const server = new Server(
  {
    name: "inkscape-mcp",
    version: "0.2.2",
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

function toJsonSchema(shape: Record<string, z.ZodTypeAny>) {
  const properties: Record<string, unknown> = {};
  const required: string[] = [];

  for (const [key, schema] of Object.entries(shape)) {
    if (schema instanceof z.ZodString) {
      properties[key] = { type: "string" };
    } else if (schema instanceof z.ZodNumber) {
      properties[key] = { type: "number" };
    } else if (schema instanceof z.ZodBoolean) {
      properties[key] = { type: "boolean" };
    } else if (schema instanceof z.ZodOptional) {
      const inner = schema.unwrap();
      if (inner instanceof z.ZodString) properties[key] = { type: "string" };
      else if (inner instanceof z.ZodNumber) properties[key] = { type: "number" };
      else if (inner instanceof z.ZodBoolean) properties[key] = { type: "boolean" };
      else if (inner instanceof z.ZodArray) {
        const elem = inner.element;
        if (elem instanceof z.ZodString) properties[key] = { type: "array", items: { type: "string" } };
        else if (elem instanceof z.ZodNumber) properties[key] = { type: "array", items: { type: "number" } };
        else properties[key] = { type: "array" };
      }
      else if (inner instanceof z.ZodObject) properties[key] = { type: "object" };
      else properties[key] = {};
      continue;
    } else {
      properties[key] = {};
    }

    required.push(key);
  }

  return {
    type: "object",
    properties,
    required,
    additionalProperties: false,
  };
}

const toolDefinitions = [
  {
    name: "new_document",
    description: "Create a blank SVG document and make it the active session.",
    inputSchema: z.object(newDocumentSchema),
    outputSchema: toJsonSchema(newDocumentSchema),
    handler: newDocument,
  },
  {
    name: "open_document",
    description: "Open an SVG document and make it active.",
    inputSchema: z.object(openDocumentSchema),
    outputSchema: toJsonSchema(openDocumentSchema),
    handler: openDocument,
  },
  {
    name: "save_document",
    description: "Save the active SVG document.",
    inputSchema: z.object(saveDocumentSchema),
    outputSchema: toJsonSchema(saveDocumentSchema),
    handler: saveDocument,
  },
  {
    name: "export_png",
    description: "Export the active document to PNG using Inkscape.",
    inputSchema: z.object(exportPngSchema),
    outputSchema: toJsonSchema(exportPngSchema),
    handler: exportPngTool,
  },
  {
    name: "export_svg",
    description: "Export the active document to an SVG path.",
    inputSchema: z.object(exportSvgSchema),
    outputSchema: toJsonSchema(exportSvgSchema),
    handler: exportSvgTool,
  },
  {
    name: "export_pdf",
    description: "Export the active document to PDF using Inkscape.",
    inputSchema: z.object(exportPdfSchema),
    outputSchema: toJsonSchema(exportPdfSchema),
    handler: exportPdfTool,
  },
  {
    name: "list_layers",
    description: "List layers in the active document.",
    inputSchema: z.object({}),
    outputSchema: toJsonSchema({}),
    handler: listLayers,
  },
  {
    name: "list_objects",
    description: "List objects in the active document, with optional filters.",
    inputSchema: z.object(listObjectsSchema),
    outputSchema: toJsonSchema(listObjectsSchema),
    handler: listObjects,
  },
  {
    name: "get_object",
    description: "Get one object from the active document.",
    inputSchema: z.object(getObjectSchema),
    outputSchema: toJsonSchema(getObjectSchema),
    handler: getObject,
  },
  {
    name: "create_rect",
    description: "Create a rectangle in the active document.",
    inputSchema: z.object(createRectSchema),
    outputSchema: toJsonSchema(createRectSchema),
    handler: createRect,
  },
  {
    name: "create_ellipse",
    description: "Create an ellipse in the active document.",
    inputSchema: z.object(createEllipseSchema),
    outputSchema: toJsonSchema(createEllipseSchema),
    handler: createEllipse,
  },
  {
    name: "create_line",
    description: "Create a line in the active document.",
    inputSchema: z.object(createLineSchema),
    outputSchema: toJsonSchema(createLineSchema),
    handler: createLine,
  },
  {
    name: "create_text",
    description: "Create a text element in the active document.",
    inputSchema: z.object(createTextSchema),
    outputSchema: toJsonSchema(createTextSchema),
    handler: createText,
  },
  {
    name: "delete_object",
    description: "Remove an object from the active document by id.",
    inputSchema: z.object(deleteObjectSchema),
    outputSchema: toJsonSchema(deleteObjectSchema),
    handler: deleteObject,
  },
  {
    name: "set_transform",
    description: "Update simple transform fields on an object.",
    inputSchema: z.object(setTransformSchema),
    outputSchema: toJsonSchema(setTransformSchema),
    handler: setTransform,
  },
  {
    name: "set_style",
    description: "Update simple style fields on an object.",
    inputSchema: z.object(setStyleSchema),
    outputSchema: toJsonSchema(setStyleSchema),
    handler: setStyle,
  },
  {
    name: "set_text",
    description: "Update text content on a text object.",
    inputSchema: z.object(setTextSchema),
    outputSchema: toJsonSchema(setTextSchema),
    handler: setText,
  },
  {
    name: "trace_bitmap",
    description: "Trace a raster image (PNG/JPG) to SVG paths using Inkscape. Requires Inkscape. Best for simple logos, silhouettes, and high-contrast source images.",
    inputSchema: z.object(traceBitmapSchema),
    outputSchema: toJsonSchema(traceBitmapSchema),
    handler: traceBitmapTool,
  },
  {
    name: "bring_to_front",
    description: "Move an object to the top of the stacking order within its parent, so it renders in front of all siblings.",
    inputSchema: z.object(bringToFrontSchema),
    outputSchema: toJsonSchema(bringToFrontSchema),
    handler: bringToFront,
  },
  {
    name: "send_to_back",
    description: "Move an object to the bottom of the stacking order within its parent, so it renders behind all siblings.",
    inputSchema: z.object(sendToBackSchema),
    outputSchema: toJsonSchema(sendToBackSchema),
    handler: sendToBack,
  },
] as const;

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: toolDefinitions.map((tool) => ({
    name: tool.name,
    description: tool.description,
    inputSchema: tool.outputSchema,
  })),
}));

function toolKind(toolName: string): "mutation" | "document" | "export" | "trace" | "inspect" {
  if (toolName.startsWith("export_")) return "export";
  if (toolName === "trace_bitmap") return "trace";
  if (toolName.startsWith("list_") || toolName === "get_object") return "inspect";
  if (toolName === "open_document" || toolName === "new_document" || toolName === "save_document") return "document";
  return "mutation";
}

function summarizeToolResult(toolName: string, result: Record<string, unknown>): string {
  if (toolName === "new_document") return `Created a new document (${result.width ?? "?"}×${result.height ?? "?"})`;
  if (toolName === "open_document") return `Opened document ${String(result.sourcePath ?? result.documentId ?? "active")}`;
  if (toolName === "save_document") return `Saved document to ${String(result.savedPath ?? "<unknown>")}`;
  if (toolName === "export_png" || toolName === "export_pdf" || toolName === "export_svg") return `Exported ${toolName.replace("export_", "").toUpperCase()} to ${String(result.outputPath ?? "<unknown>")}`;
  if (toolName === "trace_bitmap") return `Traced bitmap ${String(result.inputPath ?? "<unknown>")} to ${String(result.outputPath ?? "<unknown>")}`;
  if (toolName === "delete_object") return `Deleted object ${String(result.deleted ?? "<unknown>")}`;
  if (toolName.startsWith("create_")) {
    const created = result.created as Record<string, unknown> | undefined;
    return `Created ${String(created?.type ?? toolName.replace("create_", ""))} ${String(created?.id ?? "")}`.trim();
  }
  if (toolName === "set_transform") return `Updated transform for ${String((result.object as Record<string, unknown> | undefined)?.id ?? "object")}`;
  if (toolName === "set_style") return `Updated style for ${String((result.object as Record<string, unknown> | undefined)?.id ?? "object")}`;
  if (toolName === "set_text") return `Updated text for ${String((result.object as Record<string, unknown> | undefined)?.id ?? "object")}`;
  if (toolName === "bring_to_front") return `Brought ${String((result.object as Record<string, unknown> | undefined)?.id ?? "object")} to front`;
  if (toolName === "send_to_back") return `Sent ${String((result.object as Record<string, unknown> | undefined)?.id ?? "object")} to back`;
  if (toolName === "list_layers") return "Listed layers";
  if (toolName === "list_objects") return "Listed objects";
  if (toolName === "get_object") return "Fetched object details";
  return `${toolName} completed`;
}

function summarizeToolDetails(toolName: string, input: Record<string, unknown>, result: Record<string, unknown>) {
  const details: Record<string, unknown> = { input };
  if (toolName.startsWith("create_") && result.created) details.created = result.created;
  if ((toolName === "set_transform" || toolName === "set_style" || toolName === "set_text" || toolName === "bring_to_front" || toolName === "send_to_back") && result.object) details.object = result.object;
  if (toolName === "delete_object") details.deleted = result.deleted;
  if (toolName.startsWith("export_") || toolName === "trace_bitmap") details.outputPath = result.outputPath;
  if (toolName === "save_document") details.savedPath = result.savedPath;
  return details;
}

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const tool = toolDefinitions.find((item) => item.name === request.params.name);
  if (!tool) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ code: "INVALID_ARGUMENT", message: `Unknown tool: ${request.params.name}` }),
        },
      ],
      isError: true,
    };
  }

  try {
    const parsedInput = tool.inputSchema.parse(request.params.arguments ?? {});
    const result = await tool.handler(parsedInput as never);
    const finalResult = appendPreviewMetadata(result as Record<string, unknown>);
    captureAction({
      tool: tool.name,
      kind: toolKind(tool.name),
      summary: summarizeToolResult(tool.name, finalResult),
      details: summarizeToolDetails(tool.name, parsedInput as Record<string, unknown>, finalResult),
      success: true,
    });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(finalResult, null, 2),
        },
      ],
    };
  } catch (error) {
    const errorPayload = toErrorPayload(error);
    captureAction({
      tool: tool.name,
      kind: toolKind(tool.name),
      summary: `${tool.name} failed: ${errorPayload.message}`,
      details: {
        code: errorPayload.code,
        ...(errorPayload.details ?? {}),
      },
      success: false,
    });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(errorPayload, null, 2),
        },
      ],
      isError: true,
    };
  }
});

await initLivePreview({ enabled: previewEnabled, host: previewHost, port: Number.isFinite(previewPort) ? previewPort : 43191 });
process.stderr.write(`inkscape-mcp ${VERSION} ready (MCP stdio)\n`);
const transport = new StdioServerTransport();
await server.connect(transport);
