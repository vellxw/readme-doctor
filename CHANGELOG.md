# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-05-31

### Added

- `audit` command: parses a README with a real Markdown parser and reports
  - missing required sections (title, description, install, usage, tests, license),
  - broken local links, including reference-style links,
  - broken image references, including local `<img src="...">` in raw HTML,
  - placeholder badge URLs (warning),
  - empty code blocks (warning).
- `generate` command: creates a starter README from detected project metadata
  (`package.json` and the git remote), using honest `TODO` placeholders when
  data is unknown and never fabricating install commands.
- Readable terminal report with a `--no-color` option.
- Deterministic unit tests with fixtures, and CI for install, lint, typecheck,
  test, and build.

[Unreleased]: https://github.com/vellxw/readme-doctor/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/vellxw/readme-doctor/releases/tag/v0.1.0
