import pc from "picocolors";
import type { AuditResult, Finding, Severity } from "../types.js";

/** Options controlling report rendering. */
export interface RenderOptions {
  /** Disable ANSI colors (useful for tests and piping). */
  noColor?: boolean;
}

/** Severity ordering for stable, readable grouping. */
const SEVERITY_ORDER: Severity[] = ["error", "warning", "info"];

const SEVERITY_LABEL: Record<Severity, string> = {
  error: "error",
  warning: "warning",
  info: "info",
};

/** A minimal color palette that respects the noColor flag. */
function palette(noColor: boolean) {
  const identity = (value: string): string => value;
  if (noColor) {
    return {
      bold: identity,
      dim: identity,
      red: identity,
      yellow: identity,
      cyan: identity,
      green: identity,
    };
  }
  return {
    bold: pc.bold,
    dim: pc.dim,
    red: pc.red,
    yellow: pc.yellow,
    cyan: pc.cyan,
    green: pc.green,
  };
}

/** Colorize a severity label. */
function colorSeverity(
  severity: Severity,
  colors: ReturnType<typeof palette>,
): string {
  const label = SEVERITY_LABEL[severity];
  switch (severity) {
    case "error":
      return colors.red(label);
    case "warning":
      return colors.yellow(label);
    case "info":
      return colors.cyan(label);
  }
}

/** Render a single finding line. */
function renderFinding(
  finding: Finding,
  colors: ReturnType<typeof palette>,
): string {
  const severity = colorSeverity(finding.severity, colors);
  const location = finding.line ? colors.dim(`line ${finding.line}`) : colors.dim("—");
  return `  ${severity}  ${location}  ${finding.message}  ${colors.dim(`[${finding.ruleId}]`)}`;
}

/**
 * Render an audit result into a readable, plain-terminal-friendly report.
 *
 * Output is deterministic: findings keep their rule order, and the summary line
 * is stable so it can be snapshot tested.
 */
export function renderAuditReport(
  result: AuditResult,
  options: RenderOptions = {},
): string {
  const colors = palette(options.noColor ?? false);
  const lines: string[] = [];

  lines.push(colors.bold(`README audit: ${result.readmePath}`));
  lines.push("");

  if (result.findings.length === 0) {
    lines.push(colors.green("No issues found. This README looks healthy."));
    lines.push("");
    lines.push(summaryLine(result, colors));
    return lines.join("\n");
  }

  const sorted = [...result.findings].sort(
    (a, b) =>
      SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity),
  );

  for (const finding of sorted) {
    lines.push(renderFinding(finding, colors));
  }

  lines.push("");
  lines.push(summaryLine(result, colors));
  return lines.join("\n");
}

/** Build the trailing summary line. */
function summaryLine(
  result: AuditResult,
  colors: ReturnType<typeof palette>,
): string {
  const { error, warning, info } = result.summary;
  const parts = [
    colors.red(`${error} error${error === 1 ? "" : "s"}`),
    colors.yellow(`${warning} warning${warning === 1 ? "" : "s"}`),
    colors.cyan(`${info} info`),
  ];
  const status = result.ok
    ? colors.green("PASS")
    : colors.red("FAIL");
  return `${colors.bold("Summary:")} ${parts.join(", ")}  ${status}`;
}
