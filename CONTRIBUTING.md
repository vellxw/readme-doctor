# Contributing to README Doctor

Thanks for your interest in improving README Doctor. This guide covers the
basics for getting set up and sending a change.

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer

## Setup

```bash
git clone https://github.com/vellxw/readme-doctor.git
cd readme-doctor
npm install
```

## Development workflow

Run the CLI directly from source while developing:

```bash
npm run dev -- audit --file README.md
```

Before opening a pull request, run the full local verification. These are the
same checks CI runs:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Tests

- Tests live in `tests/` and use [Vitest](https://vitest.dev).
- Audit rules, the Markdown parser, metadata detection, the generator, and the
  CLI commands are covered by deterministic unit tests with fixtures.
- Add or update tests for any behavior change. Prefer injecting `pathExists`
  and IO stubs (see existing tests) so cases stay deterministic and avoid
  touching the real filesystem.

## Code style

- TypeScript, ES modules, strict mode.
- Keep audit rules pure and easy to test.
- Use a real Markdown parser, not regex-only parsing.
- Generated README content must stay honest: never invent badges, demos,
  package names, or install commands. Use clearly marked `TODO` placeholders
  when data is unknown.

## Commit and pull requests

- Keep commits focused and write clear messages.
- Describe what changed and how you verified it in the pull request.
- Link any related issue.

## Reporting issues

Open an issue at https://github.com/vellxw/readme-doctor/issues with steps to
reproduce, the command you ran, and what you expected versus what happened.
