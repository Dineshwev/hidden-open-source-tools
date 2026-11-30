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

export function cleanSeoTitle(value: unknown): string {
  return normalizeYearReferences(String(value ?? ""))
    .replace(/\s+\|\s*The Cloud Rain\s*$/i, "")
    .trim();
}

export function cleanSeoDescription(value: unknown): string {
  return normalizeYearReferences(String(value ?? ""));
}
