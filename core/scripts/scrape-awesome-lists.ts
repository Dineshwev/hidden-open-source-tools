/**
 * scrape-awesome-lists.ts
 *
 * Scrapes awesome-selfhosted, free-for-dev, and awesome-cli-apps from GitHub,
 * deduplicates against ALL existing rows in `open_source_tools` (approved,
 * rejected, pending — nothing existing is ever modified or overwritten),
 * and inserts only brand-new tools with status = 'pending'.
 *
 * Run:
 *   npx tsx scripts/scrape-awesome-lists.ts
 *   npx tsx scripts/scrape-awesome-lists.ts --dry-run
 *   npx tsx scripts/scrape-awesome-lists.ts --source=awesome-selfhosted
 */

import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import * as ws from "ws";
import { fetchAllSupabaseRows } from "./fetch-all-supabase-rows";

dotenv.config({ path: ".env.local" });

type SourceConfig = {
  key: string;
  urls: string[];
};

const SOURCES: SourceConfig[] = [
  {
    key: "awesome-selfhosted",
    urls: [
      "https://raw.githubusercontent.com/awesome-selfhosted/awesome-selfhosted/master/README.md",
      "https://raw.githubusercontent.com/awesome-selfhosted/awesome-selfhosted/main/README.md",
    ],
  },
  {
    key: "free-for-dev",
    urls: [
      "https://raw.githubusercontent.com/ripienaar/free-for-dev/master/README.md",
      "https://raw.githubusercontent.com/ripienaar/free-for-dev/main/README.md",
    ],
  },
  {
    key: "awesome-cli-apps",
    urls: [
      "https://raw.githubusercontent.com/agarrharr/awesome-cli-apps/main/readme.md",
      "https://raw.githubusercontent.com/agarrharr/awesome-cli-apps/master/readme.md",
    ],
  },
];

const SKIP_HEADINGS = new Set([
  "table of contents",
  "contents",
  "contributing",
  "license",
  "list of licenses",
  "anti-features",
  "external links",
  "other lists",
  "related",
  "sponsors",
  "backers",
]);

type ExistingTool = {
  slug: string | null;
  url: string | null;
  name: string | null;
  github_url: string | null;
};

type ScrapedTool = {
  name: string;
  slug: string;
  description: string;
  url: string;
  github_url: string | null;
  category: string;
  source_list: string;
  status: "pending";
  github_stars: number;
};

function getOptionValue(name: string): string | null {
  const prefix = `${name}=`;
  const inline = process.argv.find((a) => a.startsWith(prefix));
  if (inline) return inline.slice(prefix.length).replace(/^["']|["']$/g, "");
  const idx = process.argv.indexOf(name);
  const next = idx >= 0 ? process.argv[idx + 1] : undefined;
  return next && !next.startsWith("--") ? next.replace(/^["']|["']$/g, "") : null;
}

function normalizeUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    const path = u.pathname.replace(/\/+$/, "").toLowerCase();
    return `${host}${path}`;
  } catch {
    return null;
  }
}

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function extractGitHubUrl(primaryUrl: string, restOfLine: string): string | null {
  const check = (u: string): string | null => {
    try {
      const parsed = new URL(u);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
      if (host !== "github.com") return null;
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts.length < 2) return null;
      return `https://github.com/${parts[0]}/${parts[1].replace(/\.git$/i, "")}`;
    } catch {
      return null;
    }
  };

  // 1. Check primary link
  const fromPrimary = check(primaryUrl);
  if (fromPrimary) return fromPrimary;

  // 2. Check [Source Code](https://github.com/...) or any github.com/owner/repo link on the line
  const match = restOfLine.match(/https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/i);
  if (match) return check(match[0]);

  return null;
}

function cleanDescription(raw: string): string {
  return raw
    // Remove awesome-selfhosted trailing metadata like ([Demo](...), [Source Code](...)) `MIT` `Go`
    .replace(/\(\s*\[(?:Demo|Source Code|Clients|Docs)[^\n]*$/i, "")
    .replace(/`[^`]+`/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .replace(/^[-–—:\s]+/, "")
    .trim()
    .slice(0, 500);
}

async function fetchMarkdown(urls: string[]): Promise<string> {
  for (const url of urls) {
    const res = await fetch(url, {
      headers: { "User-Agent": "CloudRainScraper/1.0" },
    });
    if (res.ok) return await res.text();
  }
  throw new Error(`Failed to fetch markdown from: ${urls.join(", ")}`);
}

function parseAwesomeMarkdown(markdown: string, sourceKey: string): ScrapedTool[] {
  const lines = markdown.split(/\r?\n/);
  const items: ScrapedTool[] = [];
  let currentCategory = "Uncategorized";
  let skipSection = false;

  for (const line of lines) {
    // Track ## / ### headings as category
    const headingMatch = line.match(/^#{2,4}\s+(.+)$/);
    if (headingMatch) {
      const heading = headingMatch[1]
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[*_`]/g, "")
        .trim();
      skipSection = SKIP_HEADINGS.has(heading.toLowerCase());
      if (!skipSection) currentCategory = heading;
      continue;
    }

    if (skipSection) continue;

    // Match bullet lines: - [Name](https://...) - Description  OR  * [Name](https://...) — Description
    const itemMatch = line.match(/^\s*[-*]\s+\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)\s*[-–—:]\s*(.+)$/);
    if (!itemMatch) continue;

    const name = itemMatch[1].replace(/[*_`]/g, "").trim();
    const url = itemMatch[2].trim();
    const rawDesc = itemMatch[3].trim();

    if (!name || name.length > 100) continue;
    if (url.includes("#") && !url.includes("github.com")) continue;

    const slug = toSlug(name);
    if (!slug) continue;

    const githubUrl = extractGitHubUrl(url, rawDesc);
    const description = cleanDescription(rawDesc) || `${name} open-source tool.`;

    items.push({
      name,
      slug,
      description,
      url,
      github_url: githubUrl,
      category: currentCategory,
      source_list: sourceKey,
      status: "pending",
      github_stars: 0,
    });
  }

  return items;
}

async function main() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
  }

  const dryRun = process.argv.includes("--dry-run");
  const sourceFilter = getOptionValue("--source");

  const activeSources =
    sourceFilter && sourceFilter !== "all"
      ? SOURCES.filter((s) => s.key === sourceFilter)
      : SOURCES;

  if (activeSources.length === 0) {
    throw new Error(`Unknown --source="${sourceFilter}". Use: awesome-selfhosted, free-for-dev, awesome-cli-apps, or all`);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    realtime: { transport: ws as any },
  });

  console.log("🔍 Loading existing tools from open_source_tools for deduplication...");
  const existing = await fetchAllSupabaseRows<ExistingTool>(() =>
    supabase
      .from("open_source_tools")
      .select("slug, url, name, github_url")
      .order("id", { ascending: true })
  );

  const existingSlugs = new Set<string>();
  const existingUrls = new Set<string>();
  const existingNames = new Set<string>();
  const existingGhUrls = new Set<string>();

  for (const row of existing) {
    if (row.slug) existingSlugs.add(row.slug.toLowerCase());
    if (row.name) existingNames.add(row.name.toLowerCase().trim());
    const nu = normalizeUrl(row.url);
    if (nu) existingUrls.add(nu);
    const ngh = normalizeUrl(row.github_url);
    if (ngh) existingGhUrls.add(ngh);
  }

  console.log(`✅ Loaded ${existing.length} existing tools (all statuses protected).\n`);

  const newTools: ScrapedTool[] = [];

  for (const source of activeSources) {
    console.log(`📥 Fetching ${source.key}...`);
    const md = await fetchMarkdown(source.urls);
    const parsed = parseAwesomeMarkdown(md, source.key);

    let addedForSource = 0;
    for (const item of parsed) {
      const normUrl = normalizeUrl(item.url);
      const normGh = normalizeUrl(item.github_url);
      const normName = item.name.toLowerCase().trim();

      if (
        existingSlugs.has(item.slug) ||
        existingNames.has(normName) ||
        (normUrl && existingUrls.has(normUrl)) ||
        (normGh && existingGhUrls.has(normGh))
      ) {
        continue;
      }

      // Mark seen so duplicates across lists aren't inserted twice
      existingSlugs.add(item.slug);
      existingNames.add(normName);
      if (normUrl) existingUrls.add(normUrl);
      if (normGh) existingGhUrls.add(normGh);

      newTools.push(item);
      addedForSource++;
    }

    console.log(`  • ${source.key}: parsed ${parsed.length}, brand-new: ${addedForSource}`);
  }

  console.log(`\n🆕 Total brand-new tools to insert: ${newTools.length}`);

  if (dryRun) {
    console.log("🧪 Dry run enabled — nothing inserted.");
    console.log("Sample new tools:", newTools.slice(0, 10).map((t) => `${t.name} (${t.source_list})`));
    return;
  }

  if (newTools.length === 0) {
    console.log("✅ Your database is already up to date — no new tools found.");
    return;
  }

  // Insert in batches of 100 (NEVER upsert, so existing rows cannot be overwritten)
  const BATCH_SIZE = 100;
  let inserted = 0;
  let failed = 0;

  for (let i = 0; i < newTools.length; i += BATCH_SIZE) {
    const batch = newTools.slice(i, i + BATCH_SIZE);
    const { error } = await supabase.from("open_source_tools").insert(batch);

    if (!error) {
      inserted += batch.length;
      console.log(`  ✅ Inserted ${inserted}/${newTools.length}...`);
    } else {
      // Fallback row-by-row if a single row hits a DB constraint
      console.warn(`  ⚠️ Batch error (${error.message}) — inserting row-by-row...`);
      for (const row of batch) {
        const { error: rowErr } = await supabase.from("open_source_tools").insert(row);
        if (rowErr) {
          failed++;
          console.error(`    ❌ Skipped "${row.name}": ${rowErr.message}`);
        } else {
          inserted++;
        }
      }
    }
  }

  console.log("\n──────────────────────────────────────────────────");
  console.log("📊 SCRAPE SUMMARY");
  console.log("──────────────────────────────────────────────────");
  console.log(`🆕 New tools inserted (status='pending'): ${inserted}`);
  console.log(`❌ Failed: ${failed}`);
  console.log("──────────────────────────────────────────────────\n");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});