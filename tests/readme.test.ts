import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Publication-readiness guard for the repo README.
 *
 * The README must stay honest about placeholders: the bare `your-username`
 * token is not allowed to ship. A clearly generic `OWNER` placeholder plus an
 * explicit "Before publishing" checklist is the agreed convention instead.
 */
const readmePath = join(dirname(fileURLToPath(import.meta.url)), "..", "README.md");
const readme = readFileSync(readmePath, "utf8");

describe("README publication readiness", () => {
  it("does not contain the bare `your-username` placeholder token", () => {
    expect(readme.toLowerCase()).not.toContain("your-username");
  });

  it("includes a `## Before publishing` section", () => {
    expect(readme).toContain("## Before publishing");
  });

  it("keeps the core publish-readiness sections", () => {
    for (const heading of [
      "## Installation",
      "## Usage",
      "## Tests",
      "## License",
    ]) {
      expect(readme).toContain(heading);
    }
  });
});
