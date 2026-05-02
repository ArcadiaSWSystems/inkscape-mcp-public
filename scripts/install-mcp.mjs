#!/usr/bin/env node
// Adds inkscape-mcp to the Claude Desktop config file.
// Usage:
//   npm run install-mcp
//   npm run install-mcp -- --dry-run

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const serverPath = resolve(__dirname, "..", "dist", "server.js");
const dryRun = process.argv.includes("--dry-run");

function findConfigPath() {
  switch (process.platform) {
    case "darwin":
      return join(homedir(), "Library", "Application Support", "Claude", "claude_desktop_config.json");

    case "win32": {
      const localAppData = process.env.LOCALAPPDATA ?? join(homedir(), "AppData", "Local");
      const appData = process.env.APPDATA ?? join(homedir(), "AppData", "Roaming");

      // Windows Store distribution uses a sandboxed package path
      try {
        const packagesDir = join(localAppData, "Packages");
        const entries = readdirSync(packagesDir);
        const claudePkg = entries.find((e) => e.startsWith("Claude_"));
        if (claudePkg) {
          return join(packagesDir, claudePkg, "LocalCache", "Roaming", "Claude", "claude_desktop_config.json");
        }
      } catch {
        // Packages dir unreadable or not present — fall through to standard path
      }

      return join(appData, "Claude", "claude_desktop_config.json");
    }

    default:
      return join(homedir(), ".config", "Claude", "claude_desktop_config.json");
  }
}

function main() {
  if (!existsSync(serverPath)) {
    console.error('dist/server.js not found. Run "npm run build" first.');
    process.exit(1);
  }

  const configPath = findConfigPath();
  console.log(`Config: ${configPath}`);

  let config = {};
  if (existsSync(configPath)) {
    try {
      config = JSON.parse(readFileSync(configPath, "utf8"));
    } catch {
      console.error(`Could not parse existing config at ${configPath}`);
      process.exit(1);
    }
  }

  config.mcpServers ??= {};
  config.mcpServers["inkscape-mcp"] = { command: "node", args: [serverPath] };

  const output = JSON.stringify(config, null, 2) + "\n";

  if (dryRun) {
    console.log("Dry run — would write:\n" + output);
    return;
  }

  const dir = dirname(configPath);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

  writeFileSync(configPath, output, "utf8");
  console.log("Done. Restart Claude Desktop for the change to take effect.");
}

main();
