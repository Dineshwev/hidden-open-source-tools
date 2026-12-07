function normalizeYearReferences(value: string): string {
  return value
    // Upgrade stale 2020-2025 year tags to 2026 while preserving 2026
    .replace(/\b20(?:2[0-5])\b/g, "2026")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/([,;:])\s*([|–—-])/g, "$2")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+\|\s*The Cloud Rain(?:\s+\|\s*The Cloud Rain)+\s*$/i, " | The Cloud Rain")
    .replace(/^\s*[|–—,:;-]+|[|–—,:;-]+\s*$/g, "")
    .trim();
}

export function isValidSlug(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const normalized = value.trim().toLowerCase();
  return (
    normalized.length > 0 &&
    normalized !== "null" &&
    normalized !== "undefined" &&
    normalized !== "none"
  );
}

export function fitSeoTitle(value: string, maxLength = 43): string {
  const cleaned = normalizeYearReferences(value)
    .replace(/\s+\|\s*The Cloud Rain\s*$/i, "")
    .trim();
  if (cleaned.length <= maxLength) return cleaned;

  const sliced = cleaned.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(" ");
  const candidate = lastSpace >= Math.floor(maxLength * 0.55) ? sliced.slice(0, lastSpace) : sliced;
  return candidate
    .replace(/[\s|–—,:;&/+(-]+$/g, "")
    .replace(/\s+\b(?:and|or|for|with|to|of|in|on|the|a|an|vs)$/i, "")
    .trim();
}

export function cleanSeoTitle(value: unknown, maxLength?: number): string {
  const cleaned = normalizeYearReferences(String(value ?? ""))
    .replace(/\s+\|\s*The Cloud Rain\s*$/i, "")
    .trim();
  if (typeof maxLength === "number" && maxLength > 0) {
    return fitSeoTitle(cleaned, maxLength);
  }
  return cleaned;
}

export function cleanSeoDescription(value: unknown, maxLength = 158): string {
  const cleaned = normalizeYearReferences(String(value ?? ""));
  if (cleaned.length <= maxLength) return cleaned;
  const sliced = cleaned.slice(0, maxLength - 3);
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace >= Math.floor(maxLength * 0.65) ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.replace(/[\s,:;–—-]+$/g, "").trimEnd()}...`;
}
