import { NextRequest } from "next/server";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if ((current + " " + w).trim().length <= maxChars) {
      current = (current + " " + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title") || "The Cloud Rain";
  const subtitle =
    searchParams.get("subtitle") ||
    "Curated Directory of Open Source SaaS Alternatives & Self-Hosted Software";
  const badge = searchParams.get("badge") || "VERIFIED OPEN SOURCE";
  const category = searchParams.get("category") || "Open Source";

  const titleLines = wrapText(title, 34, 2);
  const subtitleLines = wrapText(subtitle, 64, 2);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#050811"/>
      <stop offset="100%" stop-color="#0b132b"/>
    </linearGradient>
    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#818cf8"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="64" y="56" width="260" height="38" rx="19" fill="#0f172a" stroke="#38bdf8" stroke-opacity="0.45"/>
  <text x="194" y="81" text-anchor="middle" fill="#38bdf8" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" letter-spacing="1.5">${escapeXml(badge.slice(0, 26))}</text>
  <text x="1136" y="81" text-anchor="end" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="600">${escapeXml(category.slice(0, 32))}</text>
  ${titleLines
    .map(
      (line, i) =>
        `<text x="64" y="${215 + i * 74}" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="58" font-weight="800">${escapeXml(line)}</text>`
    )
    .join("\n  ")}
  ${subtitleLines
    .map(
      (line, i) =>
        `<text x="64" y="${385 + i * 38}" fill="#cbd5e1" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="400">${escapeXml(line)}</text>`
    )
    .join("\n  ")}
  <rect x="64" y="520" width="1072" height="2" fill="url(#accent)" opacity="0.4"/>
  <text x="64" y="572" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="700">thecloudrain.org</text>
  <text x="1136" y="572" text-anchor="end" fill="#38bdf8" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="600">Open-Source &amp; Self-Hosted Directory</text>
</svg>`;

  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
    },
  });
}
