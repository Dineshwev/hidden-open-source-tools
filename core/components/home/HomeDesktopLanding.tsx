"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Star, Search, ShieldCheck, Layers, Cpu } from "lucide-react";
import { useEffect, useState } from "react";
import { getReplacedSaaS } from "@/lib/saas-replacements-map";
import { PRICING_TIER_META, resolveToolPricingTier } from "@/lib/tool-pricing-tier";
import { getSaasLogoSrc, getToolLogoSrc } from "@/lib/tool-visuals";
import { BEST_TOOL_GUIDES } from "@/lib/best-guides";

const CATEGORIES = [
  { label: "Developer Tools", slug: "developer-tools", count: 116 },
  { label: "Self-Hosting", slug: "self-hosting-infrastructure", count: 58 },
  { label: "Analytics & Search", slug: "analytics-search", count: 41 },
  { label: "Media & Utilities", slug: "media-utilities", count: 44 },
  { label: "Productivity", slug: "productivity", count: 39 },
  { label: "Security", slug: "security", count: 17 },
  { label: "Business Tools", slug: "business-tools", count: 12 },
  { label: "Community", slug: "community-events", count: 16 },
];

export const SAAS_REPLACEMENTS = [
  {
    saas: "Notion",
    slug: "notion",
    replaces: "Docs, wikis & notes",
    osAlt: "AppFlowy, Outline",
    href: "/alternatives/notion",
  },
  {
    saas: "Firebase",
    slug: "firebase",
    replaces: "Backend & database",
    osAlt: "Supabase, PocketBase",
    href: "/alternatives/firebase",
  },
  {
    saas: "Jira / Linear",
    slug: "jira",
    replaces: "Issue & project tracking",
    osAlt: "Plane, Taiga",
    href: "/alternatives/jira",
  },
  {
    saas: "Google Analytics",
    slug: "google-analytics",
    replaces: "Web & traffic analytics",
    osAlt: "Plausible, Umami",
    href: "/alternatives/google-analytics",
  },
  {
    saas: "Airtable",
    slug: "airtable",
    replaces: "Databases & spreadsheets",
    osAlt: "NocoDB, Baserow",
    href: "/alternatives/airtable",
  },
  {
    saas: "Heroku / Vercel",
    slug: "heroku",
    replaces: "Cloud application PaaS",
    osAlt: "Coolify, Dokploy",
    href: "/alternatives/heroku",
  },
  {
    saas: "HubSpot",
    slug: "hubspot",
    replaces: "Customer CRM & sales",
    osAlt: "Twenty, EspoCRM",
    href: "/alternatives/hubspot",
  },
  {
    saas: "Algolia",
    slug: "algolia",
    replaces: "Fast search API",
    osAlt: "Meilisearch, Typesense",
    href: "/alternatives/algolia",
  },
  {
    saas: "Datadog",
    slug: "datadog",
    replaces: "Cloud monitoring & APM",
    osAlt: "SigNoz, OpenObserve",
    href: "/alternatives/datadog",
  },
  {
    saas: "Slack",
    slug: "slack",
    replaces: "Team chat & collaboration",
    osAlt: "Mattermost, Zulip",
    href: "/alternatives/slack",
  },
  {
    saas: "Postman",
    slug: "postman",
    replaces: "API testing & collections",
    osAlt: "Bruno, Hoppscotch",
    href: "/alternatives/postman",
  },
  {
    saas: "1Password",
    slug: "1password",
    replaces: "Team password manager",
    osAlt: "Vaultwarden, Passbolt",
    href: "/alternatives/1password",
  },
];

export const TRENDING_VS_COMPARISONS = [
  {
    slug: "plausible-vs-google-analytics",
    toolA: "Plausible",
    toolB: "Google Analytics",
    badge: "Web Analytics",
    hook: "Lightweight GDPR-ready cookieless analytics vs GA4 behavioral funnels.",
  },
  {
    slug: "bruno-vs-hoppscotch",
    toolA: "Bruno",
    toolB: "Hoppscotch",
    badge: "API Clients",
    hook: "Offline Git-native .bru collections vs fast self-hosted web & PWA workspaces.",
  },
  {
    slug: "coolify-vs-vercel",
    toolA: "Coolify",
    toolB: "Vercel",
    badge: "Self-Hosted PaaS",
    hook: "Git push-to-deploy, preview PRs & auto-SSL on your own Linux server.",
  },
  {
    slug: "dokploy-vs-vercel",
    toolA: "Dokploy",
    toolB: "Vercel",
    badge: "Docker + Traefik",
    hook: "Zero serverless timeouts and multi-service Docker Compose deployments.",
  },
  {
    slug: "plane-vs-linear",
    toolA: "Plane",
    toolB: "Linear",
    badge: "Issue Tracking",
    hook: "Self-hosted cycles, roadmaps, and Jira migration with full data ownership.",
  },
  {
    slug: "pocketbase-vs-supabase",
    toolA: "PocketBase",
    toolB: "Supabase",
    badge: "Open-Source BaaS",
    hook: "Single-binary Go + SQLite simplicity vs full multi-container Postgres & pgvector.",
  },
  {
    slug: "openobserve-vs-signoz",
    toolA: "OpenObserve",
    toolB: "SigNoz",
    badge: "Observability",
    hook: "Rust + S3 Parquet log compression vs ClickHouse distributed trace flamegraphs.",
  },
  {
    slug: "authentik-vs-auth0",
    toolA: "Authentik",
    toolB: "Auth0",
    badge: "Identity & SSO",
    hook: "Visual SAML/OIDC flows and MFA in Docker with full self-hosted control.",
  },
  {
    slug: "baserow-vs-airtable",
    toolA: "Baserow",
    toolB: "Airtable",
    badge: "No-Code Database",
    hook: "PostgreSQL-backed smart spreadsheets without 50,000-record workspace caps.",
  },
];

const HERO_SAAS_SHORTCUTS = [
  { name: "Airtable", slug: "airtable" },
  { name: "Jira", slug: "jira" },
  { name: "Notion", slug: "notion" },
  { name: "Zapier", slug: "zapier" },
  { name: "Firebase", slug: "firebase" },
  { name: "Google Analytics", slug: "google-analytics" },
  { name: "Heroku", slug: "heroku" },
  { name: "Datadog", slug: "datadog" },
  { name: "1Password", slug: "1password" },
];

const FEATURED_TABS = [
  { key: "all", label: "Top Picks" },
  { key: "dev", label: "Developer & API" },
  { key: "selfhost", label: "Self-Hosting & PaaS" },
  { key: "analytics", label: "Observability & Analytics" },
  { key: "work", label: "Productivity & Business" },
] as const;

type FeaturedTabKey = (typeof FEATURED_TABS)[number]["key"];

function matchesFeaturedTab(tool: Tool, tab: FeaturedTabKey): boolean {
  if (tab === "all") return true;
  const cat = (tool.category || "").toLowerCase();
  const slug = (tool.slug || "").toLowerCase();
  const desc = (tool.description || "").toLowerCase();

  if (tab === "dev") {
    return (
      cat.includes("developer") ||
      /gitea|appwrite|pocketbase|bruno|hoppscotch|supabase|n8n/.test(slug) ||
      desc.includes("api") ||
      desc.includes("backend")
    );
  }
  if (tab === "selfhost") {
    return (
      cat.includes("self-host") ||
      cat.includes("security") ||
      /coolify|dokploy|uptime-kuma|beszel|authentik|vaultwarden|immich/.test(slug) ||
      desc.includes("self-host") ||
      desc.includes("docker")
    );
  }
  if (tab === "analytics") {
    return (
      cat.includes("analytics") ||
      /plausible|umami|meilisearch|openobserve|signoz|posthog|beszel/.test(slug) ||
      desc.includes("analytics") ||
      desc.includes("observability") ||
      desc.includes("monitoring")
    );
  }
  if (tab === "work") {
    return (
      cat.includes("productivity") ||
      cat.includes("business") ||
      /plane|docuseal|nocodb|baserow|twenty|appflowy|outline|postiz/.test(slug)
    );
  }
  return true;
}

export type Tool = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  url: string;
  logo_url: string | null;
  github_stars: number | null;
  license?: string | null;
  pricing_info?: string | null;
};

function stripMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\(\[.*?\]\(.*?\)\)/g, "")
    .replace(/[*_`#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function ToolCard({ tool }: { tool: Tool }) {
  const [imgFailed, setImgFailed] = useState(false);

  const domain = (() => {
    try {
      return new URL(tool.url).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  })();

  const logoSrc = !imgFailed ? getToolLogoSrc(tool.url, tool.logo_url) : null;
  const replacedSaaS = getReplacedSaaS(tool.slug, tool.category);
  const pricingBadge =
    PRICING_TIER_META[
      resolveToolPricingTier({
        pricing_info: tool.pricing_info,
        description: tool.description,
        license: tool.license,
      })
    ];

  return (
    <Link
      href={`/tools/${tool.slug}`}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14171c] p-5 transition-colors duration-200 hover:border-white/25"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0d0f12] p-1.5">
              {logoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoSrc}
                  alt={tool.name}
                  onError={() => setImgFailed(true)}
                  className="h-full w-full rounded object-contain"
                />
              ) : (
                <span className="text-sm font-bold text-white group-hover:text-sky-300">
                  {tool.name[0]?.toUpperCase() || "?"}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="truncate font-display text-base font-semibold text-white transition-colors group-hover:text-sky-300">
                {tool.name}
              </h3>
              <p className="truncate text-[11px] font-medium text-white/45 uppercase tracking-wider">
                {tool.category}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {(tool.github_stars ?? 0) > 0 && (
              <div className="flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-400/10 px-2 py-0.5 text-xs font-mono font-medium text-amber-300">
                <Star className="h-3 w-3 fill-amber-300/40 text-amber-300" />
                <span>
                  {(tool.github_stars ?? 0) >= 1000
                    ? `${((tool.github_stars ?? 0) / 1000).toFixed(1)}k`
                    : tool.github_stars}
                </span>
              </div>
            )}
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${pricingBadge.className}`}
              title={pricingBadge.title}
            >
              {pricingBadge.label}
            </span>
          </div>
        </div>

        <p className="mt-3 line-clamp-2 text-xs sm:text-sm leading-relaxed text-white/60">
          {stripMarkdown(tool.description ?? "") || "Curated open-source tool for modern workflows."}
        </p>

        {replacedSaaS && (
          <div className="mt-3">
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              <span className="text-white/50">Replaces:</span>
              <span className="font-semibold">{replacedSaaS.saas}</span>
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-xs text-white/45">
        <span className="truncate max-w-[140px] font-mono text-[11px]">{domain || "open-source"}</span>
        <span className="inline-flex items-center gap-1 font-medium text-sky-300 group-hover:translate-x-0.5 transition-transform">
          Specs <ArrowRight className="h-3 w-3" />
        </span>
      </div>
    </Link>
  );
}

type HomeLandingProps = {
  initialTools?: Tool[];
  initialCount?: number;
};

export default function HomeDesktopLanding({
  initialTools,
  initialCount,
}: HomeLandingProps = {}) {
  const router = useRouter();
  const [tools, setTools] = useState<Tool[]>(initialTools || []);
  const [totalCount, setTotalCount] = useState(initialCount || 479);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<FeaturedTabKey>("all");

  const visibleFeaturedTools = (() => {
    const matched = tools.filter((t) => matchesFeaturedTab(t, activeTab));
    return (matched.length >= 3 ? matched : tools).slice(0, 6);
  })();

  const faqs = [
    {
      q: "What is The Cloud Rain?",
      a: `An independent, curated directory of ${totalCount}+ open-source tools, self-hosted software, and practical alternatives to proprietary SaaS. Every listing includes verified GitHub telemetry, SPDX license checks, and Docker self-hosting guides.`,
    },
    {
      q: "Are all listed tools free to self-host?",
      a: "Most tools are open-source and free to self-host on your own Linux VPS or Docker infrastructure. Some offer optional managed cloud tiers—always check the SPDX license listed on each tool page before production deployment.",
    },
    {
      q: "How is this different from GitHub Awesome lists?",
      a: "Awesome lists are unmaintained link dumps. The Cloud Rain tracks live GitHub star and commit activity, side-by-side head-to-head comparisons, Docker Compose quickstarts, and structured SaaS replacement hubs.",
    },
    {
      q: "Can I submit an open-source project?",
      a: "Yes. Maintainers and developers can submit any active open-source repository via the Submit Tool page for editorial review.",
    },
  ];

  useEffect(() => {
    if (initialCount) {
      setTotalCount(initialCount);
    }
    if (!initialTools || initialTools.length === 0) {
      fetch("/api/home-tools")
        .then((r) => r.json())
        .then((data) => {
          if (data.tools && data.tools.length > 0) setTools(data.tools);
          if (data.total) setTotalCount(data.total);
        })
        .catch(() => {});
    }
  }, [initialTools, initialCount]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/free-tools?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/free-tools");
    }
  };

  return (
    <div className="space-y-14 pb-20">
      {/* ── Clean Editorial Hero ── */}
      <section className="pt-8 pb-2">
        <div className="max-w-4xl space-y-5">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-sky-300/85">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" aria-hidden="true" />
            <span>{totalCount}+ verified open-source tools &amp; SaaS alternatives</span>
          </p>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight text-white">
            Find open-source alternatives<br />
            <span className="text-white/40">to every SaaS you rely on</span>
          </h1>

          <p className="text-base sm:text-lg text-white/65 leading-relaxed max-w-2xl">
            Curated, self-hostable developer software with live GitHub telemetry, verified SPDX licenses, Docker Compose quickstarts, and honest side-by-side comparisons.
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="pt-1 max-w-2xl">
            <div className="relative flex items-center rounded-xl border border-white/15 bg-[#14171c] p-1.5 transition-colors focus-within:border-sky-400/60">
              <Search className="ml-3 h-4 w-4 text-white/40 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tools or SaaS (e.g. Supabase, Jira, PostHog, Docker)..."
                className="w-full bg-transparent px-3 py-2 text-sm text-white placeholder-white/40 focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-sky-400 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
              >
                Search
              </button>
            </div>

            {/* Real SaaS Logo Shortcuts (Zero Emojis) */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-white/40">
                Replace:
              </span>
              {HERO_SAAS_SHORTCUTS.map((saas) => {
                const iconSrc = getSaasLogoSrc(saas.slug);
                return (
                  <Link
                    key={saas.slug}
                    href={`/alternatives/${saas.slug}`}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#14171c] px-3 py-1 text-xs text-white/75 transition hover:border-white/25 hover:text-white"
                  >
                    {iconSrc && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={iconSrc}
                        alt=""
                        width={14}
                        height={14}
                        className="h-3.5 w-3.5 rounded object-contain"
                      />
                    )}
                    <span>{saas.name}</span>
                  </Link>
                );
              })}
              <Link
                href="/alternatives"
                className="inline-flex items-center gap-1 rounded-full border border-sky-400/25 bg-sky-400/10 px-3 py-1 text-xs font-medium text-sky-300 hover:border-sky-400/45 hover:text-sky-200 transition"
              >
                <span>All 85+ →</span>
              </Link>
            </div>
          </form>
        </div>
      </section>

      {/* ── Flat Editorial Value Strip (Zero Bulging Boxes) ── */}
      <section className="grid grid-cols-1 gap-6 border-t border-white/10 pt-8 sm:grid-cols-3">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-sky-300">
            <ShieldCheck className="h-4 w-4" />
            <h2 className="font-display text-sm font-semibold text-white">Verified Telemetry &amp; Licenses</h2>
          </div>
          <p className="text-xs sm:text-sm text-white/55 leading-relaxed">
            Every listing tracks real GitHub stars, commit freshness, and SPDX license clarity—no stale link dumps.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-emerald-300">
            <Layers className="h-4 w-4" />
            <h2 className="font-display text-sm font-semibold text-white">Docker &amp; Self-Hosting Specs</h2>
          </div>
          <p className="text-xs sm:text-sm text-white/55 leading-relaxed">
            Ready-to-run Docker Compose templates and baseline VPS sizing so you can deploy on your own server in minutes.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-white/80">
            <Cpu className="h-4 w-4" />
            <h2 className="font-display text-sm font-semibold text-white">Honest Side-by-Side Verdicts</h2>
          </div>
          <p className="text-xs sm:text-sm text-white/55 leading-relaxed">
            Direct engineering comparisons covering architecture trade-offs, maintenance health, and real-world fit.
          </p>
        </div>
      </section>

      {/* ── Browse by Category ── */}
      <section className="border-t border-white/10 pt-8">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">
            Browse by category
          </p>
          <Link
            href="/free-tools"
            className="text-xs font-medium text-sky-300 transition hover:text-sky-200 flex items-center gap-1"
          >
            All tools <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/categories/${cat.slug}`}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#14171c] px-3.5 py-2 text-xs sm:text-sm text-white/75 transition hover:border-white/25 hover:text-white"
            >
              <span>{cat.label}</span>
              <span className="font-mono text-[11px] text-white/40">{cat.count}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Featured Open-Source Tools ── */}
      <section className="border-t border-white/10 pt-8">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">
              Featured Directory
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Popular Open-Source Projects
            </h2>
          </div>
          <Link
            href="/free-tools"
            className="text-xs font-medium text-white/55 transition hover:text-white flex items-center gap-1"
          >
            View all {totalCount} tools <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Category Switcher Tabs */}
        <div
          role="tablist"
          aria-label="Filter featured open-source tools"
          className="mb-5 flex flex-wrap gap-2"
        >
          {FEATURED_TABS.map((tab) => {
            const isSelected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  isSelected
                    ? "border-sky-400/50 bg-sky-400/15 text-sky-200"
                    : "border-white/10 bg-[#14171c] text-white/65 hover:border-white/25 hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {visibleFeaturedTools.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleFeaturedTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl border border-white/5 bg-[#14171c]" />
            ))}
          </div>
        )}
      </section>

      {/* ── Trending Head-to-Head Comparisons (Flat Hairline Section) ── */}
      <section className="border-t border-white/10 pt-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">
              Head-to-Head Comparisons
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Open-Source vs. SaaS Matchups
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-white/55">
              Side-by-side GitHub metrics, licenses, architecture trade-offs &amp; developer verdicts.
            </p>
          </div>
          <Link
            href="/vs"
            className="text-xs font-medium text-sky-300 transition hover:text-sky-200 flex items-center gap-1 shrink-0"
          >
            All 55+ comparisons <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {TRENDING_VS_COMPARISONS.map((item) => (
            <Link
              key={item.slug}
              href={`/vs/${item.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14171c] p-4 transition-colors hover:border-white/25"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300/80">
                    {item.badge}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-white/30 transition group-hover:translate-x-0.5 group-hover:text-sky-300 shrink-0" />
                </div>
                <h3 className="font-display text-base font-bold text-white transition group-hover:text-sky-300">
                  {item.toolA} <span className="font-normal text-white/40">vs</span> {item.toolB}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-white/60 line-clamp-2">
                  {item.hook}
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-[11px]">
                <span className="text-white/40">Side-by-side matrix</span>
                <span className="font-medium text-sky-300 group-hover:text-white transition">
                  Read comparison →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Popular SaaS Replacements (Flat Section, Real SaaS Logos, Top 12) ── */}
      <section className="border-t border-white/10 pt-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">
              Ditch Vendor Lock-In
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Popular SaaS Replacements
            </h2>
          </div>
          <Link
            href="/alternatives"
            className="text-xs font-medium text-sky-300 transition hover:text-sky-200 flex items-center gap-1"
          >
            All 85+ SaaS alternatives <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {SAAS_REPLACEMENTS.map((item) => {
            const saasIcon = getSaasLogoSrc(item.slug);
            return (
              <Link
                key={item.saas}
                href={item.href}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14171c] p-4 transition-colors hover:border-white/25"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white group-hover:text-sky-300 transition-colors flex items-center gap-2 min-w-0">
                      {saasIcon && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={saasIcon}
                          alt=""
                          width={18}
                          height={18}
                          loading="lazy"
                          className="h-4.5 w-4.5 shrink-0 rounded object-contain"
                        />
                      )}
                      <span className="truncate">Replace {item.saas}</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white/30 group-hover:text-sky-300 group-hover:translate-x-0.5 transition" />
                  </div>
                  <p className="mt-1 text-xs text-white/45">{item.replaces}</p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex items-center justify-between gap-2 text-xs">
                  <span className="text-white/40 shrink-0">Switch to:</span>
                  <span className="text-sky-200 font-medium truncate">{item.osAlt}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── Buyer Guides (Flat Editorial List) ── */}
      <section className="border-t border-white/10 pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">
              Buyer Guides
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Best Open-Source Tools by Use Case
            </h2>
          </div>
          <Link
            href="/blog"
            className="text-xs font-medium text-sky-300 transition hover:text-sky-200"
          >
            All {BEST_TOOL_GUIDES.length} buyer guides →
          </Link>
        </div>

        <div className="divide-y divide-white/[0.08]">
          {BEST_TOOL_GUIDES.slice(0, 6).map((guide) => (
            <Link
              key={guide.slug}
              href={guide.href}
              className="group flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 py-4 transition"
            >
              <div className="space-y-1 min-w-0">
                <p className="font-display text-base font-semibold text-white group-hover:text-sky-300 transition">
                  {guide.title}
                </p>
                <p className="text-xs text-white/55 line-clamp-1">{guide.summary}</p>
              </div>
              <span className="shrink-0 text-xs font-mono text-white/45 group-hover:text-sky-300 transition">
                {guide.category} →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Plain-Text Hairline FAQ (Unified With Entire Site) ── */}
      <section className="border-t border-white/10 pt-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300/80">
          Questions
        </p>
        <div className="mt-4 divide-y divide-white/[0.08]">
          {faqs.map((faq, i) => (
            <div key={i} className="py-4 first:pt-0">
              <h3 className="font-display text-sm sm:text-base font-semibold text-white">
                {faq.q}
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-white/65">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
