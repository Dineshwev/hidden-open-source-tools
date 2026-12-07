import { getSiteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { cleanSeoDescription, cleanSeoTitle, isValidSlug } from "@/lib/seo/metadata-text";
import Breadcrumbs from "@/components/Breadcrumbs";
import ShareButton from "@/components/ShareButton";
import AlternativesStackAction from "@/components/alternatives/AlternativesStackAction";
import SavingsCalculator from "@/components/pricing/SavingsCalculator";
import CostComparisonBarChart from "@/components/vs/CostComparisonBarChart";
import DecisionQuadrantChart from "@/components/alternatives/DecisionQuadrantChart";
import ToolMatcherQuiz from "@/components/alternatives/ToolMatcherQuiz";
import { VERIFIED_SAAS_PRICING } from "@/lib/pricing-data";
import { formatCommitFreshness, formatCompactStars, getSaasLogoSrc, getToolLogoSrc, isHttpUrl } from "@/lib/tool-visuals";
import { formatLicense } from "@/lib/utils/license";

export const revalidate = 3600;
const siteUrl = getSiteUrl();

type AlternativePageProps = {
  params: { slug: string };
};

type AlternativeTool = {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  best_for: string;
  github_stars: string;
  license: string;
  similarity_score: number;
  url?: string;
};

type AlternativeContent = {
  meta_title: string;
  meta_description: string;
  intro: string;
  why_alternatives: string;
  alternatives: AlternativeTool[];
  comparison_table_note: string;
  migration_tips: string;
  faq: Array<{ q: string; a: string }>;
  conclusion: string;
};

type Alternative = {
  id: string;
  saas_name: string;
  saas_slug: string;
  saas_description: string;
  content: AlternativeContent;
  status: string;
};

async function getAlternativeBySlug(slug: string): Promise<Alternative | null> {
  try {
    const supabase = getAdmin();
    const { data, error } = await supabase
      .from("alternatives")
      .select("*")
      .eq("saas_slug", slug)
      .eq("status", "approved")
      .single();
    if (error || !data) return null;
    return data as Alternative;
  } catch {
    return null;
  }
}

export async function generateStaticParams() {
  try {
    const supabase = getAdmin();
    const { data } = await supabase
      .from("alternatives")
      .select("saas_slug")
      .eq("status", "approved");
    if (!data) return [];
    return data.map((row) => ({ slug: row.saas_slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: AlternativePageProps): Promise<Metadata> {
  const alt = await getAlternativeBySlug(params.slug);
  if (!alt) return {};
  const c = alt.content;
  const preferred = `Best Open-Source ${alt.saas_name} Alternatives (2026)`;
  const compact = `Open-Source ${alt.saas_name} Alternatives (2026)`;
  const title =
    preferred.length <= 43
      ? preferred
      : compact.length <= 43
      ? compact
      : cleanSeoTitle(c.meta_title || compact, 43);
  const description = cleanSeoDescription(c.meta_description, 155);
  const ogImageUrl = `${siteUrl}/api/og?title=${encodeURIComponent(`Best Open Source ${alt.saas_name} Alternatives`)}&subtitle=${encodeURIComponent(`Curated privacy-first, self-hostable replacements for ${alt.saas_name}`)}&badge=${encodeURIComponent("Open Source Alternative")}&category=${encodeURIComponent("SaaS Alternative")}`;

  return {
    title,
    description,
    alternates: { canonical: `${siteUrl}/alternatives/${alt.saas_slug}` },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/alternatives/${alt.saas_slug}`,
      siteName: "The Cloud Rain",
      type: "article",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `Open Source ${alt.saas_name} Alternatives – The Cloud Rain`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function AlternativePage({ params }: AlternativePageProps) {
  const alt = await getAlternativeBySlug(params.slug);
  if (!alt) notFound();

  const supabase = getAdmin();
  const saasName = alt.saas_name.trim();
  const [approvedToolsRes, relatedVsRes, relatedArtsRes] = await Promise.all([
    supabase
      .from("open_source_tools")
      .select("slug, name, url, logo_url, github_stars, license, language, github_last_commit, deployment_info")
      .or("status.eq.approved,status.eq.APPROVED"),
    supabase
      .from("comparisons")
      .select("slug, tool_a, tool_b")
      .eq("status", "published")
      .or(`tool_a.ilike.%${saasName}%,tool_b.ilike.%${saasName}%`)
      .limit(6),
    supabase
      .from("articles")
      .select("slug, tool_name, title")
      .eq("is_published", true)
      .ilike("title", `%${saasName}%`)
      .limit(3),
  ]);

  const approvedToolsData = approvedToolsRes.data;
  const relatedComparisons = (relatedVsRes.data || [])
    .filter((c: any) => isValidSlug(c?.slug))
    .map((c: any) => ({
      slug: String(c.slug).trim(),
      tool_a: String(c.tool_a || ""),
      tool_b: String(c.tool_b || ""),
    }));
  const relatedArticles = (relatedArtsRes.data || [])
    .filter((a: any) => isValidSlug(a?.slug))
    .map((a: any) => ({
      slug: String(a.slug).trim(),
      tool_name: String(a.tool_name || ""),
      title: String(a.title || ""),
    }));

  const approvedSlugs = new Set(
    (approvedToolsData || [])
      .map((t: any) => String(t?.slug || "").toLowerCase().trim())
      .filter(Boolean)
  );

  type DbToolMeta = {
    slug: string;
    name: string;
    url: string | null;
    logo_url: string | null;
    github_stars: number | null;
    license: string | null;
    language: string | null;
    github_last_commit: string | null;
  };

  const toolMetaBySlug = new Map<string, DbToolMeta>();
  const toolMetaByName = new Map<string, DbToolMeta>();
  for (const row of approvedToolsData || []) {
    const slugKey = String((row as any)?.slug || "").toLowerCase().trim();
    const nameKey = String((row as any)?.name || "").toLowerCase().trim();
    const meta: DbToolMeta = {
      slug: slugKey,
      name: String((row as any)?.name || ""),
      url: (row as any)?.url ? String((row as any).url) : null,
      logo_url: (row as any)?.logo_url ? String((row as any).logo_url) : null,
      github_stars: typeof (row as any)?.github_stars === "number" ? (row as any).github_stars : null,
      license: (row as any)?.license ? String((row as any).license) : null,
      language: (row as any)?.language ? String((row as any).language) : null,
      github_last_commit: (row as any)?.github_last_commit ? String((row as any).github_last_commit) : null,
    };
    if (slugKey) toolMetaBySlug.set(slugKey, meta);
    if (nameKey) toolMetaByName.set(nameKey, meta);
  }

  const getToolMeta = (slugVal?: string, nameVal?: string): DbToolMeta | null => {
    const s = String(slugVal || "").toLowerCase().trim();
    if (s && toolMetaBySlug.has(s)) return toolMetaBySlug.get(s) || null;
    const n = String(nameVal || "").toLowerCase().trim();
    if (n && toolMetaByName.has(n)) return toolMetaByName.get(n) || null;
    return null;
  };

  const c = alt.content;
  const pageUrl = `${siteUrl}/alternatives/${alt.saas_slug}`;
  const verifiedPricing = VERIFIED_SAAS_PRICING[alt.saas_slug] || null;
  const topPicks = Array.isArray(c.alternatives)
    ? [...c.alternatives]
        .sort((a, b) => (Number(b.similarity_score) || 0) - (Number(a.similarity_score) || 0))
        .slice(0, 3)
    : [];

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": pageUrl,
        name: `Best Open Source Alternatives to ${alt.saas_name}`,
        url: pageUrl,
        description: c.meta_description || c.intro,
        isPartOf: {
          "@type": "WebSite",
          "@id": `${siteUrl}/#website`,
          name: "The Cloud Rain",
          url: siteUrl,
        },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "Alternatives", item: `${siteUrl}/alternatives` },
          { "@type": "ListItem", position: 3, name: `${alt.saas_name} Alternatives`, item: pageUrl },
        ],
      },
      ...(Array.isArray(c.alternatives) && c.alternatives.length > 0
        ? [
            {
              "@type": "ItemList",
              name: `Top Open Source Alternatives to ${alt.saas_name}`,
              itemListElement: c.alternatives.map((tool, idx) => {
                const candidateSlug = isValidSlug(tool?.slug) ? tool.slug.trim() : null;
                const itemUrl =
                  candidateSlug && approvedSlugs.has(candidateSlug.toLowerCase())
                    ? `${siteUrl}/tools/${candidateSlug}`
                    : tool.url || pageUrl;
                return {
                  "@type": "ListItem",
                  position: idx + 1,
                  item: {
                    "@type": "SoftwareApplication",
                    name: tool.name,
                    url: itemUrl,
                    description: tool.description || tool.tagline,
                    operatingSystem: "Cross-Platform",
                    offers: {
                      "@type": "Offer",
                      price: "0",
                      priceCurrency: "USD",
                    },
                  },
                };
              }),
            },
          ]
        : []),
      ...(Array.isArray(c.faq) && c.faq.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: c.faq.map((item) => ({
                "@type": "Question",
                name: item.q,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: item.a,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Breadcrumbs items={[
        { label: "Home", href: "/" },
        { label: "Alternatives", href: "/alternatives" },
        { label: `${alt.saas_name} Alternatives` },
      ]} />

      <section className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 md:p-8">
        <div className="flex items-center gap-3.5">
          {getSaasLogoSrc(alt.saas_slug, verifiedPricing?.saasPricingUrl) && (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/5 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getSaasLogoSrc(alt.saas_slug, verifiedPricing?.saasPricingUrl) as string}
                alt={`${alt.saas_name} logo`}
                width={32}
                height={32}
                className="h-8 w-8 rounded-lg object-contain"
              />
            </div>
          )}
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-white/40">Open Source Alternatives</p>
            <h1 className="mt-1 font-display text-3xl text-white md:text-5xl">
              Best Open Source Alternatives to {alt.saas_name}
            </h1>
          </div>
        </div>
        <p className="mt-4 text-sm leading-7 text-white/60">{c.intro}</p>

        {/* Fact Pills Strip & Share */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 font-semibold text-cyan-200">
              ✓ {c.alternatives?.length || 0} Open Source Alternatives
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 font-semibold text-emerald-300">
              ✓ Self-Hostable via Docker
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-white/70">
              ✓ SPDX Verified Licenses
            </span>
          </div>

          <ShareButton
            title={`Best Open Source Alternatives to ${alt.saas_name} | The Cloud Rain`}
            url={`${siteUrl}/alternatives/${alt.saas_slug}`}
          />
        </div>

        {/* Above-the-Fold 1-Year SaaS-Exit Cost & VPS Snapshot */}
        {verifiedPricing && (() => {
          const saasAnnual = Math.round(verifiedPricing.unitCostMonthly * verifiedPricing.defaultUnits * 12);
          const vpsAnnual = Math.round((verifiedPricing.vpsCostHetzner + verifiedPricing.backupCostMonthly) * 12);
          const savingsAnnual = Math.max(0, saasAnnual - vpsAnnual);
          return (
            <div className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-950/20 p-4 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                  {alt.saas_name} ({verifiedPricing.defaultUnits} {verifiedPricing.unitName})
                </p>
                <p className="mt-1 font-display text-xl font-bold text-rose-300">
                  ${saasAnnual.toLocaleString("en-US")}/yr
                </p>
                <a
                  href={verifiedPricing.saasPricingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-white/50 underline underline-offset-2 hover:text-white/80"
                >
                  {verifiedPricing.saasPricingTier} ↗
                </a>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
                  Self-Hosted VPS + Backups
                </p>
                <p className="mt-1 font-display text-xl font-bold text-cyan-200">
                  ~${vpsAnnual.toLocaleString("en-US")}/yr
                </p>
                <p className="text-[11px] text-white/55">{verifiedPricing.vpsSpec}</p>
              </div>
              <div className="flex flex-col justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300/80">
                    Est. 1-Year Savings
                  </p>
                  <p className="mt-1 font-display text-xl font-bold text-emerald-300">
                    ${savingsAnnual.toLocaleString("en-US")}/yr
                  </p>
                </div>
                <a
                  href="#cost-savings"
                  className="mt-1 inline-flex text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                >
                  Customize team size →
                </a>
              </div>
            </div>
          );
        })()}

        {/* Quick Jump Anchors */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 pt-3 border-t border-white/5 text-xs">
          <span className="text-white/40 mr-1 text-[11px] uppercase tracking-wider font-semibold">Jump to:</span>
          {c.alternatives && c.alternatives.length > 0 && (
            <a
              href="#comparison-matrix"
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-white/70 hover:border-cyan-400/40 hover:text-cyan-200 transition"
            >
              📊 Comparison Matrix
            </a>
          )}
          <a
            href="#cost-savings"
            className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 px-2.5 py-1 text-emerald-300/80 hover:border-emerald-400/40 hover:text-emerald-200 transition"
          >
            💰 Cost Savings
          </a>
          <a
            href="#why-switch"
            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-white/70 hover:border-cyan-400/40 hover:text-cyan-200 transition"
          >
            💡 Why Switch
          </a>
          <a
            href="#top-alternatives"
            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-white/70 hover:border-cyan-400/40 hover:text-cyan-200 transition"
          >
            ⭐ Top Alternatives ({c.alternatives?.length || 0})
          </a>
          {c.migration_tips && (
            <a
              href="#migration-tips"
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-white/70 hover:border-cyan-400/40 hover:text-cyan-200 transition"
            >
              🚀 Migration Tips
            </a>
          )}
          {c.faq && c.faq.length > 0 && (
            <a
              href="#faq"
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-white/70 hover:border-cyan-400/40 hover:text-cyan-200 transition"
            >
              ❓ FAQs
            </a>
          )}
        </div>
      </section>

      {/* ── Top Picks Summary Strip (Instant 3-Second Shortlist) ── */}
      {topPicks.length >= 2 && (
        <section aria-label={`Top ${alt.saas_name} replacement picks`} className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300/90">
              Quick Shortlist
            </p>
            <span className="text-xs text-slate-400">
              Ranked by feature parity &amp; self-hosting fit
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {topPicks.map((pick, idx) => {
              const pSlug = String(pick.slug || "").toLowerCase().trim();
              const dbMeta = getToolMeta(pSlug, pick.name);
              const isInternal = approvedSlugs.has(pSlug);
              const href = isInternal
                ? `/tools/${pSlug}`
                : dbMeta?.url || pick.url || `https://github.com/search?q=${encodeURIComponent(pick.name)}`;
              const logoSrc = getToolLogoSrc(dbMeta?.url || pick.url, dbMeta?.logo_url);
              const starsLabel = formatCompactStars(dbMeta?.github_stars ?? pick.github_stars);
              const badge =
                idx === 0
                  ? { label: "#1 Closest Match", cls: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300" }
                  : idx === 1
                    ? { label: "#2 Runner-Up", cls: "border-cyan-400/30 bg-cyan-400/10 text-cyan-200" }
                    : { label: "#3 Strong Alternative", cls: "border-slate-700 bg-slate-800/80 text-slate-200" };
              const score = Math.min(100, Math.max(10, Number(pick.similarity_score) || 75));

              return (
                <div
                  key={pick.slug || pick.name}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="text-xs font-bold text-emerald-300">{score}% fit</span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2.5">
                      {logoSrc && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={logoSrc}
                          alt={`${pick.name} logo`}
                          width={28}
                          height={28}
                          loading="lazy"
                          className="h-7 w-7 shrink-0 rounded-lg border border-white/10 bg-white/5 p-0.5 object-contain"
                        />
                      )}
                      <h2 className="font-display text-lg font-bold text-white truncate">
                        {pick.name}
                      </h2>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300 line-clamp-2">
                      {pick.best_for || pick.tagline}
                    </p>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </div>
                  <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-800 pt-2.5 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      {starsLabel && (
                        <span className="inline-flex shrink-0 items-center rounded-full border border-amber-400/25 bg-amber-400/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                          ★ {starsLabel}
                        </span>
                      )}
                      <span className="font-mono text-slate-400 truncate max-w-[100px]">
                        {dbMeta?.license ? formatLicense(dbMeta.license) : pick.license}
                      </span>
                    </div>
                    <Link
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 font-semibold text-cyan-300 hover:text-cyan-200 transition"
                    >
                      {isInternal ? "Specs →" : "Visit ↗"}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Interactive 2x2 Decision Quadrant Chart & 2-Click Matcher Quiz ── */}
      {Array.isArray(c.alternatives) && c.alternatives.length >= 2 && (() => {
        const mappedTools = c.alternatives.map((t) => {
          const tSlug = String(t.slug || "").toLowerCase().trim();
          const isInternal = approvedSlugs.has(tSlug);
          return {
            name: t.name,
            slug: tSlug || t.name.toLowerCase(),
            tagline: t.tagline || "",
            best_for: t.best_for || "",
            license: t.license || "Open Source",
            similarity_score: Number(t.similarity_score) || 75,
            href: isInternal
              ? `/tools/${tSlug}`
              : t.url || `https://github.com/search?q=${encodeURIComponent(t.name)}`,
            isInternal,
          };
        });
        return (
          <>
            <DecisionQuadrantChart saasName={alt.saas_name} tools={mappedTools} />
            <ToolMatcherQuiz saasName={alt.saas_name} tools={mappedTools} />
          </>
        );
      })()}

      {/* ── Concrete Comparison Matrix Table (Featured Snippet & AI Overview Anchor) ── */}
      {c.alternatives && c.alternatives.length > 0 && (
        <section id="comparison-matrix" className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 overflow-hidden scroll-mt-20">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-white">At a Glance: {alt.saas_name} Alternatives</h2>
              <p className="text-xs text-white/50">Verified open-source software with self-hosted Docker support.</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <AlternativesStackAction saasName={alt.saas_name} tools={c.alternatives} />
              <Link href="/about#methodology" className="text-xs text-cyan-300/80 hover:text-cyan-200 transition">
                Methodology →
              </Link>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-white/70">
              <thead>
                <tr className="border-b border-white/10 text-white/40 uppercase tracking-wider font-semibold">
                  <th className="py-2.5 pr-4">Software</th>
                  <th className="py-2.5 px-4">GitHub Stars</th>
                  <th className="py-2.5 px-4">Deployment</th>
                  <th className="py-2.5 px-4">License</th>
                  <th className="py-2.5 px-4">Best For</th>
                  <th className="py-2.5 px-4">Match</th>
                  <th className="py-2.5 pl-4">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {c.alternatives.map((t) => {
                  const tSlug = String(t.slug || "").toLowerCase().trim();
                  const dbMeta = getToolMeta(tSlug, t.name);
                  const isInternal = approvedSlugs.has(tSlug);
                  const href = isInternal ? `/tools/${tSlug}` : (dbMeta?.url || t.url || `https://github.com/search?q=${encodeURIComponent(t.name)}`);
                  const logoSrc = getToolLogoSrc(dbMeta?.url || t.url, dbMeta?.logo_url);
                  const starsLabel = formatCompactStars(dbMeta?.github_stars ?? t.github_stars);

                  return (
                    <tr key={t.slug || t.name} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 pr-4 font-semibold text-white">
                        <div className="flex items-center gap-2">
                          {logoSrc && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={logoSrc}
                              alt={`${t.name} logo`}
                              width={20}
                              height={20}
                              loading="lazy"
                              className="h-5 w-5 shrink-0 rounded object-contain bg-white/5 p-0.5"
                            />
                          )}
                          <span>{t.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-amber-300">
                        {starsLabel ? `★ ${starsLabel}` : "—"}
                      </td>
                      <td className="py-3 px-4 font-mono text-cyan-200">🐳 Docker / Self-Host</td>
                      <td className="py-3 px-4 font-mono text-white/80">
                        {dbMeta?.license ? formatLicense(dbMeta.license) : t.license}
                      </td>
                      <td className="py-3 px-4 text-white/60">{t.best_for}</td>
                      <td className="py-3 px-4 text-emerald-300 font-semibold">{t.similarity_score}%</td>
                      <td className="py-3 pl-4">
                        <Link
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-cyan-300 hover:text-cyan-200 font-semibold underline underline-offset-2"
                        >
                          {isInternal ? "Details →" : "Visit Site ↗"}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ── Verified Annual Cost Comparison Bar Chart ── */}
      {verifiedPricing && (
        <CostComparisonBarChart
          pricing={verifiedPricing}
          openSourceToolName={topPicks[0]?.name || verifiedPricing.openSourceAlternative}
        />
      )}

      {/* ── Verified Self-Hosted vs. SaaS Cost Savings Calculator ── */}
      <section id="cost-savings" className="scroll-mt-20">
        <SavingsCalculator saasSlug={alt.saas_slug} saasName={alt.saas_name} />
      </section>

      <section id="why-switch" className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 md:p-8 scroll-mt-20">
        <h2 className="text-xl text-white">Why look for {alt.saas_name} alternatives?</h2>
        <p className="mt-3 text-sm leading-7 text-white/60">{c.why_alternatives}</p>
      </section>

      <section id="top-alternatives" className="space-y-4 scroll-mt-20">
        <h2 className="text-2xl text-white">Top Alternatives</h2>
        {c.alternatives?.map((tool, i) => {
          const toolSlug = String(tool.slug || "").toLowerCase().trim();
          const dbMeta = getToolMeta(toolSlug, tool.name);
          const isInternal = approvedSlugs.has(toolSlug);
          const externalUrl = isHttpUrl(dbMeta?.url)
            ? dbMeta.url
            : isHttpUrl(tool.url)
            ? tool.url
            : null;
          const href = isInternal
            ? `/tools/${toolSlug}`
            : externalUrl || `https://github.com/search?q=${encodeURIComponent(tool.name)}`;
          const logoSrc = getToolLogoSrc(externalUrl, dbMeta?.logo_url);
          const starsLabel = formatCompactStars(dbMeta?.github_stars ?? tool.github_stars);
          const commitLabel = formatCommitFreshness(dbMeta?.github_last_commit);
          const licenseLabel = dbMeta?.license ? formatLicense(dbMeta.license) : tool.license;

          return (
            <div key={tool.slug || tool.name} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-slate-400">#{i + 1}</span>
                      {logoSrc && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={logoSrc}
                          alt={`${tool.name} logo`}
                          width={32}
                          height={32}
                          loading="lazy"
                          className="h-8 w-8 shrink-0 rounded-lg border border-white/10 bg-white/5 p-1 object-contain"
                        />
                      )}
                      <h3 className="text-lg font-semibold text-white">{tool.name}</h3>
                      {starsLabel && (
                        <span className="inline-flex items-center rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                          ★ {starsLabel}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                          style={{ width: `${Math.min(100, Math.max(10, Number(tool.similarity_score) || 75))}%` }}
                        />
                      </div>
                      <span className="inline-flex rounded-full border border-emerald-300/30 bg-emerald-300/10 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                        {tool.similarity_score}% match
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-slate-300">{tool.tagline}</p>
                  <p className="mt-3 text-sm leading-6 text-slate-200/85">{tool.description}</p>
                  <div className="mt-3 flex flex-wrap gap-2.5 text-xs text-slate-400">
                    <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-cyan-200">🐳 Docker / Self-Host</span>
                    {licenseLabel && (
                      <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-slate-200">📄 {licenseLabel}</span>
                    )}
                    {dbMeta?.language && (
                      <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5 text-slate-300">💻 {dbMeta.language}</span>
                    )}
                    {commitLabel && (
                      <span className="rounded-md border border-emerald-400/20 bg-emerald-400/5 px-2 py-0.5 text-emerald-300">
                        ✓ Active · {commitLabel}
                      </span>
                    )}
                    {tool.best_for && (
                      <span className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-0.5">🎯 {tool.best_for}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <Link
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex rounded-full border border-cyan-400/35 bg-cyan-400/10 px-4 py-2 text-sm font-medium text-cyan-200 hover:bg-cyan-400/20 transition"
                >
                  {isInternal ? `View ${tool.name} Docker & Specs →` : `Visit ${tool.name} ↗`}
                </Link>
                {isInternal && externalUrl && (
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex rounded-full border border-white/15 px-4 py-2 text-sm text-white/75 hover:border-white/35 hover:text-white transition"
                  >
                    Official Repo / Site ↗
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </section>

      <section id="migration-tips" className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 md:p-8 scroll-mt-20">
        <h2 className="text-xl text-white">Migration Tips</h2>
        <p className="mt-3 text-sm leading-7 text-white/60">{c.migration_tips}</p>
      </section>

      {c.faq && c.faq.length > 0 && (
        <section id="faq" className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 md:p-8 scroll-mt-20">
          <h2 className="text-xl text-white">Frequently Asked Questions</h2>
          <div className="mt-4 space-y-4">
            {c.faq.map((item, i) => (
              <div key={i} className="border-b border-white/10 pb-4 last:border-0">
                <h3 className="text-sm font-semibold text-white">{item.q}</h3>
                <p className="mt-2 text-sm leading-6 text-white/60">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 md:p-8">
        <h2 className="text-xl text-white">Conclusion</h2>
        <p className="mt-3 text-sm leading-7 text-white/60">{c.conclusion}</p>
      </section>

      {relatedComparisons.length > 0 && (
        <section className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 md:p-8">
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-300/80">Head-to-Head</p>
          <h2 className="mt-2 font-display text-2xl text-white">
            {alt.saas_name} Head-to-Head Comparisons
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {relatedComparisons.map((comp) => (
              <Link
                key={comp.slug}
                href={`/vs/${comp.slug}`}
                className="group flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm font-medium text-white/85 transition hover:border-cyan-400/40 hover:text-cyan-200"
              >
                <span>{comp.tool_a} vs {comp.tool_b}</span>
                <span className="text-cyan-300 group-hover:translate-x-0.5 transition-transform">→</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {relatedArticles.length > 0 && (
        <section className="rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 md:p-8">
          <p className="text-xs uppercase tracking-[0.25em] text-white/40">Article Museum</p>
          <h2 className="mt-2 font-display text-2xl text-white">
            Related {alt.saas_name} Replacement Guides
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {relatedArticles.map((art) => (
              <Link
                key={art.slug}
                href={`/article-museum/${art.slug}`}
                className="group rounded-xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-cyan-400/40"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  {art.tool_name}
                </span>
                <p className="mt-1 text-xs font-semibold leading-snug text-white group-hover:text-cyan-200 line-clamp-2">
                  {art.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <p className="text-xs uppercase tracking-[0.25em] text-white/40">Explore more</p>
        <h2 className="mt-2 text-xl text-white">Keep discovering</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/alternatives" className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:border-white/40 transition">
            More alternatives
          </Link>
          <Link href="/best-free-developer-tools" className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:border-white/40 transition">
            Best Free Developer Tools
          </Link>
          <Link href="/vs" className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:border-white/40 transition">
            Tool comparisons
          </Link>
          <Link href="/free-tools" className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:border-white/40 transition">
            Browse all tools
          </Link>
        </div>
      </section>
    </div>
  );
}
