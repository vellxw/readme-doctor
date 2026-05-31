/**
 * Core domain types shared across the README Doctor modules.
 *
 * These types keep audit rules, the Markdown model, metadata detection, and the
 * report renderer aligned without coupling the modules to each other.
 */

/** Severity level of an audit finding. */
export type Severity = "error" | "warning" | "info";

/** Stable identifiers for the required README sections. */
export type RequiredSectionId =
  | "title"
  | "description"
  | "install"
  | "usage"
  | "test"
  | "license";

/**
 * A single issue discovered while auditing a README.
 *
 * `ruleId` is stable so output stays deterministic and testable. `line` is the
 * 1-based line number when the finding maps to a position in the source.
 */
export interface Finding {
  ruleId: string;
  severity: Severity;
  message: string;
  /** Optional 1-based source line the finding refers to. */
  line?: number;
  /** Optional concrete detail, e.g. a file path or URL. */
  detail?: string;
}

/** A heading discovered in the Markdown document. */
export interface HeadingInfo {
  depth: number;
  text: string;
  /** 1-based line in the source document. */
  line: number;
}

/** A link discovered in the Markdown document. */
export interface LinkInfo {
  url: string;
  text: string;
  line: number;
}

/** An image reference discovered in the Markdown document. */
export interface ImageInfo {
  url: string;
  alt: string;
  line: number;
}

/** A fenced or indented code block discovered in the Markdown document. */
export interface CodeBlockInfo {
  lang: string | null;
  value: string;
  line: number;
}

/**
 * A normalized view of a parsed README. Audit rules read from this model so
 * they never touch the raw AST directly.
 */
export interface MarkdownDocument {
  /** The original Markdown source. */
  source: string;
  headings: HeadingInfo[];
  links: LinkInfo[];
  images: ImageInfo[];
  codeBlocks: CodeBlockInfo[];
}

/** Project metadata detected from package files and git remotes. */
export interface ProjectMetadata {
  name?: string;
  description?: string;
  license?: string;
  /** Primary entry command or binary name, when known. */
  binName?: string;
  /** Install command derived from the package manager / registry. */
  installCommand?: string;
  /** Usage/run command derived from scripts or bin. */
  usageCommand?: string;
  /** Test command derived from scripts. */
  testCommand?: string;
  /**
   * Whether package.json marks the project as private (`"private": true`).
   * Reflects a local package.json signal only.
   */
  isPrivate?: boolean;
  /**
   * Conservative proxy for "this project is configured for distribution".
   *
   * Reflects a local package.json signal only: it is `true` when the package
   * is not private and declares a `publishConfig` object. We do NOT query the
   * npm registry in the MVP, so this is intentionally cautious — a plain local
   * `name` is never treated as proof that the package is published.
   */
  isPublishable?: boolean;
  /** Normalized https URL to the repository, when a remote exists. */
  repositoryUrl?: string;
  /** Detected package manager, e.g. "npm". */
  packageManager?: string;
  /** Sources that contributed to this metadata, for transparency. */
  sources: string[];
}

/** Result of running the full audit over a README. */
export interface AuditResult {
  /** Absolute or relative path of the audited README. */
  readmePath: string;
  findings: Finding[];
  /** Count of findings by severity. */
  summary: {
    error: number;
    warning: number;
    info: number;
  };
  /** True when no error-severity findings were produced. */
  ok: boolean;
}

/** Definition of a single audit rule. */
export interface AuditRule {
  id: string;
  /** Run the rule against the document and project context. */
  run: (context: AuditContext) => Finding[];
}

/** Context passed to each audit rule. */
export interface AuditContext {
  document: MarkdownDocument;
  /** Directory that contains the README, used to resolve local references. */
  baseDir: string;
  /**
   * Resolves whether a local path exists, relative to `baseDir`.
   * Injected so rules stay pure and testable.
   */
  pathExists: (relativePath: string) => boolean;
}
