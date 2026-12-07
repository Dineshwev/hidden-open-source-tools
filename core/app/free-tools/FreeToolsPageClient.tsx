"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { Search, X, Star, Sparkles, Filter, Frown, ArrowUpDown, RefreshCw, Bookmark, Share2, Check, Server, Code2, Scale } from "lucide-react";
import ToolCard from "@/components/ToolCard";
import { getSavedSlugs, toggleSaveTool } from "@/lib/saved-tools";
import DockerStackModal from "@/components/tools/DockerStackModal";
import { getReplacedSaaS, POPULAR_SAAS_FILTERS } from "@/lib/saas-replacements-map";
import { resolveToolPricingTier, type PricingTier } from "@/lib/tool-pricing-tier";
import { formatLicense } from "@/lib/utils/license";
import type { ScrapedTool } from "@/lib/types/scraped-tools.types";

const POPULAR_LANGUAGES = ["TypeScript", "Go", "Rust", "Python", "JavaScript", "PHP"] as const;
const POPULAR_LICENSES = [
  { key: "MIT", label: "MIT" },
  { key: "Apache-2.0", label: "Apache 2.0" },
  { key: "AGPL-3.0", label: "AGPL 3.0" },
  { key: "GPL-3.0", label: "GPL 3.0" },
  { key: "BSD", label: "BSD" },
] as const;

type SortOption = "stars" | "newest" | "alpha" | "shuffle";

const CATEGORY_DEFS: { key: string; label: string; keywords?: string[] }[] = [
  { key: "all", label: "All" },
  { key: "developer-tools", label: "Developer Tools", keywords: ["developer tools", "developer-tools", "tool", "dev", "cli", "sdk", "api"] },
  { key: "self-hosting-infrastructure", label: "Self-Hosting & Infrastructure", keywords: ["self-hosting", "infrastructure", "self-host", "docker", "kubernetes", "infra", "server"] },
  { key: "analytics-search", label: "Analytics & Search", keywords: ["analytics", "search", "monitor", "metrics", "log", "observability"] },
  { key: "media-utilities", label: "Media & Utilities", keywords: ["media", "utilities", "image", "video", "audio", "converter", "compress"] },
  { key: "productivity", label: "Productivity", keywords: ["productivity", "todo", "notes", "workflow", "task", "project"] },
  { key: "security", label: "Security", keywords: ["security", "auth", "oauth", "jwt", "vault", "scan", "privacy"] },
  { key: "business-tools", label: "Business Tools", keywords: ["business", "crm", "invoice", "billing", "saas", "marketing"] },
  { key: "community-events", label: "Community & Events", keywords: ["community", "events", "chat", "forum", "meetup", "discussion"] },
  { key: "miscellaneous", label: "Miscellaneous", keywords: [] }
];

function createSeededRandom(seed: number) {
  let value = seed % 2147483647;
  if (value <= 0) value += 2147483646;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function shuffleTools<T>(items: T[], seed: number): T[] {
  const shuffled = [...items];
  const random = createSeededRandom(seed);
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }
  return shuffled;
}

function toolMatchesCategory(tool: ScrapedTool, catKey: string): boolean {
  if (catKey === "all") return true;

  const def = CATEGORY_DEFS.find((category) => category.key === catKey);
  if (!def) return false;

  const rawCat = (tool.raw_category || "").toLowerCase();
  const labelLower = def.label.toLowerCase();

  // Direct category matching
  if (rawCat && (rawCat.includes(labelLower) || labelLower.includes(rawCat))) {
    return true;
  }

  // Keyword haystack fallback
  const haystack = `${tool.title} ${tool.description || ""} ${rawCat} ${tool.source_site || ""}`.toLowerCase();
  if (!def.keywords || def.keywords.length === 0) return true;

  return def.keywords.some((keyword) => haystack.includes(keyword));
}

interface FreeToolsPageClientProps {
  readonly initialTools?: ScrapedTool[];
  readonly initialCount?: number | null;
  readonly initialCategory?: string;
  readonly initialSearch?: string;
  readonly initialSaaS?: string;
  readonly initialLanguage?: string;
  readonly initialLicense?: string;
  readonly categoryCounts?: Record<string, number> | null;
}

export default function FreeToolsPageClient({
  initialTools = [],
  initialCount = null,
  initialCategory = "all",
  initialSearch = "",
  initialSaaS = "all",
  initialLanguage = "all",
  initialLicense = "all",
  categoryCounts: categoryCountsProp
}: FreeToolsPageClientProps) {
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || "all");
  const [selectedSaaS, setSelectedSaaS] = useState<string>(initialSaaS || "all");
  const [selectedLanguage, setSelectedLanguage] = useState<string>(initialLanguage || "all");
  const [selectedLicense, setSelectedLicense] = useState<string>(initialLicense || "all");
  const [selectedPricing, setSelectedPricing] = useState<"all" | PricingTier>("all");
  const [dockerOnly, setDockerOnly] = useState(false);
  const [sortOption, setSortOption] = useState<SortOption>("stars");
  const [shuffleSeed, setShuffleSeed] = useState(Date.now());
  const [savedSlugs, setSavedSlugs] = useState<Set<string>>(new Set());
  const [filterSavedOnly, setFilterSavedOnly] = useState(false);
  const [copiedStack, setCopiedStack] = useState(false);
  const [isComposeModalOpen, setIsComposeModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 36;

  const savedToolsForCompose = useMemo(() => {
    return initialTools
      .filter((t) => savedSlugs.has(t.slug || t.id))
      .map((t) => ({
        id: t.id,
        name: t.title,
        slug: t.slug || t.id,
        category: t.raw_category,
        url: t.webpage_url,
      }));
  }, [initialTools, savedSlugs]);

  const handleExportStack = (toolsToExport: ScrapedTool[]) => {
    if (!toolsToExport || toolsToExport.length === 0) return;
    const lines = [
      "# My Open-Source Stack",
      "",
      ...toolsToExport.map((t) => {
        const link = t.slug ? `https://thecloudrain.org/tools/${t.slug}` : t.webpage_url;
        const desc = t.description ? ` – ${t.description.replace(/\s+/g, " ").slice(0, 110).trim()}...` : "";
        return `- [${t.title}](${link})${desc}`;
      }),
      "",
      "Curated via [The Cloud Rain](https://thecloudrain.org/free-tools)",
    ];
    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      setCopiedStack(true);
      setTimeout(() => setCopiedStack(false), 2500);
    });
  };

  // Sync saved bookmarks from localStorage
  useEffect(() => {
    setSavedSlugs(new Set(getSavedSlugs()));
    const handleSavedChange = () => {
      setSavedSlugs(new Set(getSavedSlugs()));
    };
    window.addEventListener("cloudrain:saved-change", handleSavedChange);
    return () => window.removeEventListener("cloudrain:saved-change", handleSavedChange);
  }, []);

  // Read URL query params client-side so /free-tools Server Component remains statically cached via ISR
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get("search")?.trim();
    const cat = params.get("category")?.trim();
    const saas = params.get("saas")?.trim();
    const lang = params.get("language")?.trim();
    const lic = params.get("license")?.trim();
    const pricing = params.get("pricing")?.trim().toLowerCase();
    if (q) setSearchQuery(q);
    if (cat) setSelectedCategory(cat);
    if (saas) setSelectedSaaS(saas);
    if (lang) setSelectedLanguage(lang);
    if (lic) setSelectedLicense(lic);
    if (pricing === "free" || pricing === "freemium" || pricing === "paid") {
      setSelectedPricing(pricing);
    }
    if (params.get("docker") === "1" || params.get("docker") === "true") {
      setDockerOnly(true);
    }
  }, []);

  // Reset pagination whenever filters or sort change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedSaaS, selectedLanguage, selectedLicense, selectedPricing, dockerOnly, sortOption, filterSavedOnly]);

  // Sync if initial props change
  useEffect(() => {
    if (initialCategory && initialCategory !== "all") {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    if (initialSearch) {
      setSearchQuery(initialSearch);
    }
  }, [initialSearch]);

  useEffect(() => {
    if (initialSaaS && initialSaaS !== "all") {
      setSelectedSaaS(initialSaaS);
    }
  }, [initialSaaS]);

  const categoryCounts = categoryCountsProp ?? null;
  const totalCount = initialCount ?? initialTools.length;

  const visibleTools = useMemo(() => {
    let list = initialTools;

    // Filter by Saved Only
    if (filterSavedOnly) {
      list = list.filter((tool) => savedSlugs.has(tool.slug || tool.id));
    }

    // Filter by Category
    if (selectedCategory && selectedCategory !== "all") {
      list = list.filter((tool) => toolMatchesCategory(tool, selectedCategory));
    }

    // Filter by SaaS Replacement
    if (selectedSaaS && selectedSaaS !== "all") {
      list = list.filter((tool) => {
        const rep = getReplacedSaaS(tool.slug || tool.id, tool.raw_category);
        return rep && rep.slug === selectedSaaS;
      });
    }

    // Filter by Language
    if (selectedLanguage && selectedLanguage !== "all") {
      const targetLang = selectedLanguage.toLowerCase();
      list = list.filter((tool) => (tool.language || "").toLowerCase() === targetLang);
    }

    // Filter by License
    if (selectedLicense && selectedLicense !== "all") {
      const targetLic = selectedLicense.toLowerCase();
      list = list.filter((tool) => {
        const rawLic = (tool.license || "").toLowerCase();
        const formattedLic = tool.license ? formatLicense(tool.license).toLowerCase() : "";
        return rawLic.includes(targetLic) || formattedLic.includes(targetLic);
      });
    }

    // Filter by Pricing Tier (Free / Freemium / Paid)
    if (selectedPricing !== "all") {
      list = list.filter(
        (tool) =>
          resolveToolPricingTier({
            pricing_info: tool.pricing_info,
            description: tool.description,
            license: tool.license,
          }) === selectedPricing
      );
    }

    // Filter by Docker / Self-Host Readiness
    if (dockerOnly) {
      list = list.filter((tool) => Boolean(tool.docker_ready));
    }

    // Filter by Search Query (searches title, description, category, language, license, and replaced SaaS)
    const query = searchQuery.trim().toLowerCase();
    if (query) {
      list = list.filter((tool) => {
        const titleMatch = tool.title.toLowerCase().includes(query);
        const descMatch = (tool.description || "").toLowerCase().includes(query);
        const catMatch = (tool.raw_category || "").toLowerCase().includes(query);
        const urlMatch = (tool.webpage_url || "").toLowerCase().includes(query);
        const langMatch = (tool.language || "").toLowerCase().includes(query);
        const licMatch =
          (tool.license || "").toLowerCase().includes(query) ||
          (tool.license ? formatLicense(tool.license).toLowerCase().includes(query) : false);
        const rep = getReplacedSaaS(tool.slug || tool.id, tool.raw_category);
        const saasMatch = rep
          ? rep.saas.toLowerCase().includes(query) || rep.slug.toLowerCase().includes(query)
          : false;
        return titleMatch || descMatch || catMatch || urlMatch || langMatch || licMatch || saasMatch;
      });
    }

    const sorted = [...list];

    if (sortOption === "stars") {
      sorted.sort((a, b) => (b.github_stars ?? 0) - (a.github_stars ?? 0));
    } else if (sortOption === "newest") {
      sorted.sort((a, b) => new Date(b.scraped_at).getTime() - new Date(a.scraped_at).getTime());
    } else if (sortOption === "alpha") {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortOption === "shuffle") {
      return shuffleTools(sorted, shuffleSeed);
    }

    return sorted;
  }, [initialTools, filterSavedOnly, savedSlugs, selectedCategory, selectedSaaS, selectedLanguage, selectedLicense, selectedPricing, dockerOnly, searchQuery, sortOption, shuffleSeed]);

  const activeCategoryDef = CATEGORY_DEFS.find((c) => c.key === selectedCategory) || CATEGORY_DEFS[0];
  const activeSaaSDef = POPULAR_SAAS_FILTERS.find((s) => s.slug === selectedSaaS);
  const hasActiveFilters =
    selectedCategory !== "all" ||
    selectedSaaS !== "all" ||
    selectedLanguage !== "all" ||
    selectedLicense !== "all" ||
    selectedPricing !== "all" ||
    dockerOnly ||
    searchQuery.trim().length > 0 ||
    filterSavedOnly;

  const totalPages = Math.max(1, Math.ceil(visibleTools.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedTools = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return visibleTools.slice(start, start + ITEMS_PER_PAGE);
  }, [visibleTools, safePage]);

  const handleResetFilters = () => {
    setSelectedCategory("all");
    setSelectedSaaS("all");
    setSelectedLanguage("all");
    setSelectedLicense("all");
    setSelectedPricing("all");
    setDockerOnly(false);
    setSearchQuery("");
    setFilterSavedOnly(false);
    setCurrentPage(1);
  };

  return (
    <div className="space-y-8 pb-16">
      {/* ── Page Header ── */}
      <section className="pt-2">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <Sparkles className="h-3 w-3" />
              <span>{totalCount}+ Verified Open-Source Tools</span>
            </div>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
              Open-Source Tools Directory
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/60 md:text-base">
              Explore lightweight, privacy-focused open source software and self-hostable alternatives to expensive SaaS products.
            </p>
          </div>
        </div>
      </section>

      {/* ── Search & Filter Controls ── */}
      <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5 backdrop-blur-md">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tools by name, description, category, or SaaS alternative (e.g. Docker, Jira, Postgres)..."
            className="w-full rounded-xl border border-white/15 bg-white/5 py-3.5 pl-12 pr-10 text-sm text-white placeholder-white/40 transition-colors focus:border-cyan-400/60 focus:bg-white/[0.08] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/40 transition hover:bg-white/10 hover:text-white"
              title="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Categories Bar */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/40">
              <Filter className="h-3 w-3" />
              Category
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs text-cyan-300/80 transition hover:text-cyan-200 underline underline-offset-2"
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORY_DEFS.map((cat) => {
              const isSelected = selectedCategory === cat.key;
              const count = cat.key === "all" ? totalCount : categoryCounts?.[cat.label] ?? 0;

              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all ${
                    isSelected
                      ? "border border-cyan-400/50 bg-cyan-400/20 text-cyan-100 shadow-sm shadow-cyan-500/10"
                      : "border border-white/10 bg-white/[0.03] text-white/70 hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                      isSelected ? "bg-cyan-400/30 text-cyan-200 font-bold" : "bg-white/10 text-white/40"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDockerOnly((v) => !v)}
              className={`ml-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                dockerOnly
                  ? "border border-cyan-400/60 bg-cyan-400/20 text-cyan-100 font-semibold"
                  : "border border-white/10 bg-white/[0.03] text-white/70 hover:border-cyan-400/35 hover:text-cyan-200"
              }`}
              title="Show only Docker / self-hostable tools"
            >
              🐳 Docker Ready
            </button>
          </div>
        </div>

        {/* ── Filter by SaaS Replacement (AlternativeTo style) ── */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300/80">
              <span>⚡</span>
              <span>Find Alternative to Commercial SaaS</span>
            </span>
            <Link
              href="/alternatives"
              className="text-xs text-cyan-300/80 transition hover:text-cyan-200"
            >
              All 52 SaaS Hubs →
            </Link>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedSaaS("all")}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                selectedSaaS === "all"
                  ? "bg-white/20 text-white font-semibold"
                  : "bg-white/5 text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              All SaaS
            </button>
            {POPULAR_SAAS_FILTERS.map((s) => {
              const isSelected = selectedSaaS === s.slug;
              return (
                <button
                  key={s.slug}
                  type="button"
                  onClick={() => setSelectedSaaS(isSelected ? "all" : s.slug)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    isSelected
                      ? "border border-emerald-400/50 bg-emerald-400/20 text-emerald-200 font-semibold shadow-sm"
                      : "border border-white/5 bg-white/[0.03] text-white/70 hover:border-emerald-400/30 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span className="text-[11px]">{s.icon}</span>
                  <span>{s.name}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDockerOnly((v) => !v)}
              className={`ml-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                dockerOnly
                  ? "border border-cyan-400/60 bg-cyan-400/20 text-cyan-100 font-semibold"
                  : "border border-white/10 bg-white/[0.03] text-white/70 hover:border-cyan-400/35 hover:text-cyan-200"
              }`}
              title="Show only Docker / self-hostable tools"
            >
              🐳 Docker Ready
            </button>
          </div>
        </div>

        {/* ── Quick Tech Stack (Language) & License Filter Strip ── */}
        <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.02] p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-300/80">
              <Code2 className="h-3.5 w-3.5" />
              <span>Language:</span>
            </span>
            {POPULAR_LANGUAGES.map((lang) => {
              const isSelected = selectedLanguage.toLowerCase() === lang.toLowerCase();
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setSelectedLanguage(isSelected ? "all" : lang)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    isSelected
                      ? "border border-cyan-400/50 bg-cyan-400/20 text-cyan-100 font-semibold"
                      : "border border-white/5 bg-white/[0.03] text-white/70 hover:border-cyan-400/30 hover:text-white"
                  }`}
                >
                  {lang}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDockerOnly((v) => !v)}
              className={`ml-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                dockerOnly
                  ? "border border-cyan-400/60 bg-cyan-400/20 text-cyan-100 font-semibold"
                  : "border border-white/10 bg-white/[0.03] text-white/70 hover:border-cyan-400/35 hover:text-cyan-200"
              }`}
              title="Show only Docker / self-hostable tools"
            >
              🐳 Docker Ready
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300/80">
              <span>Pricing:</span>
            </span>
            {(
              [
                { key: "all", label: "All" },
                { key: "free", label: "Free" },
                { key: "freemium", label: "Freemium" },
                { key: "paid", label: "Paid" },
              ] as const
            ).map((opt) => {
              const isSelected = selectedPricing === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelectedPricing(opt.key)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    isSelected
                      ? "border border-emerald-400/50 bg-emerald-400/20 text-emerald-200 font-semibold"
                      : "border border-white/5 bg-white/[0.03] text-white/70 hover:border-white/20 hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDockerOnly((v) => !v)}
              className={`ml-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                dockerOnly
                  ? "border border-cyan-400/60 bg-cyan-400/20 text-cyan-100 font-semibold"
                  : "border border-white/10 bg-white/[0.03] text-white/70 hover:border-cyan-400/35 hover:text-cyan-200"
              }`}
              title="Show only Docker / self-hostable tools"
            >
              🐳 Docker Ready
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-white/45">
              <Scale className="h-3.5 w-3.5" />
              <span>License:</span>
            </span>
            {POPULAR_LICENSES.map((lic) => {
              const isSelected = selectedLicense.toLowerCase() === lic.key.toLowerCase();
              return (
                <button
                  key={lic.key}
                  type="button"
                  onClick={() => setSelectedLicense(isSelected ? "all" : lic.key)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    isSelected
                      ? "border border-emerald-400/50 bg-emerald-400/20 text-emerald-200 font-semibold"
                      : "border border-white/5 bg-white/[0.03] text-white/70 hover:border-white/20 hover:text-white"
                  }`}
                >
                  {lic.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDockerOnly((v) => !v)}
              className={`ml-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                dockerOnly
                  ? "border border-cyan-400/60 bg-cyan-400/20 text-cyan-100 font-semibold"
                  : "border border-white/10 bg-white/[0.03] text-white/70 hover:border-cyan-400/35 hover:text-cyan-200"
              }`}
              title="Show only Docker / self-hostable tools"
            >
              🐳 Docker Ready
            </button>
          </div>
        </div>

        {/* Sort & Status Bar */}
        <div className="flex flex-col gap-3 border-t border-white/5 pt-3 sm:flex-row sm:items-center sm:justify-between text-xs text-white/50">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              Showing <strong className="text-white font-semibold">{visibleTools.length}</strong> of {totalCount} tools
            </span>
            {selectedCategory !== "all" && (
              <span className="rounded-md bg-white/5 px-2 py-0.5 text-white/70">
                in {activeCategoryDef.label}
              </span>
            )}
            {selectedSaaS !== "all" && (
              <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-emerald-300 font-medium border border-emerald-400/20">
                Replaces {activeSaaSDef?.name || selectedSaaS}
              </span>
            )}
            {searchQuery && (
              <span className="rounded-md bg-cyan-500/10 px-2 py-0.5 text-cyan-200">
                &ldquo;{searchQuery}&rdquo;
              </span>
            )}
          </div>

          {/* Saved Filter & Sort Options */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterSavedOnly(!filterSavedOnly)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                filterSavedOnly
                  ? "border-cyan-400/50 bg-cyan-400/20 text-cyan-200 font-semibold"
                  : "border-white/10 bg-white/5 text-white/70 hover:border-white/20 hover:text-white"
              }`}
              title="Show tools saved in your stack"
            >
              <Bookmark className={`h-3.5 w-3.5 ${filterSavedOnly ? "fill-cyan-300 text-cyan-300" : "text-white/40"}`} />
              <span>Saved Stack ({savedSlugs.size})</span>
            </button>

            {savedSlugs.size > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setIsComposeModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1.5 text-xs text-cyan-200 hover:border-cyan-400/60 hover:bg-cyan-400/20 transition font-medium"
                  title="Generate docker-compose.yml for saved tools"
                >
                  <Server className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Docker Compose ({savedSlugs.size})</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const targetList = filterSavedOnly ? visibleTools : initialTools.filter((t) => savedSlugs.has(t.slug || t.id));
                    handleExportStack(targetList);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white/70 hover:border-white/20 hover:bg-white/10 hover:text-white transition"
                  title="Copy saved stack as Markdown list"
                >
                  {copiedStack ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-300 font-medium">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5 text-white/50" />
                      <span>Export Stack</span>
                    </>
                  )}
                </button>
              </>
            )}

            <span className="hidden sm:inline-block h-4 w-px bg-white/10 mx-1" />

            <div className="flex items-center gap-1.5">
              <span className="flex items-center gap-1 text-white/40">
                <ArrowUpDown className="h-3 w-3" />
                Sort:
              </span>
              {[
                { key: "stars", label: "⭐ Most Stars" },
                { key: "newest", label: "🕒 Newest" },
                { key: "alpha", label: "🔤 A-Z" },
                { key: "shuffle", label: "🎲 Shuffle" }
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    if (opt.key === "shuffle") {
                      setSortOption("shuffle");
                      setShuffleSeed(Date.now());
                    } else {
                      setSortOption(opt.key as SortOption);
                    }
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    sortOption === opt.key
                      ? "bg-white/15 text-white font-semibold"
                      : "text-white/60 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Tools Grid ── */}
      {visibleTools.length > 0 ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">
              {selectedCategory !== "all"
                ? `${activeCategoryDef.label} Tools`
                : selectedSaaS !== "all"
                ? `Open-Source ${activeSaaSDef?.name || selectedSaaS} Alternatives`
                : "Verified Open-Source & Self-Hosted Tools"}
            </h2>
            <span className="text-xs text-white/50">
              Page {safePage} of {totalPages} · Showing {(safePage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(safePage * ITEMS_PER_PAGE, visibleTools.length)} of {visibleTools.length}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {paginatedTools.map((tool, idx) => (
              <ToolCard key={tool.id || tool.slug || idx} tool={tool} index={idx} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Tools directory pagination"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-xs"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setCurrentPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-medium text-white/80 transition hover:border-cyan-400/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                ← Previous
              </button>

              <div className="flex flex-wrap items-center gap-1.5">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === totalPages ||
                      Math.abs(p - safePage) <= 1
                  )
                  .reduce<(number | "ellipsis")[]>((acc, p, idx, arr) => {
                    if (idx > 0 && p - arr[idx - 1] > 1) acc.push("ellipsis");
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((item, idx) =>
                    item === "ellipsis" ? (
                      <span key={`ellipsis-${idx}`} className="px-1.5 text-white/40">
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setCurrentPage(item);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        aria-current={item === safePage ? "page" : undefined}
                        className={`min-w-[32px] rounded-lg px-2.5 py-1.5 font-semibold transition ${
                          item === safePage
                            ? "border border-cyan-400/60 bg-cyan-400/20 text-cyan-100"
                            : "border border-white/10 bg-white/[0.03] text-white/70 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
              </div>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setCurrentPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-medium text-white/80 transition hover:border-cyan-400/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next →
              </button>
            </nav>
          )}
        </section>
      ) : (
        /* Empty State */
        <section className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.02] py-16 px-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/40">
            <Frown className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold text-white">
            {filterSavedOnly && savedSlugs.size === 0 ? "Your stack is empty" : "No tools found"}
          </h2>
          <p className="mt-2 max-w-md text-sm text-white/60">
            {filterSavedOnly && savedSlugs.size === 0
              ? "You haven't saved any tools yet. Click the bookmark icon on any tool card to add it to your stack!"
              : `We couldn't find any open-source tools matching "${searchQuery}" ${selectedCategory !== "all" ? `in ${activeCategoryDef.label}` : ""}.`}
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Clear all filters
          </button>
        </section>
      )}

      {/* ── Discovery Banner ── */}
      <section className="rounded-2xl border border-white/10 bg-gradient-to-r from-cyan-950/20 via-white/[0.02] to-blue-950/20 p-6 md:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-white">Looking for a specific SaaS alternative?</h3>
            <p className="mt-1 text-sm text-white/60">
              Browse direct head-to-head comparisons or explore our full SaaS alternatives matrix.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/vs"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/10 hover:border-white/30"
            >
              Compare Tools (VS) →
            </Link>
            <Link
              href="/alternatives"
              className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Browse Alternatives →
            </Link>
          </div>
        </div>
      </section>

      <DockerStackModal
        isOpen={isComposeModalOpen}
        onClose={() => setIsComposeModalOpen(false)}
        tools={savedToolsForCompose}
        onRemoveTool={(slug) => {
          toggleSaveTool(slug);
        }}
      />
    </div>
  );
}
