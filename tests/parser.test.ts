import { describe, it, expect } from "vitest";
import { parseMarkdown } from "../src/markdown/parser.js";
import { readFixture } from "./helpers.js";

describe("parseMarkdown", () => {
  it("extracts headings with depth and line numbers", () => {
    const doc = parseMarkdown(readFixture("good-readme.md"));
    const titles = doc.headings.map((h) => ({ depth: h.depth, text: h.text }));

    expect(titles).toContainEqual({ depth: 1, text: "Sample Project" });
    expect(titles).toContainEqual({ depth: 2, text: "Installation" });
    expect(titles).toContainEqual({ depth: 2, text: "License" });

    const title = doc.headings.find((h) => h.depth === 1);
    expect(title?.line).toBe(1);
  });

  it("extracts links with resolved text and url", () => {
    const doc = parseMarkdown(readFixture("good-readme.md"));
    const link = doc.links.find((l) => l.url === "docs/usage.md");
    expect(link).toBeDefined();
    expect(link?.text).toBe("the usage guide");
  });

  it("extracts images with alt text", () => {
    const doc = parseMarkdown(readFixture("broken-image.md"));
    const image = doc.images.find((i) => i.url === "assets/screenshot.png");
    expect(image).toBeDefined();
    expect(image?.alt).toBe("App screenshot");
  });

  it("extracts code blocks including empty ones", () => {
    const doc = parseMarkdown(readFixture("empty-code-block.md"));
    const empty = doc.codeBlocks.filter((b) => b.value.trim() === "");
    expect(empty.length).toBe(1);
    expect(doc.codeBlocks.some((b) => b.lang === "bash")).toBe(true);
  });

  it("resolves reference-style links to their definition url", () => {
    const source = [
      "See the [setup][setup] guide.",
      "",
      "[setup]: docs/missing.md",
      "",
    ].join("\n");
    const doc = parseMarkdown(source);
    const link = doc.links.find((l) => l.url === "docs/missing.md");
    expect(link).toBeDefined();
    expect(link?.text).toBe("setup");
    // The finding should point at the usage line, not the definition line.
    expect(link?.line).toBe(1);
  });

  it("resolves shortcut reference-style links to their definition url", () => {
    const source = ["Read [setup] now.", "", "[setup]: docs/missing.md", ""].join("\n");
    const doc = parseMarkdown(source);
    const link = doc.links.find((l) => l.url === "docs/missing.md");
    expect(link).toBeDefined();
    expect(link?.text).toBe("setup");
  });

  it("ignores reference-style links with no matching definition", () => {
    const source = ["See [setup][setup] guide.", ""].join("\n");
    const doc = parseMarkdown(source);
    // No definition -> no URL to check -> not added to links.
    expect(doc.links).toEqual([]);
  });

  it("does not treat headings inside code fences as headings", () => {
    const source = [
      "# Real Title",
      "",
      "```md",
      "# Not A Heading",
      "## Also Not",
      "```",
      "",
    ].join("\n");
    const doc = parseMarkdown(source);
    expect(doc.headings).toHaveLength(1);
    expect(doc.headings[0]?.text).toBe("Real Title");
  });

  it("handles empty input without throwing", () => {
    const doc = parseMarkdown("");
    expect(doc.headings).toEqual([]);
    expect(doc.links).toEqual([]);
    expect(doc.images).toEqual([]);
    expect(doc.codeBlocks).toEqual([]);
  });

  it("extracts a local src from a raw HTML <img> tag", () => {
    const source = ["# Title", "", '<img src="docs/missing.png">', ""].join("\n");
    const doc = parseMarkdown(source);
    const image = doc.images.find((i) => i.url === "docs/missing.png");
    expect(image).toBeDefined();
    expect(image?.alt).toBe("");
  });

  it("captures alt and a single-quoted src with other attributes present", () => {
    const source = [
      "# Title",
      "",
      `<img alt="Logo" src='assets/logo.svg' width="120">`,
      "",
    ].join("\n");
    const doc = parseMarkdown(source);
    const image = doc.images.find((i) => i.url === "assets/logo.svg");
    expect(image).toBeDefined();
    expect(image?.alt).toBe("Logo");
  });

  it("captures multiple <img> tags in one HTML block", () => {
    const source = [
      "# Title",
      "",
      '<img src="first.png">',
      '<img src="second.png">',
      "",
    ].join("\n");
    const doc = parseMarkdown(source);
    expect(doc.images.find((i) => i.url === "first.png")).toBeDefined();
    expect(doc.images.find((i) => i.url === "second.png")).toBeDefined();
  });

  it("captures an inline <img> embedded in surrounding text", () => {
    const source = ["# Title", "", 'Logo <img src="docs/missing.png"> here.', ""].join("\n");
    const doc = parseMarkdown(source);
    const image = doc.images.find((i) => i.url === "docs/missing.png");
    expect(image).toBeDefined();
  });

  it("keeps Markdown image (![]()) behavior intact", () => {
    const source = ["# Title", "", "![Shot](assets/shot.png)", ""].join("\n");
    const doc = parseMarkdown(source);
    const image = doc.images.find((i) => i.url === "assets/shot.png");
    expect(image).toBeDefined();
    expect(image?.alt).toBe("Shot");
  });
});
