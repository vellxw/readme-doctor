import type { AuditContext, AuditRule, Finding } from "../types.js";
import {
  REQUIRED_SECTIONS,
  hasDescription,
  hasHeadingSection,
  hasTitle,
} from "./sections.js";
import {
  isLocalReference,
  isPlaceholderUrl,
  localPathOf,
  looksLikeBadge,
} from "./references.js";

/**
 * Rule: every required section must be present.
 *
 * Maps to acceptance criterion 1 (report missing required sections).
 */
export const requiredSectionsRule: AuditRule = {
  id: "required-sections",
  run({ document }): Finding[] {
    const findings: Finding[] = [];
    for (const section of REQUIRED_SECTIONS) {
      let present: boolean;
      if (section.id === "title") {
        present = hasTitle(document);
      } else if (section.id === "description") {
        present = hasDescription(document);
      } else {
        present = hasHeadingSection(document, section.keywords);
      }

      if (!present) {
        findings.push({
          ruleId: "required-sections",
          severity: "error",
          message: `Missing required section: ${section.label}.`,
          detail: section.id,
        });
      }
    }
    return findings;
  },
};

/**
 * Rule: local file links must resolve to a real file.
 *
 * Maps to acceptance criterion 2 (report broken references with file paths).
 */
export const brokenLocalLinksRule: AuditRule = {
  id: "broken-local-link",
  run({ document, pathExists }: AuditContext): Finding[] {
    const findings: Finding[] = [];
    for (const link of document.links) {
      if (!isLocalReference(link.url)) {
        continue;
      }
      const target = localPathOf(link.url);
      if (target.length === 0) {
        continue;
      }
      if (!pathExists(target)) {
        findings.push({
          ruleId: "broken-local-link",
          severity: "error",
          message: `Broken local link: "${target}" does not exist.`,
          line: link.line,
          detail: target,
        });
      }
    }
    return findings;
  },
};

/**
 * Rule: local image references must resolve to a real file.
 *
 * Maps to acceptance criterion 2 (report broken references with file paths).
 */
export const brokenImagesRule: AuditRule = {
  id: "broken-image",
  run({ document, pathExists }: AuditContext): Finding[] {
    const findings: Finding[] = [];
    for (const image of document.images) {
      if (!isLocalReference(image.url)) {
        continue;
      }
      const target = localPathOf(image.url);
      if (target.length === 0) {
        continue;
      }
      if (!pathExists(target)) {
        findings.push({
          ruleId: "broken-image",
          severity: "error",
          message: `Broken image reference: "${target}" does not exist.`,
          line: image.line,
          detail: target,
        });
      }
    }
    return findings;
  },
};

/**
 * Rule: badges should not point at placeholder URLs.
 *
 * Maps to acceptance criterion 3 (warn on placeholder badges without failing).
 */
export const placeholderBadgeRule: AuditRule = {
  id: "placeholder-badge",
  run({ document }): Finding[] {
    const findings: Finding[] = [];
    const seen = new Set<string>();

    const consider = (url: string, line: number): void => {
      if (!isPlaceholderUrl(url)) {
        return;
      }
      const key = `${url}@${line}`;
      if (seen.has(key)) {
        return;
      }
      seen.add(key);
      const badge = looksLikeBadge(url);
      findings.push({
        ruleId: "placeholder-badge",
        severity: "warning",
        message: badge
          ? `Badge points to a placeholder URL: "${url}". Replace it with a real badge or remove it.`
          : `Reference points to a placeholder URL: "${url}". Replace it with a real value.`,
        line,
        detail: url,
      });
    };

    for (const image of document.images) {
      consider(image.url, image.line);
    }
    for (const link of document.links) {
      consider(link.url, link.line);
    }
    return findings;
  },
};

/**
 * Rule: code blocks should not be empty.
 *
 * Empty fences usually mean a forgotten command or example.
 */
export const emptyCodeBlockRule: AuditRule = {
  id: "empty-code-block",
  run({ document }): Finding[] {
    const findings: Finding[] = [];
    for (const block of document.codeBlocks) {
      if (block.value.trim().length === 0) {
        findings.push({
          ruleId: "empty-code-block",
          severity: "warning",
          message: "Empty code block. Add the command or example, or remove the block.",
          line: block.line,
        });
      }
    }
    return findings;
  },
};

/** All audit rules in a stable, deterministic order. */
export const ALL_RULES: AuditRule[] = [
  requiredSectionsRule,
  brokenLocalLinksRule,
  brokenImagesRule,
  placeholderBadgeRule,
  emptyCodeBlockRule,
];
