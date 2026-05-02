import { spawn } from "node:child_process";
import { constants } from "node:fs";
import { access } from "node:fs/promises";
import { join, delimiter } from "node:path";
import { InkscapeMcpError } from "../types/errors.js";

const IS_WIN = process.platform === "win32";
const BINARY_NAME = IS_WIN ? "inkscape.exe" : "inkscape";

function platformFallbacks(): string[] {
  if (IS_WIN) {
    const pf = process.env["ProgramFiles"] ?? "C:\\Program Files";
    const pf86 = process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)";
    return [
      join(pf, "Inkscape", "bin", "inkscape.exe"),
      join(pf86, "Inkscape", "bin", "inkscape.exe"),
    ];
  }
  if (process.platform === "darwin") {
    return ["/Applications/Inkscape.app/Contents/MacOS/inkscape"];
  }
  return ["/usr/bin/inkscape", "/usr/local/bin/inkscape", "/snap/bin/inkscape"];
}

async function isExecutable(path: string): Promise<boolean> {
  try {
    await access(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

async function findInkscapeBinary(): Promise<string | null> {
  const override = process.env["INKSCAPE_PATH"];
  if (override && await isExecutable(override)) {
    return override;
  }

  const pathEnv = process.env.PATH ?? "";
  for (const part of pathEnv.split(delimiter)) {
    if (!part) continue;
    const candidate = join(part, BINARY_NAME);
    if (await isExecutable(candidate)) {
      return candidate;
    }
  }

  for (const candidate of platformFallbacks()) {
    if (await isExecutable(candidate)) {
      return candidate;
    }
  }

  return null;
}

export type InkscapeRunResult = {
  stdout: string;
  stderr: string;
};

export async function runInkscape(args: string[], options?: { timeoutMs?: number }): Promise<InkscapeRunResult> {
  const binary = await findInkscapeBinary();
  if (!binary) {
    const checked = [
      "PATH",
      ...platformFallbacks(),
      ...(process.env["INKSCAPE_PATH"] ? [`INKSCAPE_PATH=${process.env["INKSCAPE_PATH"]}`] : []),
    ].join(", ");
    throw new InkscapeMcpError(
      "INKSCAPE_NOT_FOUND",
      `Inkscape executable was not found. Checked: ${checked}. Install Inkscape or set INKSCAPE_PATH.`,
    );
  }

  const timeoutMs = options?.timeoutMs ?? 15000;

  return await new Promise<InkscapeRunResult>((resolve, reject) => {
    const child = spawn(binary, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let settled = false;

    const timer = setTimeout(() => {
      child.kill();
      if (settled) return;
      settled = true;
      reject(
        new InkscapeMcpError("INKSCAPE_COMMAND_TIMEOUT", `Inkscape timed out after ${timeoutMs}ms`, {
          args,
          binary,
          timeoutMs,
          stderr: stderr.trim() || undefined,
        }),
      );
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });

    child.on("error", () => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      reject(new InkscapeMcpError("INKSCAPE_COMMAND_FAILED", "Failed to start Inkscape", { args, binary }));
    });

    child.on("exit", (code) => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;
      if (code === 0) {
        resolve({ stdout, stderr });
        return;
      }
      reject(
        new InkscapeMcpError("INKSCAPE_COMMAND_FAILED", `Inkscape exited with code ${code}`, {
          args,
          code,
          binary,
          stderr: stderr.trim() || undefined,
        }),
      );
    });
  });
}
