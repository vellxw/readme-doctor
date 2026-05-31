/**
 * Helpers for classifying links and image references during the audit.
 *
 * Kept pure and dependency-free so they are trivial to unit test.
 */

/** Known placeholder hosts/paths that indicate an unconfigured badge or link. */
const PLACEHOLDER_PATTERNS: RegExp[] = [
  /example\.com/i,
  /your[-_.]?(?:username|user|org|name|project|repo|domain)/i,
  /<[^>]+>/, // angle-bracket placeholder like <username>
  /\{\{[^}]+\}\}/, // mustache placeholder like {{repo}}
  /\busername\/repo(?:sitory)?\b/i,
  /\bowner\/repo(?:sitory)?\b/i,
  /\buser\/repo(?:sitory)?\b/i,
  /\bTODO\b/i,
  /placeholder/i,
  /shields\.io\/badge\/[^/]*(?:label|text|name)/i,
];

/** True when a URL points to an external resource (http/https/protocol). */
export function isExternalUrl(url: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(url) || /^[a-z][a-z0-9+.-]*:/i.test(url);
}

/** True when a URL is a pure in-document anchor like `#usage`. */
export function isAnchor(url: string): boolean {
  return url.startsWith("#");
}

/** True when a URL is a mailto/tel style scheme that has no local target. */
export function isNonFileScheme(url: string): boolean {
  return /^(?:mailto|tel|sms):/i.test(url);
}

/**
 * Whether a reference points to a local file path that should exist on disk.
 *
 * Excludes external URLs, anchors, mailto links, and empty targets.
 */
export function isLocalReference(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed.length === 0) {
    return false;
  }
  if (isAnchor(trimmed)) {
    return false;
  }
  if (isExternalUrl(trimmed)) {
    return false;
  }
  if (isNonFileScheme(trimmed)) {
    return false;
  }
  return true;
}

/**
 * Strip any in-document anchor or query string from a local path so existence
 * checks resolve the real file (e.g. `docs/guide.md#intro` -> `docs/guide.md`).
 */
export function localPathOf(url: string): string {
  const trimmed = url.trim();
  const hashIndex = trimmed.indexOf("#");
  const queryIndex = trimmed.indexOf("?");
  let end = trimmed.length;
  if (hashIndex >= 0) {
    end = Math.min(end, hashIndex);
  }
  if (queryIndex >= 0) {
    end = Math.min(end, queryIndex);
  }
  return decodeURiComponentSafe(trimmed.slice(0, end));
}

/** Decode percent-encoding without throwing on malformed input. */
function decodeURiComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** True when a URL looks like an unconfigured placeholder. */
export function isPlaceholderUrl(url: string): boolean {
  return PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(url));
}

/** True when a link/image is likely a badge (shields.io, badge image, CI svg). */
export function looksLikeBadge(url: string): boolean {
  return (
    /shields\.io/i.test(url) ||
    /badge/i.test(url) ||
    /\.svg(?:\?|$)/i.test(url) ||
    /badgen\.net/i.test(url) ||
    /img\.shields/i.test(url)
  );
}
