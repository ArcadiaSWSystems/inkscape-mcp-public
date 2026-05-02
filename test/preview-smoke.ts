import { spawn } from "node:child_process";
import { once } from "node:events";

async function main() {
  const child = spawn("node", ["dist/server.js", "--preview", "--preview-port=0"], {
    cwd: process.cwd(),
    stdio: ["ignore", "ignore", "pipe"],
  });

  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });

  const deadline = Date.now() + 5000;
  let previewUrl: string | null = null;
  while (Date.now() < deadline && !previewUrl) {
    const match = stderr.match(/live preview ready at (http:\/\/[^\s]+)/);
    if (match) previewUrl = match[1] ?? null;
    if (!previewUrl) await new Promise((resolve) => setTimeout(resolve, 50));
  }

  if (!previewUrl) {
    child.kill("SIGTERM");
    throw new Error(`Preview URL not announced. stderr was:\n${stderr}`);
  }

  const stateResponse = await fetch(new URL("/api/state", previewUrl));
  if (!stateResponse.ok) {
    child.kill("SIGTERM");
    throw new Error(`Expected /api/state 200, got ${stateResponse.status}`);
  }
  const state = await stateResponse.json() as { previewEnabled?: boolean };
  if (!state.previewEnabled) {
    child.kill("SIGTERM");
    throw new Error("Expected previewEnabled=true from /api/state");
  }

  const previewResponse = await fetch(new URL("/preview.svg", previewUrl));
  const previewText = await previewResponse.text();
  if (!previewText.includes("No active document yet")) {
    child.kill("SIGTERM");
    throw new Error("Expected preview.svg placeholder before any document is open");
  }

  child.kill("SIGTERM");
  await once(child, "exit");
  console.log("preview smoke ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
