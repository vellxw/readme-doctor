# README Doctor

Audit and generate honest GitHub README files from your terminal.

README Doctor parses your `README.md` with a real Markdown parser, reports
missing sections and broken local references, and can scaffold a starter README
from your project metadata. It never invents badges, screenshots, or install
commands. When something is unknown, it leaves a clearly marked `TODO`
placeholder for you to fill in.

## Features

- Audit a README for the sections a credible project needs: title,
  description, install, usage, tests, and license.
- Detect broken local links and broken image references, with file paths.
- Warn on badges that still point at placeholder URLs.
- Warn on empty code blocks.
- Generate a starter README from `package.json` and the git remote, using
  honest placeholders only where data is missing.
- Readable, plain-terminal output with a `--no-color` option for piping.

## Installation

Requires Node.js 20 or newer.

README Doctor is not on npm yet. Install it from source:

```bash
git clone https://github.com/vellxw/readme-doctor.git
cd readme-doctor
npm install
npm run build
npm link
```

`npm link` puts the `readme-doctor` command on your PATH, so you can run it from
any project directory.

> Once the package is published to npm, you will be able to install it globally
> with `npm install -g readme-doctor` or run it with `npx readme-doctor`. See
> [Before publishing](#before-publishing).

## Usage

Audit the `README.md` in the current directory:

```bash
readme-doctor audit
```

Audit a specific file and disable colors:

```bash
readme-doctor audit --file docs/README.md --no-color
```

Generate a starter README from detected metadata and print it to stdout:

```bash
readme-doctor generate
```

Write the generated README to a file:

```bash
readme-doctor generate --out README.md
```

### Example audit output

```text
README audit: README.md

  error  line 1  Missing required section: Usage.  [required-sections]
  warning  line 7  Badge points to a placeholder URL: "https://example.com/x.svg". Replace it with a real badge or remove it.  [placeholder-badge]

Summary: 1 error, 1 warning, 0 info  FAIL
```

### Exit codes

| Code | Meaning                                            |
| ---- | -------------------------------------------------- |
| 0    | Audit passed (no errors) or generate succeeded.    |
| 1    | Audit found error-severity issues.                 |
| 2    | A file could not be read or written.               |

### Commands

| Command            | Description                                                  |
| ------------------ | ------------------------------------------------------------ |
| `audit`            | Audit a README for missing sections and broken references.   |
| `generate`         | Generate a starter README from detected project metadata.    |

Run `readme-doctor <command> --help` for the full option list.

## Tests

```bash
npm test
```

The suite uses Vitest with deterministic fixtures for the audit rules, Markdown
parser, metadata detection, generator, and CLI commands. To run the full
verification locally:

```bash
npm install
npm run lint
npm test
npm run build
```

## Project structure

```text
src/
  cli/        command definitions, terminal report rendering, and the bin entry
  markdown/   Markdown parsing into a normalized document model
  audit/      deterministic audit rules and the audit runner
  generate/   honest README template generation
  project/    metadata detection from package files and git
tests/        unit tests and fixtures
```

## Publishing notes

- The package builds to `dist/` via `tsup` and ships ESM with type
  declarations.
- `npm run build` must pass before publishing; the `files` field limits the
  published package to `dist`.
- CI runs install, lint, test, and build on every push and pull request (see
  `.github/workflows/ci.yml`).
- Update the repository URL placeholders in this README before the first public
  release.

## Roadmap

Realistic next steps after the MVP:

- Configurable required-section sets.
- JSON output mode for the `audit` command.
- Optional external link checking (opt-in, network-aware).

## Before publishing

A short, honest checklist for the first public release:

- Publish to npm if and when you want global/`npx` installs, then update the
  Installation section to document `npm install -g readme-doctor`.
- Add real badges (CI status, npm version) only after the workflow is public,
  and link them to the real workflow and package.
- Add a `CHANGELOG.md` and tag the first release (for example `v0.1.0`).
- Run `npm install`, `npm run lint`, `npm test`, and `npm run build` and
  confirm they pass on a clean checkout.

## License

Released under the MIT license. See [LICENSE](LICENSE).
