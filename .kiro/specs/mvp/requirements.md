# MVP Requirements

## User Story

As a developer publishing a small GitHub project, I want a README auditor and generator so that my repository looks credible without inventing details.

## Acceptance Criteria

1. WHEN the user runs the audit command against a README, THE SYSTEM SHALL parse Markdown and report missing required sections.
2. WHEN the README references missing local files or images, THE SYSTEM SHALL report those broken references with file paths.
3. WHEN badges use placeholder URLs, THE SYSTEM SHALL warn without failing the entire audit.
4. WHEN the user runs the generate command, THE SYSTEM SHALL create starter README content from known project metadata.
5. WHEN metadata is unknown, THE SYSTEM SHALL use clearly marked human-edit placeholders instead of fabricated facts.
6. WHEN verification runs, THE SYSTEM SHALL include deterministic unit tests for audit rules and generator output.
