import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

/** Absolute path to the tests/fixtures directory. */
export const FIXTURES_DIR = join(here, "fixtures");

/** Read a fixture file by name from tests/fixtures. */
export function readFixture(name: string): string {
  return readFileSync(join(FIXTURES_DIR, name), "utf8");
}
