import { describe, it, expect } from "vitest";
import { auditMarkdown } from "../src/audit/runner.js";
import { readFixture } from "./helpers.js";

/** A pathExists stub that only knows about an allowlist of existing files. */
function existsFrom(existing: string[]): (p: string) => boolean {
  const set = new Set(existing);
  return (p: string) => set.has(p);
}

describe("audit rules", () => {
  it("passes a healthy README with no errors", () => {
    const result = auditMarkdown(readFixture("good-readme.md"), {
      baseDir: "/proj",
      pathExists: existsFrom(["docs/usage.md"]),
    });
    expect(result.ok).toBe(true);
    expect(result.summary.error).toBe(0);
  });

  it("reports each missing required section as an error", () => {
    const result = auditMarkdown(readFixture("missing-sections.md"), {
      baseDir: "/proj",
      pathExists: existsFrom([]),
    });
    const missing = result.findings.filter((f) => f.ruleId === "required-sections");
    const missingIds = missing.map((f) => f.detail).sort();
    expect(missingIds).toEqual(["description", "license", "test", "usage"]);
    expect(result.ok).toBe(false);
  });

  it("reports broken local links with their path", () => {
    const result = auditMarkdown(readFixture("broken-link.md"), {
      baseDir: "/proj",
      pathExists: existsFrom([]),
    });
    const broken = result.findings.filter((f) => f.ruleId === "broken-local-link");
    const paths = broken.map((f) => f.detail).sort();
    expect(paths).toEqual(["CONTRIBUTING.md", "docs/nope.md"]);
    expect(broken[0]?.severity).toBe("error");
    expect(broken[0]?.line).toBeGreaterThan(0);
  });

  it("does not flag local links that exist", () => {
    const result = auditMarkdown(readFixture("broken-link.md"), {
      baseDir: "/proj",
      pathExists: existsFrom(["CONTRIBUTING.md", "docs/nope.md"]),
    });
    const broken = result.findings.filter((f) => f.ruleId === "broken-local-link");
    expect(broken).toHaveLength(0);
  });

  it("reports broken reference-style local links with their path", () => {
    const source = [
      "# Project",
      "",
      "See the [setup][setup] guide.",
      "",
      "[setup]: docs/missing.md",
      "",
    ].join("\n");
    const result = auditMarkdown(source, {
      baseDir: "/proj",
      pathExists: existsFrom([]),
    });
    const broken = result.findings.filter((f) => f.ruleId === "broken-local-link");
    expect(broken).toHaveLength(1);
    expect(broken[0]?.detail).toBe("docs/missing.md");
    expect(broken[0]?.severity).toBe("error");
    expect(result.summary.error).toBeGreaterThan(0);
    expect(result.ok).toBe(false);
  });

  it("does not flag reference-style local links that exist", () => {
    const source = [
      "# Project",
      "",
      "See the [setup][setup] guide.",
      "",
      "[setup]: docs/present.md",
      "",
    ].join("\n");
    const result = auditMarkdown(source, {
      baseDir: "/proj",
      pathExists: existsFrom(["docs/present.md"]),
    });
    const broken = result.findings.filter((f) => f.ruleId === "broken-local-link");
    expect(broken).toHaveLength(0);
  });

  it("does not treat external reference-style links as broken local files", () => {
    const source = [
      "# Project",
      "",
      "See the [docs][docs] site.",
      "",
      "[docs]: https://example.com/docs",
      "",
    ].join("\n");
    const result = auditMarkdown(source, {
      baseDir: "/proj",
      pathExists: existsFrom([]),
    });
    const broken = result.findings.filter((f) => f.ruleId === "broken-local-link");
    expect(broken).toHaveLength(0);
  });

  it("reports broken image references", () => {
    const result = auditMarkdown(readFixture("broken-image.md"), {
      baseDir: "/proj",
      pathExists: existsFrom([]),
    });
    const broken = result.findings.filter((f) => f.ruleId === "broken-image");
    expect(broken).toHaveLength(1);
    expect(broken[0]?.detail).toBe("assets/screenshot.png");
    expect(broken[0]?.severity).toBe("error");
  });

  it("reports a broken local HTML <img> as a broken-image error", () => {
    const source = ["# Project", "", '<img src="docs/missing.png">', ""].join("\n");
    const result = auditMarkdown(source, {
      baseDir: "/proj",
      pathExists: existsFrom([]),
    });
    const broken = result.findings.filter((f) => f.ruleId === "broken-image");
    expect(broken).toHaveLength(1);
    expect(broken[0]?.detail).toBe("docs/missing.png");
    expect(broken[0]?.severity).toBe("error");
    expect(result.ok).toBe(false);
  });

  it("does not treat an external HTML <img> src as a broken local file", () => {
    const source = [
      "# Project",
      "",
      '<img src="https://example.com/x.png">',
      "",
    ].join("\n");
    const result = auditMarkdown(source, {
      baseDir: "/proj",
      pathExists: existsFrom([]),
    });
    const broken = result.findings.filter((f) => f.ruleId === "broken-image");
    expect(broken).toHaveLength(0);
  });

  it("does not flag a valid local HTML <img> src that exists", () => {
    const source = ["# Project", "", '<img src="docs/exists.png">', ""].join("\n");
    const result = auditMarkdown(source, {
      baseDir: "/proj",
      pathExists: existsFrom(["docs/exists.png"]),
    });
    const broken = result.findings.filter((f) => f.ruleId === "broken-image");
    expect(broken).toHaveLength(0);
  });

  it("warns on placeholder badges without failing the audit", () => {
    const result = auditMarkdown(readFixture("placeholder-badge.md"), {
      baseDir: "/proj",
      pathExists: existsFrom([]),
    });
    const badges = result.findings.filter((f) => f.ruleId === "placeholder-badge");
    expect(badges.length).toBeGreaterThanOrEqual(2);
    expect(badges.every((f) => f.severity === "warning")).toBe(true);
    // Placeholder badges alone must not cause a failing (error) audit.
    expect(result.summary.error).toBe(0);
    expect(result.ok).toBe(true);
  });

  it("warns on empty code blocks", () => {
    const result = auditMarkdown(readFixture("empty-code-block.md"), {
      baseDir: "/proj",
      pathExists: existsFrom([]),
    });
    const empty = result.findings.filter((f) => f.ruleId === "empty-code-block");
    expect(empty).toHaveLength(1);
    expect(empty[0]?.severity).toBe("warning");
  });

  it("produces a deterministic summary tally", () => {
    const result = auditMarkdown(readFixture("missing-sections.md"), {
      baseDir: "/proj",
      pathExists: existsFrom([]),
    });
    const tally = { error: 0, warning: 0, info: 0 };
    for (const f of result.findings) {
      tally[f.severity] += 1;
    }
    expect(result.summary).toEqual(tally);
  });
});
