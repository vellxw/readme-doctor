import { describe, it, expect } from "vitest";
import { generateReadme } from "../src/generate/generator.js";
import { auditMarkdown } from "../src/audit/runner.js";
import type { ProjectMetadata } from "../src/types.js";

const fullMetadata: ProjectMetadata = {
  name: "widget",
  description: "A handy widget for the terminal.",
  license: "MIT",
  binName: "widget",
  installCommand: "npm install widget",
  isPublishable: true,
  usageCommand: "widget --help",
  testCommand: "npm test",
  repositoryUrl: "https://github.com/acme/widget",
  packageManager: "npm",
  sources: ["package.json", "git"],
};

describe("generateReadme", () => {
  it("includes all required sections from full metadata", () => {
    const readme = generateReadme(fullMetadata);
    expect(readme).toContain("# widget");
    expect(readme).toContain("A handy widget for the terminal.");
    expect(readme).toContain("## Installation");
    expect(readme).toContain("npm install widget");
    expect(readme).toContain("## Usage");
    expect(readme).toContain("widget --help");
    expect(readme).toContain("## Tests");
    expect(readme).toContain("## License");
    expect(readme).toContain("MIT");
    expect(readme).toContain("https://github.com/acme/widget");
  });

  it("produces a README that passes its own audit", () => {
    const readme = generateReadme(fullMetadata);
    const result = auditMarkdown(readme, {
      baseDir: "/proj",
      pathExists: () => true,
    });
    expect(result.summary.error).toBe(0);
    expect(result.ok).toBe(true);
  });

  it("produces a README with 0 audit errors even with no metadata", () => {
    const readme = generateReadme({ sources: [] });
    const result = auditMarkdown(readme, { baseDir: "/proj", pathExists: () => true });
    expect(result.summary.error).toBe(0);
    expect(result.ok).toBe(true);
  });

  it("never fabricates values; uses clear TODO placeholders when unknown", () => {
    const readme = generateReadme({ sources: [] });
    expect(readme).toContain("TODO");
    // It must not invent an install command.
    expect(readme).not.toMatch(/npm install \w/);
    // Required section headings still present so the skeleton is usable.
    expect(readme).toContain("## Installation");
    expect(readme).toContain("## Usage");
    expect(readme).toContain("## Tests");
    expect(readme).toContain("## License");
  });

  it("is deterministic for the same metadata", () => {
    expect(generateReadme(fullMetadata)).toBe(generateReadme(fullMetadata));
  });

  it("emits an honest local install command for non-publishable projects", () => {
    const localMetadata: ProjectMetadata = {
      name: "widget",
      installCommand: "npm install",
      testCommand: "npm test",
      sources: ["package.json"],
    };
    const readme = generateReadme(localMetadata);

    // The local dev command is honest when you have the source.
    expect(readme).toContain("npm install");
    // It must not claim the package is consumable from the npm registry.
    expect(readme).not.toContain("npm install widget");
    // A clearly-marked TODO points to documenting a published command later.
    expect(readme).toMatch(/TODO[\s\S]*publish/i);

    const result = auditMarkdown(readme, {
      baseDir: "/proj",
      pathExists: () => true,
    });
    expect(result.summary.error).toBe(0);
    expect(result.ok).toBe(true);
  });

  it("ends with a single trailing newline", () => {
    const readme = generateReadme(fullMetadata);
    expect(readme.endsWith("\n")).toBe(true);
    expect(readme.endsWith("\n\n")).toBe(false);
  });
});
