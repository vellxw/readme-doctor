import { describe, it, expect } from "vitest";
import { renderAuditReport } from "../src/cli/report.js";
import type { AuditResult } from "../src/types.js";

const baseResult: AuditResult = {
  readmePath: "README.md",
  findings: [],
  summary: { error: 0, warning: 0, info: 0 },
  ok: true,
};

describe("renderAuditReport", () => {
  it("reports a clean README", () => {
    const out = renderAuditReport(baseResult, { noColor: true });
    expect(out).toContain("No issues found");
    expect(out).toContain("PASS");
  });

  it("lists findings sorted by severity with rule ids", () => {
    const result: AuditResult = {
      readmePath: "README.md",
      findings: [
        { ruleId: "placeholder-badge", severity: "warning", message: "Badge placeholder.", line: 3 },
        { ruleId: "required-sections", severity: "error", message: "Missing required section: Usage." },
      ],
      summary: { error: 1, warning: 1, info: 0 },
      ok: false,
    };
    const out = renderAuditReport(result, { noColor: true });
    const errorIdx = out.indexOf("Missing required section");
    const warnIdx = out.indexOf("Badge placeholder");
    // Error should be listed before warning.
    expect(errorIdx).toBeGreaterThanOrEqual(0);
    expect(warnIdx).toBeGreaterThan(errorIdx);
    expect(out).toContain("[required-sections]");
    expect(out).toContain("line 3");
    expect(out).toContain("FAIL");
  });

  it("emits no ANSI escape codes when noColor is set", () => {
    const result: AuditResult = {
      readmePath: "README.md",
      findings: [
        { ruleId: "empty-code-block", severity: "warning", message: "Empty code block.", line: 5 },
      ],
      summary: { error: 0, warning: 1, info: 0 },
      ok: true,
    };
    const out = renderAuditReport(result, { noColor: true });
    // eslint-disable-next-line no-control-regex
    expect(out).not.toMatch(/\u001b\[/);
  });

  it("pluralizes counts correctly", () => {
    const result: AuditResult = {
      readmePath: "README.md",
      findings: [
        { ruleId: "broken-image", severity: "error", message: "x" },
        { ruleId: "broken-image", severity: "error", message: "y" },
      ],
      summary: { error: 2, warning: 0, info: 0 },
      ok: false,
    };
    const out = renderAuditReport(result, { noColor: true });
    expect(out).toContain("2 errors");
    expect(out).toContain("0 warnings");
  });
});
