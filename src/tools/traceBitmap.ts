import { z } from "zod";
import { defaultTraceOutputName, resolveWritableOutputPath } from "../inkscape/pathSupport.js";
import { traceBitmap } from "../inkscape/traceBitmap.js";
import { openDocument } from "./openDocument.js";

export const traceBitmapSchema = {
  inputPath: z.string(),
  outputPath: z.string().optional(),
  openResult: z.boolean().optional(),
};

export async function traceBitmapTool(input: {
  inputPath: string;
  outputPath?: string;
  openResult?: boolean;
}) {
  const openResult = input.openResult !== false;
  const { outputPath, fallbackUsed } = await resolveWritableOutputPath(input.outputPath, defaultTraceOutputName(input.inputPath));

  await traceBitmap(input.inputPath, outputPath);

  if (openResult) {
    const session = await openDocument({ path: outputPath });
    return {
      inputPath: input.inputPath,
      outputPath,
      fallbackUsed,
      documentId: session.documentId,
      sourcePath: session.sourcePath,
      objectCount: session.objectCount,
      layerCount: session.layerCount,
    };
  }

  return {
    inputPath: input.inputPath,
    outputPath,
    fallbackUsed,
  };
}
