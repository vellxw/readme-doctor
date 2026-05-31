import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runAudit, runGenerate, type CliIO } from "../src/cli/commands.js";
import { readFixture } from "./helpers.js";

/** Capture stdout/stderr for assertions. */
function captureIO(): { io: CliIO; out: string[]; err: string[] } {
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: { stdout: (t) => out.push(t), stderr: (t) => err.push(t) },
    out,
    err,
  };
}

describe("runAudit", () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "rmd-audit-"));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("returns exit code 0 for a healthy README", () => {
    mkdirSync(join(dir, "docs"), { recursive: true });
    writeFileSync(join(dir, "docs", "usage.md"), "# Usage\n");
    writeFileSync(join(dir, "README.md"), readFixture("good-readme.md"));

    const { io, out } = captureIO();
    const code = runAudit({ cwd: dir, noColor: true }, io);
    expect(code).toBe(0);
    expect(out.join("\n")).toContain("PASS");
  });

  it("returns exit code 1 when there are error findings", () => {
    writeFileSync(join(dir, "README.md"), readFixture("missing-sections.md"));
    const { io, out } = captureIO();
    const code = runAudit({ cwd: dir, noColor: true }, io);
    expect(code).toBe(1);
    expect(out.join("\n")).toContain("Missing required section");
  });

  it("returns exit code 2 when the README is missing", () => {
    const { io, err } = captureIO();
    const code = runAudit({ cwd: dir, noColor: true }, io);
    expect(code).toBe(2);
    expect(err.join("\n")).toContain("README not found");
  });
});

describe("runGenerate", () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "rmd-gen-"));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("prints a README to stdout using detected metadata", () => {
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify({ name: "widget", description: "Handy.", license: "MIT", scripts: { test: "vitest" } }),
    );
    const { io, out, err } = captureIO();
    const code = runGenerate({ cwd: dir }, io);
    expect(code).toBe(0);
    expect(out.join("\n")).toContain("# widget");
    expect(err.join("\n")).toContain("package.json");
  });

  it("writes to a file with --out", () => {
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "widget" }));
    const outPath = join(dir, "OUT.md");
    const { io } = captureIO();
    const code = runGenerate({ cwd: dir, out: "OUT.md" }, io);
    expect(code).toBe(0);
    expect(existsSync(outPath)).toBe(true);
    expect(readFileSync(outPath, "utf8")).toContain("# widget");
  });

  it("refuses to overwrite without --force", () => {
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "widget" }));
    writeFileSync(join(dir, "OUT.md"), "existing");
    const { io, err } = captureIO();
    const code = runGenerate({ cwd: dir, out: "OUT.md" }, io);
    expect(code).toBe(2);
    expect(err.join("\n")).toContain("already exists");
    expect(readFileSync(join(dir, "OUT.md"), "utf8")).toBe("existing");
  });

  it("overwrites with --force", () => {
    writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "widget" }));
    writeFileSync(join(dir, "OUT.md"), "existing");
    const { io } = captureIO();
    const code = runGenerate({ cwd: dir, out: "OUT.md", force: true }, io);
    expect(code).toBe(0);
    expect(readFileSync(join(dir, "OUT.md"), "utf8")).toContain("# widget");
  });

  it("notes missing metadata when nothing is detectable", () => {
    const { io, err } = captureIO();
    const code = runGenerate({ cwd: dir }, io);
    expect(code).toBe(0);
    expect(err.join("\n")).toContain("no project metadata detected");
  });
});
