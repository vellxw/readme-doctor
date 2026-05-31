import { unified } from "unified";
import remarkParse from "remark-parse";
import { visit } from "unist-util-visit";
import { toString as mdastToString } from "mdast-util-to-string";
import type { Definition, Root } from "mdast";
import type {
  CodeBlockInfo,
  HeadingInfo,
  ImageInfo,
  LinkInfo,
  MarkdownDocument,
} from "../types.js";
import { extractHtmlImages } from "./html-images.js";

const processor = unified().use(remarkParse);

/** Parse Markdown source into a remark `mdast` Root node. */
export function parseToAst(source: string): Root {
  return processor.parse(source) as Root;
}

/**
 * Parse README Markdown into a normalized {@link MarkdownDocument}.
 *
 * Uses the remark parser (not regex) so headings inside code fences, reference
 * links, and HTML-ish content are handled the way GitHub renders them.
 */
export function parseMarkdown(source: string): MarkdownDocument {
  const tree = parseToAst(source);

  const headings: HeadingInfo[] = [];
  const links: LinkInfo[] = [];
  const images: ImageInfo[] = [];
  const codeBlocks: CodeBlockInfo[] = [];

  // First pass: collect link reference definitions. A reference-style link
  // `[text][id]` parses to a `linkReference` node that carries no URL; the URL
  // lives in a separate top-level `definition` node keyed by `identifier`.
  // remark normalizes both identifiers (lowercased/trimmed) so they match.
  const definitions = new Map<string, Definition>();
  visit(tree, "definition", (node: Definition) => {
    if (!definitions.has(node.identifier)) {
      definitions.set(node.identifier, node);
    }
  });

  visit(tree, (node) => {
    switch (node.type) {
      case "heading": {
        headings.push({
          depth: node.depth,
          text: mdastToString(node).trim(),
          line: lineOf(node),
        });
        break;
      }
      case "link": {
        links.push({
          url: node.url,
          text: mdastToString(node).trim(),
          line: lineOf(node),
        });
        break;
      }
      case "linkReference": {
        // Resolve the reference to its definition's URL so the existing
        // broken-local-link rule can check it like any inline link. We use the
        // usage line (the reference node) so findings point at the reference,
        // not the definition. References with no matching definition have no
        // URL to check, so we skip them here (undefined references are a
        // separate concern, intentionally out of scope for this rule).
        // Reference-style images (`imageReference`) are intentionally not
        // resolved here; HTML images are handled separately.
        const definition = definitions.get(node.identifier);
        if (definition) {
          links.push({
            url: definition.url,
            text: mdastToString(node).trim(),
            line: lineOf(node),
          });
        }
        break;
      }
      case "image": {
        images.push({
          url: node.url,
          alt: (node.alt ?? "").trim(),
          line: lineOf(node),
        });
        break;
      }
      case "html": {
        // Raw HTML (e.g. `<img src="...">`) parses to an `html` node whose
        // `.value` is the literal markup; remark does not descend into it. We
        // post-process that raw value to surface `<img>` sources so the
        // existing broken-image rule can check local ones. The Markdown is
        // still parsed by remark; only the html node's value is string-scanned
        // (untrusted content is read, never evaluated).
        images.push(...extractHtmlImages(node.value, lineOf(node)));
        break;
      }
      case "code": {
        codeBlocks.push({
          lang: node.lang ?? null,
          value: node.value,
          line: lineOf(node),
        });
        break;
      }
      default:
        break;
    }
  });

  return { source, headings, links, images, codeBlocks };
}

/** Return the 1-based start line of a node, defaulting to 1 when unknown. */
function lineOf(node: { position?: { start?: { line?: number } } }): number {
  return node.position?.start?.line ?? 1;
}
