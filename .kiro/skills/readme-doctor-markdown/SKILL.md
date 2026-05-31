---
name: readme-doctor-markdown
description: Build and review README auditing and generation behavior. Use when implementing Markdown parsing, section detection, badges, link checks, CLI reports, README templates, project metadata detection, or audit scoring.
---

# README Doctor Markdown

Use this skill for CLI, Markdown parsing, audit rules, and generation.

## Product Constraints

- Parse Markdown with a real parser.
- Do not fabricate badges, screenshots, demos, package names, or install commands.
- Prefer actionable audit messages over vague scores.
- Keep rules deterministic and testable.

## MVP Audit Rules

- Required sections: title, description, install, usage, test, license.
- Warn when links to local files do not exist.
- Warn when image references are broken.
- Warn when code blocks are empty.
- Warn when badges point to placeholder URLs.

## Generation Guidance

- Generate a starter README from known metadata only.
- Use placeholders only when clearly marked for human editing.
- Keep output concise and practical.

## Testing Guidance

- Use fixtures for good README, missing sections, broken local link, broken image, and placeholder badge.
- Snapshot CLI output only after stabilizing message wording.
