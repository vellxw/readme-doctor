import { describe, it, expect } from "vitest";
import { join } from "node:path";
import {
  detectMetadata,
  normalizeRemoteUrl,
  parseOriginUrl,
  type MetadataIO,
} from "../src/project/metadata.js";

/** Build an IO stub from a path->content map. */
function ioFrom(files: Record<string, string>): MetadataIO {
  return {
    readFile: (path: string) => files[path],
  };
}

describe("normalizeRemoteUrl", () => {
  it("normalizes scp-style ssh remotes", () => {
    expect(normalizeRemoteUrl("git@github.com:acme/widget.git")).toBe(
      "https://github.com/acme/widget",
    );
  });

  it("normalizes ssh:// remotes", () => {
    expect(normalizeRemoteUrl("ssh://git@github.com/acme/widget.git")).toBe(
      "https://github.com/acme/widget",
    );
  });

  it("normalizes https remotes and strips .git", () => {
    expect(normalizeRemoteUrl("https://github.com/acme/widget.git")).toBe(
      "https://github.com/acme/widget",
    );
  });

  it("strips a git+ prefix", () => {
    expect(normalizeRemoteUrl("git+https://github.com/acme/widget.git")).toBe(
      "https://github.com/acme/widget",
    );
  });

  it("returns undefined for unparseable input", () => {
    expect(normalizeRemoteUrl("not a url")).toBeUndefined();
  });
});

describe("parseOriginUrl", () => {
  it("reads the origin remote url", () => {
    const config = [
      '[core]',
      '\trepositoryformatversion = 0',
      '[remote "origin"]',
      '\turl = git@github.com:acme/widget.git',
      '\tfetch = +refs/heads/*:refs/remotes/origin/*',
    ].join("\n");
    expect(parseOriginUrl(config)).toBe("git@github.com:acme/widget.git");
  });

  it("falls back to the first remote when origin is absent", () => {
    const config = [
      '[remote "upstream"]',
      '\turl = https://github.com/other/widget.git',
    ].join("\n");
    expect(parseOriginUrl(config)).toBe("https://github.com/other/widget.git");
  });

  it("returns undefined when there is no remote", () => {
    expect(parseOriginUrl("[core]\n\tbare = false\n")).toBeUndefined();
  });
});

describe("detectMetadata", () => {
  const dir = "/proj";

  it("reads name, description, license, bin, and scripts from package.json", () => {
    const pkg = JSON.stringify({
      name: "widget",
      description: "A handy widget.",
      license: "MIT",
      bin: { widget: "dist/bin.js" },
      scripts: { test: "vitest run", start: "node dist/index.js" },
    });
    const meta = detectMetadata(dir, ioFrom({ [join(dir, "package.json")]: pkg }));

    expect(meta.name).toBe("widget");
    expect(meta.description).toBe("A handy widget.");
    expect(meta.license).toBe("MIT");
    expect(meta.binName).toBe("widget");
    // No publishConfig and not private: a local package.json does NOT prove the
    // package is published, so the honest command is a local dependency install.
    expect(meta.installCommand).toBe("npm install");
    expect(meta.isPublishable).toBeFalsy();
    expect(meta.usageCommand).toBe("widget");
    expect(meta.testCommand).toBe("npm test");
    expect(meta.sources).toContain("package.json");
  });

  it("treats a non-private package with publishConfig as publishable", () => {
    const pkg = JSON.stringify({
      name: "widget",
      publishConfig: { access: "public" },
    });
    const meta = detectMetadata(dir, ioFrom({ [join(dir, "package.json")]: pkg }));

    expect(meta.isPublishable).toBe(true);
    expect(meta.installCommand).toBe("npm install widget");
  });

  it("treats a private package as non-publishable with a local install command", () => {
    const pkg = JSON.stringify({
      name: "widget",
      private: true,
      publishConfig: { access: "public" },
    });
    const meta = detectMetadata(dir, ioFrom({ [join(dir, "package.json")]: pkg }));

    expect(meta.isPrivate).toBe(true);
    expect(meta.isPublishable).toBeFalsy();
    expect(meta.installCommand).toBe("npm install");
  });

  it("reads the repository url from the git config when package.json lacks it", () => {
    const pkg = JSON.stringify({ name: "widget" });
    const config = '[remote "origin"]\n\turl = git@github.com:acme/widget.git\n';
    const meta = detectMetadata(
      dir,
      ioFrom({
        [join(dir, "package.json")]: pkg,
        [join(dir, ".git", "config")]: config,
      }),
    );
    expect(meta.repositoryUrl).toBe("https://github.com/acme/widget");
    expect(meta.sources).toContain("git");
  });

  it("prefers a package.json repository field over git", () => {
    const pkg = JSON.stringify({
      name: "widget",
      repository: { type: "git", url: "git+https://github.com/acme/widget.git" },
    });
    const config = '[remote "origin"]\n\turl = git@github.com:other/other.git\n';
    const meta = detectMetadata(
      dir,
      ioFrom({
        [join(dir, "package.json")]: pkg,
        [join(dir, ".git", "config")]: config,
      }),
    );
    expect(meta.repositoryUrl).toBe("https://github.com/acme/widget");
  });

  it("returns empty metadata with no sources when nothing is detectable", () => {
    const meta = detectMetadata(dir, ioFrom({}));
    expect(meta.sources).toEqual([]);
    expect(meta.name).toBeUndefined();
    expect(meta.installCommand).toBeUndefined();
  });

  it("ignores malformed package.json without throwing", () => {
    const meta = detectMetadata(
      dir,
      ioFrom({ [join(dir, "package.json")]: "{ not json" }),
    );
    expect(meta.name).toBeUndefined();
    expect(meta.sources).toEqual([]);
  });

  it("does not treat an array publishConfig as publishable", () => {
    const pkg = JSON.stringify({ name: "widget", publishConfig: [] });
    const meta = detectMetadata(dir, ioFrom({ [join(dir, "package.json")]: pkg }));
    expect(meta.isPublishable).toBeFalsy();
    expect(meta.installCommand).toBe("npm install");
  });
});
