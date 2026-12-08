import { getSiteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { cleanSeoDescription, cleanSeoTitle, isValidSlug } from "@/lib/seo/metadata-text";
import Breadcrumbs from "@/components/Breadcrumbs";
import ShareButton from "@/components/ShareButton";
import AlternativesStackAction from "@/components/alternatives/AlternativesStackAction";
import { VERIFIED_SAAS_PRICING } from "@/lib/pricing-data";
import { formatCommitFreshness, formatCompactStars, getSaasLogoSrc, getToolLogoSrc, getToolScreenshotSrc, isHttpUrl } from "@/lib/tool-visuals";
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
  const saasHomeUrl = (() => {
    const raw = verifiedPricing?.saasPricingUrl;
    if (!raw) return null;
    try {
      return new URL(raw).origin;
    } catch {
      return raw;
    }
  })();

  const extractGithubRepoPath = (urlVal?: string | null): string | null => {
    if (!urlVal || !urlVal.includes("github.com")) return null;
    try {
      const parts = new URL(urlVal).pathname.split("/").filter(Boolean);
      if (parts.length >= 2) {
        return `${parts[0]}/${parts[1].replace(/\.git$/i, "")}`;
      }
    } catch {
      return null;
    }
    return null;
  };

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
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <Breadcrumbs items={[
        { label: "Home", href: "/" },
        { label: "Alternatives", href: "/alternatives" },
        { label: `${alt.saas_name} Alternatives` },
      ]} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_290px]">
        <div className="min-w-0 space-y-8">
      {/* ── Flat Editorial Hero (No Bulging Box, No Pricing Calculator) ── */}
      <section className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {getSaasLogoSrc(alt.saas_slug, verifiedPricing?.saasPricingUrl) && (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#14171c] p-1.5">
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
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-sky-300/80">
                Open Source Alternatives
              </p>
              <h1 className="mt-0.5 font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
                Best Open Source Alternatives to {alt.saas_name}
              </h1>
            </div>
          </div>
          <div className="shrink-0 pt-1">
            <ShareButton
              title={`Best Open Source Alternatives to ${alt.saas_name} | The Cloud Rain`}
              url={`${siteUrl}/alternatives/${alt.saas_slug}`}
            />
          </div>
        </div>

        <p className="text-sm sm:text-base leading-relaxed text-white/70">{c.intro}</p>

        {/* Human Author & Editorial Audit Byline */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-white/50">
          <div className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[10px] font-bold text-white">
            DR
          </div>
          <span>
            Curated by{" "}
            <Link href="/about" className="font-medium text-white/85 hover:text-white underline underline-offset-2 decoration-white/25">
              Dinesh Regar
            </Link>{" "}
            · {c.alternatives?.length || 0} Verified Open-Source Tools ·{" "}
            <Link href="/about#methodology" className="hover:text-white underline underline-offset-2 decoration-white/20">
              Methodology
            </Link>
          </span>
        </div>
      </section>

      {/* ── Top Alternatives (With Live Screenshots & Flat Editorial Layout) ── */}
      <section id="top-alternatives" className="space-y-8 border-t border-white/10 pt-6 scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-white">
            Top {alt.saas_name} Alternatives
          </h2>
          {c.alternatives && c.alternatives.length > 0 && (
            <AlternativesStackAction saasName={alt.saas_name} tools={c.alternatives} />
          )}
        </div>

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
          const repoPath = extractGithubRepoPath(externalUrl);
          const screenshot = getToolScreenshotSrc(toolSlug, repoPath);
          const starsLabel = formatCompactStars(dbMeta?.github_stars ?? tool.github_stars);
          const commitLabel = formatCommitFreshness(dbMeta?.github_last_commit);
          const licenseLabel = dbMeta?.license ? formatLicense(dbMeta.license) : tool.license;

          return (
            <article
              key={tool.slug || tool.name}
              id={`alt-${toolSlug || i}`}
              className={`scroll-mt-24 space-y-4 ${i > 0 ? "border-t border-white/10 pt-8" : ""}`}
            >
              {/* Header Row: #Rank + Logo + Name + Stars + Match */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-sm font-semibold text-white/40">#{i + 1}</span>
                  {logoSrc && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#14171c] p-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={logoSrc}
                        alt={`${tool.name} logo`}
                        width={24}
                        height={24}
                        loading="lazy"
                        className="h-6 w-6 rounded object-contain"
                      />
                    </div>
                  )}
                  <Link
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-display text-xl font-bold text-white transition hover:text-sky-300 truncate"
                  >
                    {tool.name}
                  </Link>
                  {starsLabel && (
                    <span className="font-mono text-xs text-amber-300">
                      ★ {starsLabel}
                    </span>
                  )}
                </div>

                <span className="font-mono text-xs font-semibold text-emerald-300">
                  {tool.similarity_score}% match
                </span>
              </div>

              <p className="text-sm text-white/80">{tool.tagline}</p>

              {/* Real Product UI Screenshot (only rendered when a real capture exists — no placeholder boxes) */}
              {screenshot?.isRealUi && (
                <Link
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block overflow-hidden rounded-2xl border border-white/10 bg-[#111318]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={screenshot.src}
                    alt={`${tool.name} live interface screenshot`}
                    width={1280}
                    height={720}
                    loading="lazy"
                    className="h-auto w-full object-cover transition duration-300 group-hover:scale-[1.01]"
                  />
                </Link>
              )}

              <p className="text-sm leading-relaxed text-white/65">{tool.description}</p>

              {/* Compact Inline Metadata Specs */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-white/55">
                {licenseLabel && (
                  <span>
                    License: <strong className="font-mono font-medium text-white/85">{licenseLabel}</strong>
                  </span>
                )}
                {dbMeta?.language && (
                  <span>
                    Language: <strong className="font-mono font-medium text-white/85">{dbMeta.language}</strong>
                  </span>
                )}
                {commitLabel && (
                  <span className="text-emerald-300/90">
                    Active · {commitLabel}
                  </span>
                )}
                {tool.best_for && (
                  <span>
                    Best for: <span className="text-white/75">{tool.best_for}</span>
                  </span>
                )}
              </div>

              {/* Clean CTA Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
                >
                  {isInternal ? `View ${tool.name} Specs & Docker →` : `Visit ${tool.name} ↗`}
                </Link>
                {isInternal && externalUrl && (
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#14171c] px-3.5 py-2 text-xs font-medium text-white/80 transition hover:border-white/30 hover:text-white"
                  >
                    Official Site ↗
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* ── Flat Comparison Matrix Table ── */}
      {c.alternatives && c.alternatives.length > 0 && (
        <section id="comparison-matrix" className="border-t border-white/10 pt-6 overflow-hidden scroll-mt-20">
          <div className="mb-4">
            <h2 className="font-display text-xl font-bold text-white">
              At a Glance: {alt.saas_name} Alternatives
            </h2>
            <p className="mt-1 text-xs text-white/50">
              Verified open-source projects with self-hosted Docker support.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-white/70">
              <thead>
                <tr className="border-b border-white/10 text-white/45 uppercase tracking-wider font-semibold">
                  <th className="py-2.5 pr-4">Software</th>
                  <th className="py-2.5 px-4">GitHub Stars</th>
                  <th className="py-2.5 px-4">License</th>
                  <th className="py-2.5 px-4">Best For</th>
                  <th className="py-2.5 px-4">Match</th>
                  <th className="py-2.5 pl-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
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
                          className="text-sky-300 hover:text-sky-200 font-semibold underline underline-offset-2"
                        >
                          {isInternal ? "Specs →" : "Visit ↗"}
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

      {/* ── Flat Editorial Sections (Why Switch, Migration Tips, FAQs, Conclusion) ── */}
      {c.why_alternatives && (
        <section id="why-switch" className="border-t border-white/10 pt-6 scroll-mt-20">
          <h2 className="font-display text-xl font-bold text-white">
            Why look for {alt.saas_name} alternatives?
          </h2>
          <p className="mt-2.5 text-sm leading-7 text-white/65">{c.why_alternatives}</p>
        </section>
      )}

      {c.migration_tips && (
        <section id="migration-tips" className="border-t border-white/10 pt-6 scroll-mt-20">
          <h2 className="font-display text-xl font-bold text-white">Migration Tips</h2>
          <p className="mt-2.5 text-sm leading-7 text-white/65">{c.migration_tips}</p>
        </section>
      )}

      {c.faq && c.faq.length > 0 && (
        <section id="faq" className="border-t border-white/10 pt-6 scroll-mt-20">
          <h2 className="font-display text-xl font-bold text-white">Frequently Asked Questions</h2>
          <div className="mt-4 space-y-4">
            {c.faq.map((item, i) => (
              <div key={i} className="border-b border-white/[0.08] pb-4 last:border-0">
                <h3 className="text-sm font-semibold text-white">{item.q}</h3>
                <p className="mt-1.5 text-sm leading-6 text-white/65">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {c.conclusion && (
        <section className="border-t border-white/10 pt-6">
          <h2 className="font-display text-xl font-bold text-white">Conclusion</h2>
          <p className="mt-2.5 text-sm leading-7 text-white/65">{c.conclusion}</p>
        </section>
      )}

      {relatedComparisons.length > 0 && (
        <section className="border-t border-white/10 pt-6">
          <h2 className="font-display text-xl font-bold text-white">
            {alt.saas_name} Head-to-Head Comparisons
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {relatedComparisons.map((comp) => (
              <Link
                key={comp.slug}
                href={`/vs/${comp.slug}`}
                className="group flex items-center justify-between rounded-xl border border-white/10 bg-[#14171c] px-4 py-3 text-sm font-medium text-white/85 transition hover:border-white/25 hover:text-white"
              >
                <span>{comp.tool_a} vs {comp.tool_b}</span>
                <span className="text-sky-300 group-hover:translate-x-0.5 transition-transform">→</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {relatedArticles.length > 0 && (
        <section className="border-t border-white/10 pt-6">
          <h2 className="font-display text-xl font-bold text-white">
            Related {alt.saas_name} Deep Dives
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {relatedArticles.map((art) => (
              <Link
                key={art.slug}
                href={`/article-museum/${art.slug}`}
                className="group rounded-xl border border-white/10 bg-[#14171c] p-4 transition hover:border-white/25"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  {art.tool_name}
                </span>
                <p className="mt-1 text-xs font-semibold leading-snug text-white group-hover:text-sky-200 line-clamp-2">
                  {art.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="border-t border-white/10 pt-6">
        <div className="flex flex-wrap gap-2.5">
          <Link href="/alternatives" className="rounded-lg border border-white/15 bg-[#14171c] px-3.5 py-2 text-xs font-medium text-white/80 hover:border-white/30 hover:text-white transition">
            All SaaS Alternatives →
          </Link>
          <Link href="/vs" className="rounded-lg border border-white/15 bg-[#14171c] px-3.5 py-2 text-xs font-medium text-white/80 hover:border-white/30 hover:text-white transition">
            Tool Comparisons →
          </Link>
          <Link href="/free-tools" className="rounded-lg border border-white/15 bg-[#14171c] px-3.5 py-2 text-xs font-medium text-white/80 hover:border-white/30 hover:text-white transition">
            Browse All Tools →
          </Link>
        </div>
      </section>
        </div>

        {/* Sticky Editorial Right Rail */}
        <aside aria-label={`${alt.saas_name} overview and jump list`} className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            {/* Commercial SaaS Summary Card */}
            <div className="rounded-2xl border border-white/10 bg-[#14171c] p-5 space-y-3.5">
              <div className="flex items-center gap-3">
                {getSaasLogoSrc(alt.saas_slug, verifiedPricing?.saasPricingUrl) && (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 p-1.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getSaasLogoSrc(alt.saas_slug, verifiedPricing?.saasPricingUrl) as string}
                      alt={`${alt.saas_name} logo`}
                      width={26}
                      height={26}
                      className="h-6 w-6 rounded object-contain"
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                    Replacing SaaS
                  </p>
                  <p className="truncate font-display text-base font-bold text-white">
                    {alt.saas_name}
                  </p>
                </div>
              </div>
              {alt.saas_description && (
                <p className="text-xs leading-relaxed text-white/60 line-clamp-3">
                  {alt.saas_description}
                </p>
              )}
              {saasHomeUrl && (
                <a
                  href={saasHomeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-neutral-950 transition hover:bg-neutral-200"
                >
                  Visit {alt.saas_name} ↗
                </a>
              )}
            </div>

            {/* Quick-Jump Alternatives List */}
            {Array.isArray(c.alternatives) && c.alternatives.length > 0 && (
              <nav
                aria-label="Alternatives quick jump"
                className="rounded-2xl border border-white/10 bg-[#14171c] p-4 space-y-2"
              >
                <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
                  Top {c.alternatives.length} Alternatives
                </p>
                <ul className="space-y-1">
                  {c.alternatives.map((tool, i) => {
                    const slugKey = String(tool.slug || "").toLowerCase().trim();
                    const dbMeta = getToolMeta(slugKey, tool.name);
                    const iconSrc = getToolLogoSrc(dbMeta?.url || tool.url, dbMeta?.logo_url);
                    return (
                      <li key={`rail-${tool.slug || i}`}>
                        <a
                          href={`#alt-${slugKey || i}`}
                          className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs text-white/75 transition hover:bg-white/[0.06] hover:text-white"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {iconSrc && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={iconSrc}
                                alt=""
                                width={18}
                                height={18}
                                className="h-4.5 w-4.5 shrink-0 rounded object-contain"
                              />
                            )}
                            <span className="truncate font-medium">{tool.name}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-emerald-300/90">
                            {tool.similarity_score}%
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            )}

            {/* Partner / Sponsor Slot */}
            <div className="rounded-2xl border border-white/10 bg-[#14171c] p-4 space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                Building an Alternative?
              </p>
              <p className="text-xs leading-relaxed text-white/60">
                Get listed in our {alt.saas_name} alternatives matrix or sponsor this hub.
              </p>
              <div className="flex items-center gap-3 pt-1 text-xs">
                <Link href="/upload" className="font-medium text-white hover:text-sky-300 underline underline-offset-2">
                  Submit Tool
                </Link>
                <Link href="/sponsor" className="text-white/55 hover:text-white transition">
                  Sponsor →
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
