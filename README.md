# README Doctor

A developer tool that generates and audits GitHub README files.

## MVP

Build a CLI that scans a README, reports missing sections and broken local references, and can generate a clean starter README from project metadata.

## Current Status

This repository is intentionally empty of application code. It is prepared for Kiro with:

- Kiro steering files in `.kiro/steering/`
- Agent skills in `.kiro/skills/`
- A project builder agent in `.kiro/agents/`
- An MVP spec in `.kiro/specs/mvp/`

## Recommended Stack

- Node.js
- TypeScript
- Commander or Clipanion
- Unified/remark for Markdown parsing
- Vitest

## First Kiro Prompt

Use the `readme-doctor-builder` agent and the `superpowers-workflow` skill to implement the MVP spec. Build the CLI first; a web UI can come later.
