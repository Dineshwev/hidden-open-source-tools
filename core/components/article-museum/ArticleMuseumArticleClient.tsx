import Link from "next/link";
import { marked } from "marked";
import { ExternalLink } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";
import ShareButton from "@/components/ShareButton";
import CopyCodeBlock from "@/components/article-museum/CopyCodeBlock";
import { formatLicense } from "@/lib/utils/license";
import { getToolLogoSrc, getToolScreenshotSrc, isHttpUrl } from "@/lib/tool-visuals";

type Article = {
  id: string;
  slug: string;
  tool_name: string;
  title: string;
  mystery_intro: string;
  superpower: string;
  origin_story: string;
  why_care: string;
  user_case?: string;
  hands_on_code: string;
  read_time: string;
  tags: string[];
  published_at: string;
  image_url?: string;
  related_tool_url?: string | null;
};

export type ArticleRelatedData = {
  tool?: {
    name: string;
    slug: string;
    category?: string | null;
    github_stars?: number | null;
    license?: string | null;
    url?: string | null;
    language?: string | null;
  } | null;
  comparisons?: { slug: string; tool_a: string; tool_b: string }[];
  alternatives?: { saas_name: string; saas_slug: string }[];
  moreArticles?: { slug: string; tool_name: string; title: string }[];
};

function renderMarkdown(text: string): string {
  return marked(text || "", { async: false, breaks: true }) as string;
}

const PROSE_CLASSES =
  "prose prose-invert max-w-none text-[16px] sm:text-[17px] leading-[1.85] " +
  "prose-headings:font-display prose-headings:text-white prose-headings:font-semibold prose-headings:tracking-tight " +
  "prose-h3:text-lg prose-h3:mt-7 prose-h3:mb-2.5 " +
  "prose-p:text-white/80 prose-p:leading-[1.85] prose-p:my-4 " +
  "prose-ul:my-4 prose-ol:my-4 prose-li:text-white/80 prose-li:my-1.5 prose-li:leading-[1.75] " +
  "prose-strong:text-white prose-strong:font-semibold " +
  "prose-blockquote:border-l-2 prose-blockquote:border-sky-400/50 prose-blockquote:pl-4 prose-blockquote:text-white/75 prose-blockquote:not-italic " +
  "prose-code:text-sky-300 prose-code:bg-white/[0.06] prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-[14px] prose-code:font-normal " +
  "prose-a:text-sky-300 prose-a:underline prose-a:underline-offset-4 hover:prose-a:text-sky-200";

export default function ArticleMuseumArticleClient({
  article,
  related,
}: {
  article: Article;
  related?: ArticleRelatedData;
}) {
  const toolName = article.tool_name || "This Tool";
  const toolSlug =
    related?.tool?.slug ||
    toolName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const officialUrl = related?.tool?.url || article.related_tool_url || null;
  const logoSrc = getToolLogoSrc(officialUrl, null);
  const screenshot = getToolScreenshotSrc(toolSlug, null);

  const sections = [
    { id: "overview", label: `What ${toolName} Solves`, present: Boolean(article.mystery_intro?.trim()) },
    { id: "capabilities", label: "Key Capabilities & Architecture", present: Boolean(article.superpower?.trim()) },
    { id: "use-cases", label: "Real-World Use Cases", present: Boolean(article.user_case?.trim()) },
    { id: "background", label: "Project Background & Ecosystem", present: Boolean(article.origin_story?.trim()) },
    { id: "verdict", label: "Why It Matters & Verdict", present: Boolean(article.why_care?.trim()) },
    { id: "quickstart", label: "Quickstart & Self-Hosting", present: Boolean(article.hands_on_code?.trim()) },
  ].filter((s) => s.present);

  const formattedDate = article.published_at
    ? new Date(article.published_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    : null;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6">
      <div className="mb-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Deep Dives", href: "/article-museum" },
            { label: article.tool_name || article.title },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_240px]">
        {/* ── Main Editorial Article Column (Flat, Calm, Zero Bulging Cards) ── */}
        <article className="min-w-0 max-w-[68ch] space-y-8">
          <header className="space-y-4">
            {/* Eyebrow */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold uppercase tracking-[0.2em] text-sky-300/85">
                {toolName}
              </span>
              {related?.tool?.category && (
                <>
                  <span className="text-white/25">·</span>
                  <span className="text-white/50">{related.tool.category}</span>
                </>
              )}
            </div>

            {/* Editorial Headline */}
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold leading-[1.15] tracking-tight text-white">
              {article.title}
            </h1>

            {/* Author & Meta Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-white/10 py-3 text-xs sm:text-sm text-white/55">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[10px] font-bold text-white">
                  DR
                </div>
                <Link href="/about" className="font-medium text-white/85 transition hover:text-white">
                  Dinesh Regar
                </Link>
                <span className="text-white/25">·</span>
                <span>{article.read_time || "5 min read"}</span>
                {formattedDate && (
                  <>
                    <span className="text-white/25">·</span>
                    <time dateTime={article.published_at}>{formattedDate}</time>
                  </>
                )}
              </div>

              <ShareButton title={`${article.title} | The Cloud Rain`} />
            </div>

            {/* Compact Flat Inline Tool Specs Row (Replaces Bulging TL;DR Card) */}
            {(related?.tool || officialUrl) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/60">
                {logoSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoSrc}
                    alt={`${toolName} logo`}
                    width={18}
                    height={18}
                    className="h-4.5 w-4.5 rounded object-contain"
                  />
                )}
                {related?.tool?.github_stars && related.tool.github_stars > 0 && (
                  <span className="font-mono text-amber-300">
                    ★ {related.tool.github_stars.toLocaleString("en-US")}
                  </span>
                )}
                {related?.tool?.license && (
                  <span className="font-mono text-white/80">
                    {formatLicense(related.tool.license)}
                  </span>
                )}
                {related?.tool?.language && (
                  <span className="font-mono text-white/75">{related.tool.language}</span>
                )}
                {related?.tool && (
                  <Link
                    href={`/tools/${related.tool.slug}`}
                    className="font-medium text-sky-300 underline underline-offset-4 transition hover:text-sky-200"
                  >
                    Full Specs &amp; Docker →
                  </Link>
                )}
                {officialUrl && (
                  <a
                    href={officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-white/75 underline underline-offset-4 transition hover:text-white"
                  >
                    <span>Official Site</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}

            {/* Real Product UI Screenshot (Only if captured — no fake text OG banner!) */}
            {screenshot?.isRealUi && (
              <figure className="pt-2 space-y-2">
                <a
                  href={officialUrl || `/tools/${toolSlug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block overflow-hidden rounded-2xl border border-white/10 bg-[#111318]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={screenshot.src}
                    alt={`${toolName} interface preview`}
                    width={1280}
                    height={720}
                    className="h-auto w-full object-cover transition duration-300 group-hover:scale-[1.01]"
                  />
                </a>
                <figcaption className="text-xs text-white/45">
                  {toolName} live interface preview.
                </figcaption>
              </figure>
            )}
          </header>

          {/* ── Clean Editorial Article Body (Direct Text, No Icons, No Card Wrappers) ── */}
          <div className="space-y-10">
            {article.mystery_intro?.trim() && (
              <section id="overview" className="scroll-mt-24">
                <h2 className="mb-3 font-display text-2xl font-bold tracking-tight text-white">
                  What {toolName} Solves
                </h2>
                <div
                  className={PROSE_CLASSES}
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(article.mystery_intro) }}
                />
              </section>
            )}

            {article.superpower?.trim() && (
              <section id="capabilities" className="scroll-mt-24 border-t border-white/10 pt-8">
                <h2 className="mb-3 font-display text-2xl font-bold tracking-tight text-white">
                  Key Capabilities &amp; Architecture
                </h2>
                <div
                  className={PROSE_CLASSES}
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(article.superpower) }}
                />
              </section>
            )}

            {article.user_case?.trim() && (
              <section id="use-cases" className="scroll-mt-24 border-t border-white/10 pt-8">
                <h2 className="mb-3 font-display text-2xl font-bold tracking-tight text-white">
                  Real-World Use Cases
                </h2>
                <div
                  className={PROSE_CLASSES}
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(article.user_case) }}
                />
              </section>
            )}

            {article.origin_story?.trim() && (
              <section id="background" className="scroll-mt-24 border-t border-white/10 pt-8">
                <h2 className="mb-3 font-display text-2xl font-bold tracking-tight text-white">
                  Project Background &amp; Ecosystem
                </h2>
                <div
                  className={PROSE_CLASSES}
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(article.origin_story) }}
                />
              </section>
            )}

            {article.why_care?.trim() && (
              <section id="verdict" className="scroll-mt-24 border-t border-white/10 pt-8">
                <h2 className="mb-3 font-display text-2xl font-bold tracking-tight text-white">
                  Why It Matters &amp; Verdict
                </h2>
                <div
                  className={PROSE_CLASSES}
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(article.why_care) }}
                />
              </section>
            )}

            {article.hands_on_code?.trim() && (
              <section id="quickstart" className="scroll-mt-24 space-y-4 border-t border-white/10 pt-8">
                <h2 className="font-display text-2xl font-bold tracking-tight text-white">
                  Quickstart &amp; Self-Hosting
                </h2>
                <CopyCodeBlock
                  code={article.hands_on_code}
                  label={`${toolName} Quickstart`}
                />
              </section>
            )}
          </div>

          {/* ── Flat Author Byline & Editorial Footer (Unified #0d0f12 Palette, Zero Navy Boxes) ── */}
          <footer className="space-y-8 border-t border-white/10 pt-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 font-display text-xs font-bold text-white">
                  DR
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Dinesh Regar</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-white/55">
                    Founder of The Cloud Rain. Auditing open-source software, licenses, and self-hosted infrastructure for developers.
                  </p>
                </div>
              </div>
              <Link
                href="/about#methodology"
                className="shrink-0 text-xs font-medium text-sky-300 transition hover:text-sky-200"
              >
                Methodology →
              </Link>
            </div>

            {Array.isArray(article.tags) && article.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-white/10 pt-5 text-xs text-white/55">
                <span className="text-white/40">Topics:</span>
                {article.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/article-museum?search=${encodeURIComponent(tag)}`}
                    className="transition hover:text-white"
                  >
                    <span className="text-white/30">#</span>
                    {tag.toLowerCase()}
                  </Link>
                ))}
              </div>
            )}

            {related?.comparisons && related.comparisons.length > 0 && (
              <div className="space-y-2.5 border-t border-white/10 pt-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
                  Head-to-Head Comparisons
                </p>
                <div className="flex flex-wrap gap-2">
                  {related.comparisons.map((comp) => (
                    <Link
                      key={comp.slug}
                      href={`/vs/${comp.slug}`}
                      className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-medium text-white/80 transition hover:border-white/35 hover:text-white"
                    >
                      {comp.tool_a} vs {comp.tool_b} →
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {related?.alternatives && related.alternatives.length > 0 && (
              <div className="space-y-2.5 border-t border-white/10 pt-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
                  Related SaaS Alternatives
                </p>
                <div className="flex flex-wrap gap-2">
                  {related.alternatives.map((alt) => (
                    <Link
                      key={alt.saas_slug}
                      href={`/alternatives/${alt.saas_slug}`}
                      className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-medium text-white/80 transition hover:border-white/35 hover:text-white"
                    >
                      {alt.saas_name} Alternatives →
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Official Sources (Flat Inline Links) */}
            <div className="space-y-2 border-t border-white/10 pt-5 text-xs">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
                References
              </p>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-white/70">
                <a
                  href={
                    isHttpUrl(officialUrl)
                      ? officialUrl
                      : `https://github.com/search?q=${encodeURIComponent(toolName)}&type=repositories`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline underline-offset-4 decoration-white/25 transition hover:text-white"
                >
                  <span>{isHttpUrl(officialUrl) ? `${toolName} Official Site / Repo` : `Find ${toolName} on GitHub`}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
                {related?.tool?.license && (
                  <a
                    href="https://spdx.org/licenses/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline underline-offset-4 decoration-white/25 transition hover:text-white"
                  >
                    <span>SPDX License: {formatLicense(related.tool.license)}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {article.hands_on_code && (
                  <a
                    href="https://docs.docker.com/compose/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline underline-offset-4 decoration-white/25 transition hover:text-white"
                  >
                    <span>Docker Compose Docs</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>

            {related?.moreArticles && related.moreArticles.length > 0 && (
              <div className="space-y-3 border-t border-white/10 pt-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
                  Continue Reading
                </p>
                <div className="divide-y divide-white/[0.08]">
                  {related.moreArticles.map((art) => (
                    <Link
                      key={art.slug}
                      href={`/article-museum/${art.slug}`}
                      className="group flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm transition"
                    >
                      <span className="font-medium text-white/85 transition group-hover:text-sky-300">
                        {art.title}
                      </span>
                      <span className="text-xs text-white/45">{art.tool_name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </footer>
        </article>

        {/* ── Slim Borderless Sticky Table of Contents Rail (Desktop Only) ── */}
        {sections.length > 1 && (
          <aside aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-24 space-y-5 border-l border-white/10 pl-5 text-xs">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
                On This Page
              </p>
              <nav className="space-y-2">
                {sections.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    className="block leading-snug text-white/60 transition hover:text-white"
                  >
                    {s.label}
                  </a>
                ))}
              </nav>

              {related?.tool && (
                <div className="space-y-2 border-t border-white/10 pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">
                    Tool Listing
                  </p>
                  <Link
                    href={`/tools/${related.tool.slug}`}
                    className="inline-flex w-full items-center justify-center rounded-lg bg-sky-400 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
                  >
                    View {related.tool.name} Specs →
                  </Link>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
