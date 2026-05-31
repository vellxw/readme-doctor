# MVP Design

## Architecture

Build a Node.js TypeScript CLI. The CLI delegates Markdown parsing to a parser module, runs pure audit rules over a normalized document model, and renders terminal output from structured findings. Generation uses templates plus detected metadata.

## Components

- `CliCommands`: `audit` and `generate` commands.
- `MarkdownParser`: reads README content into a structured AST.
- `AuditRules`: deterministic checks for sections, links, images, code blocks, and placeholder badges.
- `ProjectMetadata`: reads package metadata and git remote when available.
- `ReadmeGenerator`: creates starter README content from known metadata.
- `ReportRenderer`: formats findings for terminal output.

## Data Flow

CLI input points to a README or project directory. Parser and metadata modules produce structured data. Audit rules emit findings. Renderer converts findings to readable output. Generator writes or prints README content.

## Error Handling

Missing README, unreadable files, and malformed paths should produce clear CLI errors with non-zero exit codes. Weak README findings should not crash the CLI.

## Testing

Use fixtures for valid and invalid READMEs. Unit test each audit rule and generator behavior. Add a CLI smoke test for `audit` and `generate`.
