import { join } from "node:path";

export function fixturePath(name: string) {
  return join(process.cwd(), "examples", name);
}
