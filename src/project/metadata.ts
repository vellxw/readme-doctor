import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ProjectMetadata } from "../types.js";

/** Injectable IO surface so metadata detection stays unit testable. */
export interface MetadataIO {
  /** Read a UTF-8 file, returning undefined when it does not exist. */
  readFile: (path: string) => string | undefined;
}

/** Default IO backed by the real filesystem. */
export const defaultMetadataIO: MetadataIO = {
  readFile(path: string): string | undefined {
    try {
      return readFileSync(path, "utf8");
    } catch {
      return undefined;
    }
  },
};

/** Shape of the parts of package.json we read. */
interface PackageJsonLike {
  name?: unknown;
  description?: unknown;
  license?: unknown;
  bin?: unknown;
  scripts?: Record<string, unknown>;
  repository?: unknown;
  private?: unknown;
  publishConfig?: unknown;
}

/**
 * Detect project metadata from a directory.
 *
 * Reads `package.json` and the git config remote when available. Never invents
 * values: fields stay undefined when they cannot be detected, so the generator
 * can mark them as human-edit placeholders.
 */
export function detectMetadata(
  dir: string,
  io: MetadataIO = defaultMetadataIO,
): ProjectMetadata {
  const metadata: ProjectMetadata = { sources: [] };

  applyPackageJson(dir, io, metadata);
  applyGitRemote(dir, io, metadata);

  return metadata;
}

/** Read and apply package.json fields. */
function applyPackageJson(
  dir: string,
  io: MetadataIO,
  metadata: ProjectMetadata,
): void {
  const raw = io.readFile(join(dir, "package.json"));
  if (raw === undefined) {
    return;
  }

  let pkg: PackageJsonLike;
  try {
    pkg = JSON.parse(raw) as PackageJsonLike;
  } catch {
    return;
  }

  metadata.sources.push("package.json");
  metadata.packageManager = "npm";

  // Private flag: a local package.json signal only.
  if (pkg.private === true) {
    metadata.isPrivate = true;
  }

  // Distribution proof (conservative, local-only): not private AND a
  // `publishConfig` object is present. publishConfig is the strongest LOCAL
  // "configured for publishing" signal; we never query the npm registry here.
  const hasPublishConfig =
    typeof pkg.publishConfig === "object" &&
    pkg.publishConfig !== null &&
    !Array.isArray(pkg.publishConfig);
  if (pkg.private !== true && hasPublishConfig) {
    metadata.isPublishable = true;
  }

  if (typeof pkg.name === "string" && pkg.name.trim().length > 0) {
    metadata.name = pkg.name.trim();
  }

  // Compute installCommand honestly. A local package.json does NOT prove the
  // package is published, so only emit a registry-consume command when we have
  // local proof of distribution intent and a real name.
  if (metadata.isPublishable && metadata.name) {
    metadata.installCommand = `npm install ${metadata.name}`;
  } else {
    // Local dev dependency install — always honest when you have the source.
    metadata.installCommand = "npm install";
  }

  if (typeof pkg.description === "string" && pkg.description.trim().length > 0) {
    metadata.description = pkg.description.trim();
  }
  if (typeof pkg.license === "string" && pkg.license.trim().length > 0) {
    metadata.license = pkg.license.trim();
  }

  const binName = readBinName(pkg, metadata.name);
  if (binName) {
    metadata.binName = binName;
    metadata.usageCommand = binName;
  }

  const scripts = pkg.scripts;
  if (scripts && typeof scripts === "object") {
    if (typeof scripts.test === "string" && scripts.test.trim().length > 0) {
      metadata.testCommand = "npm test";
    }
    // Prefer an explicit start script for usage when no bin exists.
    if (!metadata.usageCommand && typeof scripts.start === "string") {
      metadata.usageCommand = "npm start";
    }
  }

  const repoUrl = readRepositoryUrl(pkg.repository);
  if (repoUrl) {
    metadata.repositoryUrl = repoUrl;
    if (!metadata.sources.includes("package.json:repository")) {
      metadata.sources.push("package.json:repository");
    }
  }
}

/** Extract a binary name from the `bin` field. */
function readBinName(pkg: PackageJsonLike, fallbackName?: string): string | undefined {
  const bin = pkg.bin;
  if (typeof bin === "string") {
    return fallbackName ?? undefined;
  }
  if (bin && typeof bin === "object") {
    const keys = Object.keys(bin as Record<string, unknown>);
    if (keys.length > 0) {
      return keys[0];
    }
  }
  return undefined;
}

/** Normalize a package.json `repository` field into an https URL. */
function readRepositoryUrl(repository: unknown): string | undefined {
  let raw: string | undefined;
  if (typeof repository === "string") {
    raw = repository;
  } else if (
    repository &&
    typeof repository === "object" &&
    typeof (repository as { url?: unknown }).url === "string"
  ) {
    raw = (repository as { url: string }).url;
  }
  if (!raw) {
    return undefined;
  }
  return normalizeRemoteUrl(raw);
}

/** Read the origin remote from .git/config and normalize it. */
function applyGitRemote(
  dir: string,
  io: MetadataIO,
  metadata: ProjectMetadata,
): void {
  if (metadata.repositoryUrl) {
    return;
  }
  const config = io.readFile(join(dir, ".git", "config"));
  if (config === undefined) {
    return;
  }

  const url = parseOriginUrl(config);
  if (url) {
    const normalized = normalizeRemoteUrl(url);
    if (normalized) {
      metadata.repositoryUrl = normalized;
      metadata.sources.push("git");
    }
  }
}

/**
 * Parse the `url` of the `[remote "origin"]` section from a git config file.
 * Falls back to the first remote url when origin is absent.
 */
export function parseOriginUrl(gitConfig: string): string | undefined {
  const lines = gitConfig.split(/\r?\n/);
  let inOrigin = false;
  let firstRemoteUrl: string | undefined;
  let originUrl: string | undefined;
  let inAnyRemote = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const sectionMatch = /^\[(.+)\]$/.exec(line);
    if (sectionMatch) {
      const section = sectionMatch[1]?.trim() ?? "";
      inOrigin = /^remote\s+"origin"$/i.test(section);
      inAnyRemote = /^remote\s+"/i.test(section);
      continue;
    }
    const urlMatch = /^url\s*=\s*(.+)$/i.exec(line);
    if (urlMatch) {
      const value = urlMatch[1]?.trim();
      if (!value) {
        continue;
      }
      if (inOrigin && !originUrl) {
        originUrl = value;
      }
      if (inAnyRemote && !firstRemoteUrl) {
        firstRemoteUrl = value;
      }
    }
  }

  return originUrl ?? firstRemoteUrl;
}

/**
 * Normalize git remote URLs (ssh or https, with or without `.git`) into a
 * clean browsable https URL. Returns undefined when it cannot be normalized.
 */
export function normalizeRemoteUrl(url: string): string | undefined {
  let value = url.trim();
  if (value.length === 0) {
    return undefined;
  }

  // Strip a leading git+ prefix from package.json style URLs.
  value = value.replace(/^git\+/, "");

  // scp-like syntax: git@github.com:owner/repo.git
  const scpMatch = /^[\w.-]+@([\w.-]+):(.+)$/.exec(value);
  if (scpMatch) {
    const host = scpMatch[1];
    const path = scpMatch[2]?.replace(/\.git$/, "");
    return `https://${host}/${path}`;
  }

  // ssh://git@github.com/owner/repo.git
  const sshMatch = /^ssh:\/\/(?:[\w.-]+@)?([\w.-]+)\/(.+)$/.exec(value);
  if (sshMatch) {
    const host = sshMatch[1];
    const path = sshMatch[2]?.replace(/\.git$/, "");
    return `https://${host}/${path}`;
  }

  // git:// or http(s):// schemes
  const schemeMatch = /^(?:git|https?):\/\/(?:[\w.-]+@)?(.+)$/.exec(value);
  if (schemeMatch) {
    const rest = schemeMatch[1]?.replace(/\.git$/, "");
    return `https://${rest}`;
  }

  return undefined;
}
