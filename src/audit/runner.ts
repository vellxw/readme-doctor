import { existsSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import type {
  AuditContext,
  AuditResult,
  Finding,
  MarkdownDocument,
} from "../types.js";
import { parseMarkdown } from "../markdown/parser.js";
import { ALL_RULES } from "./rules.js";

/** Options for {@link auditDocument}. */
export interface AuditOptions {
  /** Directory used to resolve local references. */
  baseDir: string;
  /** Path label stored on the result (defaults to "README.md"). */
  readmePath?: string;
  /**
   * Existence check for local references. Defaults to the real filesystem.
   * Injectable for deterministic tests.
   */
  pathExists?: (relativePath: string) => boolean;
}

/** Default filesystem-backed existence check, scoped to `baseDir`. */
function makeFsPathExists(baseDir: string): (relativePath: string) => boolean {
  return (relativePath: string): boolean => {
    const target = isAbsolute(relativePath)
      ? relativePath
      : resolve(baseDir, relativePath);
    return existsSync(target);
  };
}

/** Tally findings by severity and compute the overall ok flag. */
function summarize(findings: Finding[]): AuditResult["summary"] & { ok: boolean } {
  const summary = { error: 0, warning: 0, info: 0 };
  for (const finding of findings) {
    summary[finding.severity] += 1;
  }
  return { ...summary, ok: summary.error === 0 };
}

/** Run all audit rules against an already-parsed document model. */
export function auditDocument(
  document: MarkdownDocument,
  options: AuditOptions,
): AuditResult {
  const pathExists = options.pathExists ?? makeFsPathExists(options.baseDir);
  const context: AuditContext = {
    document,
    baseDir: options.baseDir,
    pathExists,
  };

  const findings: Finding[] = [];
  for (const rule of ALL_RULES) {
    findings.push(...rule.run(context));
  }

  const { error, warning, info, ok } = summarize(findings);
  return {
    readmePath: options.readmePath ?? "README.md",
    findings,
    summary: { error, warning, info },
    ok,
  };
}

/** Parse Markdown source and run the full audit in one call. */
export function auditMarkdown(
  source: string,
  options: AuditOptions,
): AuditResult {
  const document = parseMarkdown(source);
  return auditDocument(document, options);
}
