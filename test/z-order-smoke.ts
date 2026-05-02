import { join } from "node:path";
import { setActiveSession } from "../src/domain/documentSession.js";
import { loadSvg } from "../src/svg/loadSvg.js";
import { bringToFront } from "../src/tools/bringToFront.js";
import { sendToBack } from "../src/tools/sendToBack.js";
import { getActiveSession } from "../src/domain/documentSession.js";

// basic.svg has rect1 before text1, meaning text1 is on top initially.

async function main() {
  const source = join(process.cwd(), "examples/basic.svg");
  const session = await loadSvg(source);
  setActiveSession(session);

  // Verify initial order: rect1 appears before text1 in the SVG
  const initial = getActiveSession().svgText;
  const initialRectPos = initial.indexOf('id="rect1"');
  const initialTextPos = initial.indexOf('id="text1"');
  if (initialRectPos === -1 || initialTextPos === -1) throw new Error("Could not find rect1 or text1 in SVG");
  if (initialRectPos >= initialTextPos) throw new Error("Expected rect1 before text1 in initial SVG");

  // send_to_back: text1 should move behind rect1
  const r1 = await sendToBack({ objectId: "text1" });
  if (!r1.dirty) throw new Error("Expected dirty after send_to_back");
  if ((r1.object as { id: string }).id !== "text1") throw new Error("Expected text1 in return");

  const afterSendToBack = getActiveSession().svgText;
  const stbRectPos = afterSendToBack.indexOf('id="rect1"');
  const stbTextPos = afterSendToBack.indexOf('id="text1"');
  if (stbTextPos >= stbRectPos) throw new Error("Expected text1 before rect1 after send_to_back");

  // bring_to_front: text1 should move in front of rect1 again
  const r2 = await bringToFront({ objectId: "text1" });
  if (!r2.dirty) throw new Error("Expected dirty after bring_to_front");
  if ((r2.object as { id: string }).id !== "text1") throw new Error("Expected text1 in return");

  const afterBringToFront = getActiveSession().svgText;
  const btfRectPos = afterBringToFront.indexOf('id="rect1"');
  const btfTextPos = afterBringToFront.indexOf('id="text1"');
  if (btfTextPos <= btfRectPos) throw new Error("Expected text1 after rect1 after bring_to_front");

  // Idempotency: bring_to_front on an already-front element should not error
  const r3 = await bringToFront({ objectId: "text1" });
  if (!r3.dirty) throw new Error("Expected dirty on idempotent bring_to_front");

  console.log("z-order smoke ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
