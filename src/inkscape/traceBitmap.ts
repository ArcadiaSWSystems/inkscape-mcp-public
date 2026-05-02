import { access } from "node:fs/promises";
import { InkscapeMcpError } from "../types/errors.js";
import { runInkscape } from "./runInkscape.js";

const TRACE_TIMEOUT_MS = 20000;

export async function traceBitmap(inputPath: string, outputPath: string): Promise<void> {
  const exportArgs = [inputPath, "--export-type=svg", `--export-filename=${outputPath}`];
  const exportResult = await runInkscape(exportArgs, { timeoutMs: TRACE_TIMEOUT_MS });

  try {
    await access(outputPath);
  } catch {
    const stderr = exportResult.stderr.trim();
    throw new InkscapeMcpError(
      "TRACE_OUTPUT_NOT_FOUND",
      `Tracing/export completed without producing the expected output file: ${outputPath}`,
      {
        inputPath,
        outputPath,
        stderr: stderr || undefined,
      },
    );
  }

  const actionList = await runInkscape(["--action-list"], { timeoutMs: 10000 });
  const actions = `${actionList.stdout}\n${actionList.stderr}`.toLowerCase();

  if (!actions.includes("trace-bitmap")) {
    throw new InkscapeMcpError(
      "TRACE_AUTOMATION_UNSUPPORTED",
      "This Inkscape build does not expose the trace-bitmap action through the CLI action surface, so automated tracing is not currently supported in this runtime.",
      {
        inputPath,
        outputPath,
        inkscapeActionProbe: "trace-bitmap",
      },
    );
  }

  throw new InkscapeMcpError(
    "TRACE_AUTOMATION_UNSUPPORTED",
    "Automated tracing is not yet stabilized in this runtime. The server verified Inkscape export works, but trace_bitmap is currently blocked on reliable CLI trace automation.",
    {
      inputPath,
      outputPath,
      inkscapeActionProbe: "trace-bitmap",
    },
  );
}
