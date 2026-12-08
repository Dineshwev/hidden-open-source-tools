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
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold uppercase tracking-[0.2em] text-sky-300/85">
            Buyer Guides
          </span>
          <span className="text-white/25">·</span>
          <span className="text-white/55">
            {BEST_TOOL_GUIDES.length} Independently Audited Guides
          </span>
          <span className="text-white/25">·</span>
          <Link
            href="/about#methodology"
            className="inline-flex items-center gap-1 text-white/55 hover:text-white transition"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
            <span>Methodology →</span>
          </Link>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white md:text-5xl">
          Open-Source Buyer Guides &amp; Stack Comparisons
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-white/65">
          In-depth 2026 engineering guides comparing production-ready, self-hostable open-source software by industry and use case—with SPDX license audits, Docker readiness, and real architecture trade-offs.
        </p>
      </header>

      {/* Buyer Guides Grid with Verified Stack Logos */}
      <section className="grid grid-cols-1 gap-5 border-t border-white/10 pt-8 md:grid-cols-2">
        {BEST_TOOL_GUIDES.map((guide, index) => {
          const stackIcons = resolveGuideIcons(guide.topTools);
          return (
            <Link
              key={guide.slug}
              href={guide.href}
              className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14171c] p-6 transition-colors hover:border-white/25"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-300/85">
                      {guide.category}
                    </span>
                    {index < 4 && (
                      <span className="rounded border border-emerald-400/25 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                        Featured
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-white/40">2026 Guide</span>
                </div>

                <h2 className="font-display text-xl font-bold text-white transition group-hover:text-sky-300">
                  {guide.title}
                </h2>

                <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-white/60">
                  {guide.summary}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {stackIcons.length > 0 && (
                    <div className="flex -space-x-1.5 shrink-0">
                      {stackIcons.map((icon) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={icon.name}
                          src={icon.src}
                          alt={`${icon.name} logo`}
                          width={22}
                          height={22}
                          loading="lazy"
                          className="h-5.5 w-5.5 rounded-full border border-[#0d0f12] bg-[#0d0f12] p-0.5 object-contain"
                        />
                      ))}
                    </div>
                  )}
                  <div className="text-xs truncate">
                    <span className="text-white/40">Stack: </span>
                    <span className="font-medium text-white/80">{guide.topTools}</span>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-sky-300 transition group-hover:text-white">
                  Read <ArrowRight className="h-3.5 w-3.5" />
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
