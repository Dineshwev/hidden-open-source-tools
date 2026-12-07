import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { getSiteUrl } from "@/lib/site-url";
import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { BEST_TOOL_GUIDES } from "@/lib/best-guides";
import { getToolLogoSrc } from "@/lib/tool-visuals";
import NewsletterSignup from "@/components/NewsletterSignup";

export const revalidate = 3600;
const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Open-Source Buyer Guides (2026)",
  description:
    "In-depth open-source buyer guides and stack comparisons covering CRM, project management, DevOps monitoring, homelab apps, AI tools, auth, and automation.",
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    title: "Open-Source Buyer Guides (2026) | The Cloud Rain",
    description:
      "Curated open-source software buyer guides and architecture comparisons across CRM, project management, DevOps, homelab, AI, auth, and automation.",
    url: `${siteUrl}/blog`,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Open-Source Buyer Guides (2026) | The Cloud Rain",
    description:
      "Curated open-source software buyer guides and architecture comparisons across CRM, project management, DevOps, homelab, AI, auth, and automation.",
  },
};

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default async function BlogIndexPage() {
  const supabase = getAdmin();
  const { data: toolsData } = await supabase
    .from("open_source_tools")
    .select("name, slug, url, logo_url")
    .or("status.eq.approved,status.eq.APPROVED");

  const logoByKey = new Map<string, string>();
  for (const t of toolsData || []) {
    const src = getToolLogoSrc((t as any)?.url, (t as any)?.logo_url);
    if (!src) continue;
    const slugKey = String((t as any)?.slug || "").toLowerCase().trim();
    const nameKey = normalizeKey(String((t as any)?.name || ""));
    if (slugKey) logoByKey.set(slugKey, src);
    if (nameKey) logoByKey.set(nameKey, src);
    const compact = nameKey.replace(/-/g, "");
    if (compact) logoByKey.set(compact, src);
  }

  const resolveGuideIcons = (topTools: string): { name: string; src: string }[] => {
    return topTools
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => {
        const key = normalizeKey(name);
        const src = logoByKey.get(key) || logoByKey.get(key.replace(/-/g, "")) || null;
        return src ? { name, src } : null;
      })
      .filter((x): x is { name: string; src: string } => Boolean(x))
      .slice(0, 4);
  };

  const blogSchema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${siteUrl}/blog`,
    url: `${siteUrl}/blog`,
    name: "The Cloud Rain Open-Source Blog & Buyer Guides",
    description:
      "Curated open-source software buyer guides and stack comparisons for engineering teams, agencies, startups, and self-hosters.",
    publisher: {
      "@type": "Organization",
      name: "The Cloud Rain",
      url: siteUrl,
    },
    blogPost: BEST_TOOL_GUIDES.map((guide) => ({
      "@type": "BlogPosting",
      headline: guide.title,
      description: guide.summary,
      url: `${siteUrl}${guide.href}`,
    })),
  };

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }}
      />

      {/* Editorial Buyer Guides Hero */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200">
            The Cloud Rain Buyer Guides
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/60">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {BEST_TOOL_GUIDES.length} Independently Audited Guides
          </span>
          <Link
            href="/about#methodology"
            className="inline-flex items-center gap-1 text-xs text-white/50 hover:text-cyan-200 transition"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
            <span>How We Evaluate Stacks →</span>
          </Link>
        </div>
        <h1 className="font-display text-4xl font-bold text-white md:text-5xl">
          Open-Source Buyer Guides &amp; Stack Comparisons
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-white/65">
          In-depth 2026 engineering guides comparing production-ready, self-hostable open-source software by industry and use case—with SPDX license audits, Docker readiness, and real cost trade-offs.
        </p>
      </header>

      {/* Buyer Guides Grid with Verified Stack Logos */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {BEST_TOOL_GUIDES.map((guide, index) => {
          const stackIcons = resolveGuideIcons(guide.topTools);
          return (
            <Link
              key={guide.slug}
              href={guide.href}
              className="group flex flex-col justify-between rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-7 transition-all hover:border-cyan-400/35 hover:bg-white/[0.06]"
            >
              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-200">
                      {guide.category}
                    </span>
                    {index < 4 && (
                      <span className="inline-flex rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                        Featured
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-white/45">
                    2026 Buyer Guide
                  </span>
                </div>

                <h2 className="font-display text-2xl font-bold text-white transition group-hover:text-cyan-300">
                  {guide.title}
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-white/65">
                  {guide.summary}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {stackIcons.length > 0 && (
                    <div className="flex -space-x-1.5 shrink-0">
                      {stackIcons.map((icon) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={icon.name}
                          src={icon.src}
                          alt={`${icon.name} logo`}
                          width={24}
                          height={24}
                          loading="lazy"
                          className="h-6 w-6 rounded-full border border-slate-900 bg-slate-950 p-0.5 object-contain"
                        />
                      ))}
                    </div>
                  )}
                  <div className="text-xs truncate">
                    <span className="text-white/40">Top Stack: </span>
                    <span className="font-medium text-cyan-200">{guide.topTools}</span>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-slate-950 transition group-hover:bg-cyan-300">
                  Read Guide <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Weekly Self-Hosted Email Digest Signup */}
      <NewsletterSignup variant="card" source="blog" />
    </div>
  );
}
