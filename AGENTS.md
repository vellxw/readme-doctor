# Agent Guide: README Doctor

Use Claude Opus 4.8 in Kiro for this repository.

## Project Intent

Build a practical README generator and auditor that helps small GitHub projects look credible quickly.

## Required Workflow

- Load `.kiro/skills/superpowers-workflow/SKILL.md` before implementation work.
- Load `.kiro/skills/readme-doctor-markdown/SKILL.md` when touching Markdown parsing, audit rules, templates, CLI output, or README generation.
- Load `.kiro/skills/github-publish-readiness/SKILL.md` before preparing the public repository.
- Use `.kiro/specs/mvp/` as the first source of truth.

## Quality Bar

- Use a Markdown parser, not fragile regex-only parsing.
- CLI output must be readable in plain terminals.
- Audit rules must be deterministic and unit tested.
- Generated README content must avoid fake badges, fake demos, and fake install commands.
