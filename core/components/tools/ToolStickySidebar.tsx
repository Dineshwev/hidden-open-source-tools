"use client";

import Link from "next/link";
import {
  ExternalLink,
  Star,
  GitFork,
  Code2,
  Scale,
  Clock,
  Server,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Layers,
  Check,
} from "lucide-react";
import { useEffect, useState } from "react";
import { isToolSaved, toggleSaveTool } from "@/lib/saved-tools";

interface ToolStickySidebarProps {
  toolName: string;
  slug: string;
  url: string;
  githubUrl?: string | null;
  category: string;
  categorySlug?: string | null;
  stars?: number | null;
  forks?: number | null;
  language?: string | null;
  licenseFormatted?: string | null;
  lastCommitLabel?: string | null;
  checkedAtLabel?: string | null;
  isSelfHostable: boolean;
  replacedSaas?: { saas: string; slug: string } | null;
  hasProsCons: boolean;
  hasComparisons: boolean;
}

function estimateBaselineVps(slug: string, language?: string | null) {
  const s = slug.toLowerCase();
  const lang = (language || "").toLowerCase();
  if (
    /posthog|signoz|openobserve|gitlab|keycloak|supabase|appwrite|sentry|immich|nextcloud/.test(
      s
    )
  ) {
    return { spec: "4 vCPU · 8 GB RAM", cost: "$14.90/mo", tier: "Heavy Stack" };
  }
  if (
    lang === "go" ||
    lang === "rust" ||
    lang === "c" ||
    /pocketbase|uptime-kuma|vaultwarden|docuseal|beszel|gitea|memos|listmonk|umami/.test(
      s
    )
  ) {
    return { spec: "1 vCPU · 1–2 GB RAM", cost: "$4.35/mo", tier: "Lightweight" };
  }
  return { spec: "2 vCPU · 4 GB RAM", cost: "$7.05/mo", tier: "Standard Stack" };
}

export default function ToolStickySidebar({
  toolName,
  slug,
  url,
  githubUrl,
  category,
  categorySlug,
  stars,
  forks,
  language,
  licenseFormatted,
  lastCommitLabel,
  checkedAtLabel,
  isSelfHostable,
  replacedSaas,
  hasProsCons,
  hasComparisons,
}: ToolStickySidebarProps) {
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSaved(isToolSaved(slug));
    const handleSavedChange = () => {
      setSaved(isToolSaved(slug));
    };
    window.addEventListener("cloudrain:saved-change", handleSavedChange);
    return () => window.removeEventListener("cloudrain:saved-change", handleSavedChange);
  }, [slug]);

  const handleToggleStack = () => {
    const next = toggleSaveTool(slug, {
      name: toolName,
      url,
      category,
    });
    setSaved(next);
  };

  const vps = estimateBaselineVps(slug, language);

  const tocItems = [
    ...(hasProsCons ? [{ id: "verdict-pros-cons", label: "Verdict & Pros / Cons" }] : []),
    { id: "tool-overview", label: `About ${toolName}` },
    ...(isSelfHostable
      ? [
          { id: "docker-quickstart", label: "Docker Compose Setup" },
          { id: "vps-sizing", label: "VPS RAM & Topology" },
        ]
      : []),
    { id: "health-audit", label: "Readiness & Repo Audit" },
    ...(hasComparisons
      ? [{ id: "tool-comparisons", label: "Head-to-Head Comparisons" }]
      : []),
    { id: "tool-faq", label: "Frequently Asked Questions" },
  ];

  return (
    <aside
      aria-label={`${toolName} quick facts and navigation`}
      className="hidden lg:block"
    >
      <div className="sticky top-24 space-y-4">
        {/* 1. Quick Technical Specs & Instant CTAs Card */}
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300/90">
              Verified Specs
            </span>
            {checkedAtLabel && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{checkedAtLabel}</span>
              </span>
            )}
          </div>

          <dl className="mt-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-white/50">Category</dt>
              <dd className="font-semibold text-white">
                <Link
                  href={categorySlug ? `/categories/${categorySlug}` : "/free-tools"}
                  className="text-cyan-200 hover:text-white transition"
                >
                  {category}
                </Link>
              </dd>
            </div>

            {replacedSaas && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-white/50">Replaces SaaS</dt>
                <dd>
                  <Link
                    href={`/alternatives/${replacedSaas.slug}`}
                    className="font-semibold text-emerald-300 hover:text-emerald-200 transition"
                  >
                    {replacedSaas.saas} →
                  </Link>
                </dd>
              </div>
            )}

            {stars != null && (
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-white/50">
                  <Star className="h-3.5 w-3.5 text-amber-300" />
                  <span>GitHub Stars</span>
                </dt>
                <dd className="font-mono font-semibold text-amber-300">
                  {stars.toLocaleString("en-US")}
                </dd>
              </div>
            )}

            {forks != null && (
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-white/50">
                  <GitFork className="h-3.5 w-3.5 text-white/40" />
                  <span>Forks</span>
                </dt>
                <dd className="font-mono text-white/85">{forks.toLocaleString("en-US")}</dd>
              </div>
            )}

            {language && (
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-white/50">
                  <Code2 className="h-3.5 w-3.5 text-cyan-300" />
                  <span>Language</span>
                </dt>
                <dd>
                  <Link
                    href={`/free-tools?language=${encodeURIComponent(language)}`}
                    className="font-mono font-medium text-white/90 hover:text-cyan-200 transition"
                  >
                    {language}
                  </Link>
                </dd>
              </div>
            )}

            {licenseFormatted && (
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-white/50">
                  <Scale className="h-3.5 w-3.5 text-white/40" />
                  <span>License</span>
                </dt>
                <dd>
                  <Link
                    href={`/free-tools?license=${encodeURIComponent(licenseFormatted)}`}
                    className="font-mono text-white/90 hover:text-cyan-200 transition"
                  >
                    {licenseFormatted}
                  </Link>
                </dd>
              </div>
            )}

            {lastCommitLabel && (
              <div className="flex items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-white/50">
                  <Clock className="h-3.5 w-3.5 text-white/40" />
                  <span>Last Commit</span>
                </dt>
                <dd className="text-white/80">{lastCommitLabel}</dd>
              </div>
            )}
          </dl>

          {/* Primary Sidebar Action Buttons */}
          <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-300 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-cyan-200"
            >
              <span>Visit Official Site</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <div className="grid grid-cols-2 gap-2">
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white transition hover:border-white/30 hover:bg-white/10"
                >
                  <span>GitHub</span>
                  <ExternalLink className="h-3 w-3 text-white/60" />
                </a>
              )}
              <button
                type="button"
                onClick={handleToggleStack}
                className={`flex items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  githubUrl ? "" : "col-span-2"
                } ${
                  saved
                    ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-200"
                    : "border-cyan-400/30 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20"
                }`}
              >
                {saved ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                    <span>In Stack</span>
                  </>
                ) : (
                  <>
                    <Layers className="h-3.5 w-3.5 text-cyan-300" />
                    <span>+ Stack</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* 2. Self-Host VPS Baseline Card (High-Converting Future VPS Affiliate Slot) */}
        {isSelfHostable && (
          <div className="rounded-3xl border border-emerald-400/20 bg-gradient-to-b from-emerald-950/25 to-black/60 p-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                <Server className="h-3.5 w-3.5" />
                <span>Self-Host Footprint</span>
              </span>
              <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                {vps.tier}
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between">
              <div>
                <p className="font-mono text-xs font-semibold text-white">{vps.spec}</p>
                <p className="text-[11px] text-white/50">Recommended team VPS</p>
              </div>
              <div className="text-right">
                <p className="font-display text-base font-bold text-emerald-300">
                  ~{vps.cost}
                </p>
                <p className="text-[10px] text-white/45">$0 license fee</p>
              </div>
            </div>

            <div className="mt-3.5 flex gap-2 border-t border-white/10 pt-3">
              <a
                href="#docker-quickstart"
                className="flex-1 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3 py-1.5 text-center text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/20 hover:text-white"
              >
                🐳 Docker YAML
              </a>
              <a
                href="#vps-sizing"
                className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-center text-xs font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                Compare VPS →
              </a>
            </div>
          </div>
        )}

        {/* 3. Sticky On-Page Table of Contents */}
        <nav
          aria-label="On this page"
          className="rounded-3xl border border-white/10 bg-white/[0.02] p-5"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">
            On This Page
          </p>
          <ul className="mt-3 space-y-1.5 text-xs">
            {tocItems.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-white/65 transition hover:bg-white/[0.05] hover:text-cyan-200"
                >
                  <span>{item.label}</span>
                  <span className="text-white/25">→</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* 4. Native Partner / Sponsorship Slot (Ready for Carbon Ads or Direct Sponsors) */}
        <div className="rounded-3xl border border-cyan-400/20 bg-gradient-to-br from-cyan-950/30 via-black to-black p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-200">
              <Sparkles className="h-2.5 w-2.5" />
              <span>Community &amp; Partners</span>
            </span>
            <span className="text-[10px] text-white/35">The Cloud Rain</span>
          </div>
          <p className="mt-2.5 font-display text-sm font-bold text-white">
            Building an open-source or developer tool?
          </p>
          <p className="mt-1 text-xs leading-relaxed text-white/60">
            Get verified in our directory or feature your project to developers migrating off expensive SaaS.
          </p>
          <div className="mt-3 flex items-center gap-3 text-xs font-semibold">
            <Link
              href="/upload"
              className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 transition"
            >
              <span>Submit a Tool</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
            <span className="text-white/20">·</span>
            <Link
              href="/contact"
              className="text-white/60 hover:text-white transition"
            >
              Sponsor Slot
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
