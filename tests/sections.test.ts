import { describe, it, expect } from "vitest";
import { parseMarkdown } from "../src/markdown/parser.js";
import {
  hasDescription,
  hasHeadingSection,
  hasTitle,
  REQUIRED_SECTIONS,
} from "../src/audit/sections.js";

describe("section detection", () => {
  it("detects a top-level title", () => {
    expect(hasTitle(parseMarkdown("# Title\n"))).toBe(true);
    expect(hasTitle(parseMarkdown("## Subheading only\n"))).toBe(false);
  });

  it("detects description prose under the title", () => {
    const withDesc = parseMarkdown("# Title\n\nThis explains the project clearly.\n\n## Usage\n");
    expect(hasDescription(withDesc)).toBe(true);
  });

  it("does not count badge-only lines as a description", () => {
    const badgesOnly = parseMarkdown(
      "# Title\n\n![badge](https://img.shields.io/badge/x-y-green.svg)\n\n## Usage\n",
    );
    expect(hasDescription(badgesOnly)).toBe(false);
  });

  it("matches section keywords by whole word", () => {
    const usage = REQUIRED_SECTIONS.find((s) => s.id === "usage");
    const doc = parseMarkdown("# T\n\n## Usage\n\ntext\n");
    expect(hasHeadingSection(doc, usage!.keywords)).toBe(true);
  });

  it("does not match a keyword that is only a substring of a heading word", () => {
    const license = REQUIRED_SECTIONS.find((s) => s.id === "license");
    // "Relicensing" contains "licens" but should not match "license".
    const doc = parseMarkdown("# T\n\n## Relicensing Policy Notes\n");
    expect(hasHeadingSection(doc, license!.keywords)).toBe(false);
  });

  it("matches multi-word keywords as substrings", () => {
    const install = REQUIRED_SECTIONS.find((s) => s.id === "install");
    const doc = parseMarkdown("# T\n\n## Getting Started\n");
    expect(hasHeadingSection(doc, install!.keywords)).toBe(true);
  });

  it("ignores depth-1 headings when matching sections", () => {
    const usage = REQUIRED_SECTIONS.find((s) => s.id === "usage");
    const doc = parseMarkdown("# Usage\n");
    expect(hasHeadingSection(doc, usage!.keywords)).toBe(false);
  });
});
