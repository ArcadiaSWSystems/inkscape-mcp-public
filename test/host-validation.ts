import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { CallToolResultSchema, ListToolsResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { fixturePath } from "./fixtures.js";

async function main() {
  const client = new Client({
    name: "inkscape-mcp-host-validation",
    version: "0.1.0",
  });

  const transport = new StdioClientTransport({
    command: "node",
    args: ["dist/server.js"],
    cwd: process.cwd(),
    stderr: "pipe",
  });

  transport.stderr?.on("data", (chunk) => {
    process.stderr.write(chunk);
  });

  await client.connect(transport);

  const tools = await client.request(
    {
      method: "tools/list",
      params: {},
    },
    ListToolsResultSchema,
  );

  const toolNames = tools.tools.map((tool) => tool.name);
  for (const required of [
    "open_document",
    "list_layers",
    "list_objects",
    "get_object",
    "set_style",
    "set_text",
    "set_transform",
    "save_document",
    "export_svg",
    "export_png",
  ]) {
    if (!toolNames.includes(required)) {
      throw new Error(`Missing tool: ${required}`);
    }
  }

  await client.request(
    {
      method: "tools/call",
      params: {
        name: "open_document",
        arguments: { path: fixturePath("grouped-text.svg") },
      },
    },
    CallToolResultSchema,
  );

  const layers = await client.request(
    {
      method: "tools/call",
      params: {
        name: "list_layers",
        arguments: {},
      },
    },
    CallToolResultSchema,
  );
  const layersText = layers.content?.[0]?.type === "text" ? layers.content[0].text : "";
  if (!layersText.includes("layer1")) throw new Error("Expected layer1 in layer output");

  const objects = await client.request(
    {
      method: "tools/call",
      params: {
        name: "list_objects",
        arguments: {},
      },
    },
    CallToolResultSchema,
  );
  const objectText = objects.content?.[0]?.type === "text" ? objects.content[0].text : "";
  if (!objectText.includes("group1")) throw new Error("Expected content group1 in default list_objects output");
  if (!objectText.includes("text2")) throw new Error("Expected text2 in list_objects output");

  await client.request(
    {
      method: "tools/call",
      params: {
        name: "set_text",
        arguments: { objectId: "text2", text: "Host validated" },
      },
    },
    CallToolResultSchema,
  );

  await client.request(
    {
      method: "tools/call",
      params: {
        name: "set_style",
        arguments: { objectId: "text2", opacity: 0.8 },
      },
    },
    CallToolResultSchema,
  );

  const dir = await mkdtemp(join(tmpdir(), "inkscape-mcp-host-"));
  const svgOut = join(dir, "host-output.svg");
  const pngOut = join(dir, "host-output.png");

  await client.request(
    {
      method: "tools/call",
      params: {
        name: "export_svg",
        arguments: { outputPath: svgOut },
      },
    },
    CallToolResultSchema,
  );

  await client.request(
    {
      method: "tools/call",
      params: {
        name: "export_png",
        arguments: { outputPath: pngOut },
      },
    },
    CallToolResultSchema,
  );

  await transport.close();
  console.log("host validation ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
