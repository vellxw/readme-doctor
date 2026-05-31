import { describe, it, expect } from "vitest";
import {
  isAnchor,
  isExternalUrl,
  isLocalReference,
  isPlaceholderUrl,
  localPathOf,
  looksLikeBadge,
} from "../src/audit/references.js";

describe("reference classification", () => {
  it("identifies external urls", () => {
    expect(isExternalUrl("https://example.com")).toBe(true);
    expect(isExternalUrl("http://example.com")).toBe(true);
    expect(isExternalUrl("//cdn.example.com/x.png")).toBe(true);
    expect(isExternalUrl("docs/usage.md")).toBe(false);
  });

  it("identifies anchors", () => {
    expect(isAnchor("#usage")).toBe(true);
    expect(isAnchor("docs.md#usage")).toBe(false);
  });

  it("identifies local references only", () => {
    expect(isLocalReference("docs/usage.md")).toBe(true);
    expect(isLocalReference("./LICENSE")).toBe(true);
    expect(isLocalReference("https://example.com")).toBe(false);
    expect(isLocalReference("#anchor")).toBe(false);
    expect(isLocalReference("mailto:dev@example.com")).toBe(false);
    expect(isLocalReference("")).toBe(false);
  });

  it("strips anchors and queries from local paths", () => {
    expect(localPathOf("docs/usage.md#intro")).toBe("docs/usage.md");
    expect(localPathOf("docs/usage.md?v=1")).toBe("docs/usage.md");
    expect(localPathOf("a%20b.md")).toBe("a b.md");
  });

  it("detects placeholder urls", () => {
    expect(isPlaceholderUrl("https://example.com/x.svg")).toBe(true);
    expect(isPlaceholderUrl("https://img.shields.io/.../your-username/your-repo/ci.yml")).toBe(true);
    expect(isPlaceholderUrl("https://github.com/<username>/repo")).toBe(true);
    expect(isPlaceholderUrl("https://github.com/{{owner}}/{{repo}}")).toBe(true);
    expect(isPlaceholderUrl("https://github.com/acme/widget")).toBe(false);
  });

  it("detects badge-like urls", () => {
    expect(looksLikeBadge("https://img.shields.io/badge/x-y-green")).toBe(true);
    expect(looksLikeBadge("https://example.com/coverage.svg")).toBe(true);
    expect(looksLikeBadge("https://example.com/page.html")).toBe(false);
  });
});
