import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { auditMarkdown } from "../audit/runner.js";
import { detectMetadata } from "../project/metadata.js";
import { generateReadme } from "../generate/generator.js";
import { renderAuditReport } from "./report.js";

/** Output sink so commands can be unit tested without touching the console. */
export interface CliIO {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
}

/** Default IO writing to the real console. */
export const consoleIO: CliIO = {
  stdout: (text: string) => process.stdout.write(`${text}\n`),
  stderr: (text: string) => process.stderr.write(`${text}\n`),
};

/** Options for the audit command. */
export interface AuditCommandOptions {
  /** Path to the README file. Defaults to README.md in cwd. */
  file?: string;
  /** Working directory used to resolve a default README path. */
  cwd?: string;
  /** Disable ANSI colors. */
  noColor?: boolean;
}

/** Options for the generate command. */
export interface GenerateCommandOptions {
  /** Project directory to read metadata from. Defaults to cwd. */
  dir?: string;
  /** When set, write the generated README to this path. */
  out?: string;
  /** Overwrite an existing output file. */
  force?: boolean;
  /** Working directory. */
  cwd?: string;
}

/** Resolve a possibly-relative path against a base directory. */
function resolvePath(base: string, target: string): string {
  return isAbsolute(target) ? target : resolve(base, target);
}

/**
 * Run the `audit` command.
 *
 * @returns process exit code: 0 when no errors, 1 when error findings exist,
 *          2 when the README cannot be read.
 */
export function runAudit(options: AuditCommandOptions, io: CliIO = consoleIO): number {
  const cwd = options.cwd ?? process.cwd();
  const readmePath = resolvePath(cwd, options.file ?? "README.md");

  if (!existsSync(readmePath)) {
    io.stderr(`Error: README not found at "${readmePath}".`);
    io.stderr('Pass a path with --file <path>, or run this in a project with a README.md.');
    return 2;
  }

  let source: string;
  try {
    source = readFileSync(readmePath, "utf8");
  } catch (error) {
    io.stderr(`Error: could not read "${readmePath}": ${describeError(error)}`);
    return 2;
  }

  const result = auditMarkdown(source, {
    baseDir: dirname(readmePath),
    readmePath: options.file ?? "README.md",
  });

  io.stdout(renderAuditReport(result, { noColor: options.noColor }));
  return result.ok ? 0 : 1;
}

/**
 * Run the `generate` command.
 *
 * Prints the generated README to stdout, or writes it to `--out` when given.
 *
 * @returns process exit code: 0 on success, 2 on a write conflict/error.
 */
export function runGenerate(
  options: GenerateCommandOptions,
  io: CliIO = consoleIO,
): number {
  const cwd = options.cwd ?? process.cwd();
  const projectDir = resolvePath(cwd, options.dir ?? ".");
  const metadata = detectMetadata(projectDir);
  const content = generateReadme(metadata);

  if (!options.out) {
    io.stdout(content);
    reportMetadataSources(metadata.sources, io);
    return 0;
  }

  const outPath = resolvePath(cwd, options.out);
  if (existsSync(outPath) && !options.force) {
    io.stderr(`Error: "${outPath}" already exists. Use --force to overwrite.`);
    return 2;
  }

  try {
    writeFileSync(outPath, content, "utf8");
  } catch (error) {
    io.stderr(`Error: could not write "${outPath}": ${describeError(error)}`);
    return 2;
  }

  io.stdout(`Wrote starter README to ${outPath}`);
  reportMetadataSources(metadata.sources, io);
  return 0;
}

/** Tell the user where metadata came from (transparency, no fabrication). */
function reportMetadataSources(sources: string[], io: CliIO): void {
  if (sources.length === 0) {
    io.stderr(
      "Note: no project metadata detected. Generated README uses TODO placeholders for you to fill in.",
    );
    return;
  }
  io.stderr(`Detected metadata from: ${sources.join(", ")}.`);
}

/** Produce a readable message from an unknown thrown value. */
function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
