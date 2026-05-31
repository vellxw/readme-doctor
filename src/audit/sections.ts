import type { MarkdownDocument, RequiredSectionId } from "../types.js";

/** A required README section and the heading keywords that satisfy it. */
export interface RequiredSection {
  id: RequiredSectionId;
  label: string;
  /** Lowercased keywords; a heading matches if it contains any of them. */
  keywords: string[];
}

/**
 * The required sections for a credible README, in the order they should
 * usually appear. `title` is satisfied by the top-level (depth 1) heading;
 * `description` is satisfied by body text following the title.
 */
export const REQUIRED_SECTIONS: RequiredSection[] = [
  { id: "title", label: "Title", keywords: [] },
  { id: "description", label: "Description", keywords: [] },
  {
    id: "install",
    label: "Installation",
    keywords: ["install", "installation", "setup", "getting started"],
  },
  {
    id: "usage",
    label: "Usage",
    keywords: ["usage", "use", "example", "examples", "quick start", "quickstart"],
  },
  {
    id: "test",
    label: "Tests",
    keywords: ["test", "tests", "testing"],
  },
  {
    id: "license",
    label: "License",
    keywords: ["license", "licence", "licensing"],
  },
];

/** Normalize a heading for keyword comparison. */
function normalize(text: string): string {
  return text.toLowerCase().trim();
}

/**
 * Determine whether a heading-based section is present.
 *
 * Returns true when any heading (depth >= 2) contains one of the section
 * keywords as a whole word-ish match.
 */
export function hasHeadingSection(
  document: MarkdownDocument,
  keywords: string[],
): boolean {
  if (keywords.length === 0) {
    return false;
  }
  return document.headings.some((heading) => {
    if (heading.depth < 2) {
      return false;
    }
    const text = normalize(heading.text);
    return keywords.some((keyword) => containsKeyword(text, keyword));
  });
}

/**
 * Match a keyword against heading text using word boundaries so "uses" does not
 * accidentally satisfy "use" and "relicense" does not satisfy "license".
 */
function containsKeyword(headingText: string, keyword: string): boolean {
  const words = headingText.split(/[^a-z0-9]+/i).filter(Boolean);
  if (keyword.includes(" ")) {
    return headingText.includes(keyword);
  }
  return words.includes(keyword);
}

/** Whether the document has a top-level (depth 1) title heading. */
export function hasTitle(document: MarkdownDocument): boolean {
  return document.headings.some((heading) => heading.depth === 1);
}

/**
 * Whether the document has descriptive body text.
 *
 * Heuristic: there is meaningful prose before the first depth-2 heading, beyond
 * just the title line and badges.
 */
export function hasDescription(document: MarkdownDocument): boolean {
  const firstSubheadingLine = document.headings
    .filter((heading) => heading.depth >= 2)
    .map((heading) => heading.line)
    .sort((a, b) => a - b)[0];

  const titleLine =
    document.headings.find((heading) => heading.depth === 1)?.line ?? 0;

  const lines = document.source.split(/\r?\n/);
  const endLine = firstSubheadingLine ?? lines.length + 1;

  for (let i = titleLine; i < endLine - 1 && i < lines.length; i += 1) {
    const raw = lines[i];
    if (raw === undefined) {
      continue;
    }
    const line = raw.trim();
    if (line.length === 0) {
      continue;
    }
    // Skip heading lines, badge-only image/link lines, and HTML comments.
    if (line.startsWith("#")) {
      continue;
    }
    if (isBadgeOrImageOnly(line)) {
      continue;
    }
    if (line.startsWith("<!--")) {
      continue;
    }
    // Require a reasonable amount of prose.
    if (line.replace(/[^a-z0-9]/gi, "").length >= 12) {
      return true;
    }
  }
  return false;
}

/** True when a line is only badges/images/links (common under the title). */
function isBadgeOrImageOnly(line: string): boolean {
  const withoutImages = line
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/<img[^>]*>/gi, "")
    .trim();
  return withoutImages.length === 0;
}
