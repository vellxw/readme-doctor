---
inclusion: always
---

# Project Structure

Expected implementation structure:

- `src/cli/`: command definitions and terminal output.
- `src/markdown/`: Markdown parsing and document model helpers.
- `src/audit/`: audit rules and scoring.
- `src/generate/`: README template generation.
- `src/project/`: metadata detection from package files and git.
- `tests/fixtures/`: README examples and project fixtures.

Keep audit rules pure and easy to test.
