import { Command } from "commander";
import { runAudit, runGenerate, type CliIO, consoleIO } from "./commands.js";

/** The package version, kept in sync with package.json at build time. */
export const VERSION = "0.1.0";

/**
 * Build the Commander program.
 *
 * The program is configured to set `process.exitCode` instead of calling
 * `process.exit`, so it stays testable and composable.
 */
export function buildProgram(io: CliIO = consoleIO): Command {
  const program = new Command();

  program
    .name("readme-doctor")
    .description("Audit and generate honest GitHub README files from your terminal.")
    .version(VERSION, "-v, --version", "Print the version number.")
    .showHelpAfterError();

  program
    .command("audit")
    .description("Audit a README for missing sections and broken references.")
    .option("-f, --file <path>", "Path to the README file (default: README.md).")
    .option("--no-color", "Disable colored output.")
    .action((opts: { file?: string; color?: boolean }) => {
      const code = runAudit(
        { file: opts.file, noColor: opts.color === false },
        io,
      );
      process.exitCode = code;
    });

  program
    .command("generate")
    .description("Generate a starter README from detected project metadata.")
    .option("-d, --dir <path>", "Project directory to read metadata from (default: .).")
    .option("-o, --out <path>", "Write the README to this file instead of stdout.")
    .option("--force", "Overwrite the output file if it already exists.")
    .action((opts: { dir?: string; out?: string; force?: boolean }) => {
      const code = runGenerate(
        { dir: opts.dir, out: opts.out, force: opts.force },
        io,
      );
      process.exitCode = code;
    });

  return program;
}
