/**
 * Public programmatic API for README Doctor.
 *
 * The CLI is the primary interface, but these exports let other tools reuse the
 * parser, audit rules, metadata detection, and generator.
 */
export type {
  AuditContext,
  AuditResult,
  AuditRule,
  CodeBlockInfo,
  Finding,
  HeadingInfo,
  ImageInfo,
  LinkInfo,
  MarkdownDocument,
  ProjectMetadata,
  RequiredSectionId,
  Severity,
} from "./types.js";

export { parseMarkdown } from "./markdown/parser.js";
export { auditMarkdown, auditDocument, type AuditOptions } from "./audit/runner.js";
export { ALL_RULES } from "./audit/rules.js";
export { REQUIRED_SECTIONS } from "./audit/sections.js";
export { detectMetadata, type MetadataIO } from "./project/metadata.js";
export { generateReadme } from "./generate/generator.js";
export { renderAuditReport, type RenderOptions } from "./cli/report.js";
