/**
 * Validate a post-login redirect target to prevent open redirects.
 * Only same-origin relative paths are allowed.
 */
export function safeNextPath(raw: unknown, fallback = "/account"): string {
  if (typeof raw !== "string") return fallback;
  const v = raw.trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\") || v.includes("\n") || v.length > 300) {
    return fallback;
  }
  return v;
}
