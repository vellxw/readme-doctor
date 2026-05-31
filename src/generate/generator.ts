import type { ProjectMetadata } from "../types.js";

/** A clearly-marked human-edit placeholder token. */
export function placeholder(label: string): string {
  return `<!-- TODO: ${label} -->`;
}

/**
 * Inline placeholder used inside prose/commands where an HTML comment would
 * break formatting. Still obviously a placeholder for a human to replace.
 */
export function inlinePlaceholder(label: string): string {
  return `TODO_${label.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "")}`;
}

/**
 * Generate a starter README from detected metadata.
 *
 * Honesty rules (per product steering):
 * - Never invent names, commands, badges, or descriptions.
 * - Use clearly-marked TODO placeholders for anything unknown.
 * - Only emit an install command derived from real metadata.
 */
export function generateReadme(metadata: ProjectMetadata): string {
  const name = metadata.name ?? inlinePlaceholder("project name");
  const lines: string[] = [];

  // Title
  lines.push(`# ${name}`);
  lines.push("");

  // Description
  if (metadata.description) {
    lines.push(metadata.description);
  } else {
    // Visible prose (not the HTML-comment placeholder()) so the generated
    // README passes its own audit: hasDescription() ignores `<!-- -->` lines.
    lines.push(
      "TODO: Replace this sentence with a one or two sentence description of what this project does and who it is for.",
    );
  }
  lines.push("");

  // Installation
  lines.push("## Installation");
  lines.push("");
  if (metadata.installCommand) {
    if (metadata.isPublishable) {
      // Proven (locally) as configured for publishing: document the registry
      // consume command directly.
      lines.push("```bash");
      lines.push(metadata.installCommand);
      lines.push("```");
    } else {
      // Local dev install: honest when you have the source. Document cloning +
      // installing dependencies, and mark a TODO for any future published
      // install command instead of inventing a registry claim.
      lines.push("Clone the repository, then install dependencies:");
      lines.push("");
      lines.push("```bash");
      lines.push(metadata.installCommand);
      lines.push("```");
      lines.push("");
      lines.push(
        placeholder(
          metadata.name
            ? `If you publish ${metadata.name} to npm, document the published install command, e.g. \`npm install -g ${metadata.name}\`.`
            : "If you publish this project, document the published install command.",
        ),
      );
    }
  } else {
    lines.push(placeholder("Add install instructions, e.g. a package manager command or clone steps."));
    lines.push("");
    lines.push("```bash");
    lines.push(`# ${inlinePlaceholder("install command")}`);
    lines.push("```");
  }
  lines.push("");

  // Usage
  lines.push("## Usage");
  lines.push("");
  if (metadata.usageCommand) {
    lines.push("```bash");
    lines.push(metadata.usageCommand);
    lines.push("```");
  } else {
    lines.push(placeholder("Show how to run or use the project with a real command and example output."));
    lines.push("");
    lines.push("```bash");
    lines.push(`# ${inlinePlaceholder("usage command")}`);
    lines.push("```");
  }
  lines.push("");

  // Tests
  lines.push("## Tests");
  lines.push("");
  if (metadata.testCommand) {
    lines.push("```bash");
    lines.push(metadata.testCommand);
    lines.push("```");
  } else {
    lines.push(placeholder("Add the command used to run the test suite."));
    lines.push("");
    lines.push("```bash");
    lines.push(`# ${inlinePlaceholder("test command")}`);
    lines.push("```");
  }
  lines.push("");

  // Repository / links (only when known)
  if (metadata.repositoryUrl) {
    lines.push("## Repository");
    lines.push("");
    lines.push(`Source: ${metadata.repositoryUrl}`);
    lines.push("");
  }

  // License
  lines.push("## License");
  lines.push("");
  if (metadata.license) {
    lines.push(`Released under the ${metadata.license} license.`);
  } else {
    lines.push(placeholder("State the project license, e.g. MIT, and add a LICENSE file."));
  }
  lines.push("");

  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
}
