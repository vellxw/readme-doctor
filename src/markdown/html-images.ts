import type { ImageInfo } from "../types.js";

/**
 * Extract `<img>` sources from a raw HTML block.
 *
 * Context: remark parses raw HTML in Markdown into `html` mdast nodes whose
 * `.value` is the literal HTML string (it does not descend into the markup).
 * The Markdown itself is still parsed by remark; here we only post-process the
 * raw value of an already-isolated `html` node. This is attribute extraction
 * from a tag string, NOT regex-based Markdown parsing.
 *
 * Safety: README content is untrusted input. We only read/scan the string and
 * extract attribute values; we never evaluate or execute any of it.
 *
 * Scope (kept intentionally minimal and robust):
 * - Finds every `<img ...>` tag in the block (a single html node can hold a
 *   whole HTML block with multiple tags).
 * - Reads `src` and optional `alt` with either single or double quotes.
 * - Tolerates other attributes appearing before or after `src`/`alt`.
 *
 * @param htmlValue The raw value of an mdast `html` node.
 * @param startLine The 1-based source line where the html node starts. Each
 *   captured image is offset by the line on which its `<img` tag appears within
 *   `htmlValue`, so multiple tags in one block get distinct, reasonable lines.
 */
export function extractHtmlImages(htmlValue: string, startLine: number): ImageInfo[] {
  const images: ImageInfo[] = [];
  // Match an <img ...> opening tag and capture its attribute list. The `i`
  // flag handles <IMG>, and `[^>]*` keeps each match scoped to a single tag.
  const imgTagPattern = /<img\b([^>]*)>/gi;

  let match: RegExpExecArray | null;
  while ((match = imgTagPattern.exec(htmlValue)) !== null) {
    const attributes = match[1] ?? "";
    const src = getAttribute(attributes, "src");
    if (src === undefined || src.trim().length === 0) {
      continue;
    }

    const alt = getAttribute(attributes, "alt") ?? "";
    // Offset by how many newlines precede this tag inside the block so that
    // multiple imgs in one html node report distinct, plausible line numbers.
    const lineOffset = countNewlines(htmlValue.slice(0, match.index));

    images.push({
      url: src.trim(),
      alt: alt.trim(),
      line: startLine + lineOffset,
    });
  }

  return images;
}

/**
 * Read a single quoted attribute value (e.g. `src="x"` or `src='x'`) from an
 * HTML tag's attribute string. Returns `undefined` when the attribute is
 * absent. Only quoted values are supported, which is enough for the README
 * `<img>` usage we care about and avoids ambiguous unquoted parsing.
 */
function getAttribute(attributes: string, name: string): string | undefined {
  // Escape the name defensively even though callers only pass "src"/"alt".
  const safeName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`\\b${safeName}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i");
  const found = pattern.exec(attributes);
  if (!found) {
    return undefined;
  }
  // Group 2 = double-quoted value, group 3 = single-quoted value.
  return found[2] ?? found[3] ?? "";
}

/** Count newline characters in a string (for line-offset computation). */
function countNewlines(value: string): number {
  let count = 0;
  for (let i = 0; i < value.length; i += 1) {
    if (value.charCodeAt(i) === 10 /* \n */) {
      count += 1;
    }
  }
  return count;
}
