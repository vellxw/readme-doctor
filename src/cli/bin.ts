#!/usr/bin/env node
import { buildProgram } from "./program.js";

/** CLI entrypoint. Parses argv and lets each command set the exit code. */
async function main(): Promise<void> {
  const program = buildProgram();
  await program.parseAsync(process.argv);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Unexpected error: ${message}\n`);
  process.exitCode = 1;
});
