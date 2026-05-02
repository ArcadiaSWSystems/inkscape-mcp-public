import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { InkscapeMcpError } from "../types/errors.js";

const DEFAULT_OUTPUT_DIR = join(homedir(), ".inkscape-mcp", "outputs");

export async function ensureParentDir(path: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
}

export async function resolveWritableOutputPath(requestedPath: string | undefined, fileName: string): Promise<{ outputPath: string; fallbackUsed: boolean }> {
  if (requestedPath && requestedPath.trim().length > 0) {
    const resolved = isAbsolute(requestedPath) ? requestedPath : resolve(process.cwd(), requestedPath);
    if (resolved.includes(";")) {
      throw new InkscapeMcpError("INVALID_ARGUMENT", "Output paths containing semicolons are not supported", {
        outputPath: requestedPath,
      });
    }
    await ensureParentDir(resolved);
    return { outputPath: resolved, fallbackUsed: false };
  }

  await mkdir(DEFAULT_OUTPUT_DIR, { recursive: true });
  const fallback = join(DEFAULT_OUTPUT_DIR, fileName);
  return { outputPath: fallback, fallbackUsed: true };
}

export function defaultTraceOutputName(inputPath: string): string {
  const base = inputPath.split(/[\\/]/).pop() ?? "traced";
  const stem = base.replace(/\.[^.]+$/, "") || "traced";
  return `${stem}-traced.svg`;
}
