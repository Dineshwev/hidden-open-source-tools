import { getSiteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { dedupeToolRowsBySlug } from "@/lib/tool-records";
import { cleanSeoDescription, cleanSeoTitle, isValidSlug } from "@/lib/seo/metadata-text";
import { cleanToolMarkdownContent } from "@/lib/clean-tool-content";
import { buildToolStructuredData } from "@/lib/seo/toolStructuredData";
import { getReplacedSaaS } from "@/lib/saas-replacements-map";
import { isNonContainerizedTool } from "@/lib/docker-specs";
import { resolveCategorySlug } from "@/lib/categories";
import DockerQuickstart from "@/components/tools/DockerQuickstart";
import ToolDetailActions from "@/components/tools/ToolDetailActions";
import MaintainerBadgeCard from "@/components/tools/MaintainerBadgeCard";
import CommunitySelfHostCard from "@/components/tools/CommunitySelfHostCard";
import ToolHealthCard from "@/components/tools/ToolHealthCard";
import RepoPreviewCard from "@/components/tools/RepoPreviewCard";
import ArchitectureFlowchart from "@/components/tools/ArchitectureFlowchart";
import VpsSizingEstimator from "@/components/tools/VpsSizingEstimator";
import ScannableToolOverview from "@/components/tools/ScannableToolOverview";
import ToolStickySidebar from "@/components/tools/ToolStickySidebar";
import { marked } from "marked";
import { formatLicense } from "@/lib/utils/license";
import { getToolLogoSrc } from "@/lib/tool-visuals";
import { ExternalLink, Star, GitFork, Code2, Scale, Clock, ChevronDown, ArrowRight, CheckCircle2, XCircle, ThumbsUp, Ban } from "lucide-react";
import Breadcrumbs from "@/components/Breadcrumbs";

export const revalidate = 3600;
const siteUrl = getSiteUrl();

type ToolRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  url: string;
  github_stars?: number | null;
  github_forks?: number | null;
  language?: string | null;
  license?: string | null;
  ai_content?: string | null;
  structured_content_status?: string | null;
};

type GitHubStats = {
  stars: number;
  forks: number;
  language: string | null;
  license: string | null;
};

type ToolPageProps = {
  params: {
    slug: string;
  };
};

function normalizeTool(row: any): ToolRow {
  return {
    id: String(row?.id || ""),
    slug: String(row?.slug || ""),
    name: String(row?.name || row?.title || "Untitled tool"),
    description: String(row?.description || "No description available yet."),
    category: String(row?.category || "Developer Resource"),
    url: String(row?.url || row?.webpage_url || ""),
    github_stars: typeof row?.github_stars === "number" ? row.github_stars : (row?.github_stars ? Number(row.github_stars) : null),
    github_forks: typeof row?.github_forks === "number" ? row.github_forks : (row?.github_forks ? Number(row.github_forks) : null),
    language: row?.language ? String(row.language) : null,
    license: row?.license ? String(row.license) : null,
    ai_content: row?.ai_content || null,
    structured_content_status: row?.structured_content_status || null,
  };
}

function getDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function getFaviconUrl(url: string, logoUrl?: string | null) {
  return getToolLogoSrc(url, logoUrl) || "";
}

function cleanDescription(description: string) {
  return description
    .replace(/\(\[.*?\]\(.*?\)\)/g, "")
    .replace(/\(\[.*?\](?:,\s*\[.*?\])*\)/g, "")
    .replace(/\(https?:\/\/[^\)]+\)/g, "")
    .replace(/\(\)/g, "")
    .replace(/\s+/g, " ")
    .replace(/[\s,]+$/g, "")
    .trim();
}

/** Returns only the first complete sentence without chopping words mid-sentence. */
function firstSentence(description: string): string {
  const trimmed = description.trim();
  const match = trimmed.match(/^[^.!?]+[.!?]/);
  if (match && match[0].trim().length <= 240) {
    return match[0].trim();
  }
  if (trimmed.length <= 220) {
    return trimmed;
  }
  const sliced = trimmed.slice(0, 217);
  const lastSpace = sliced.lastIndexOf(" ");
  return `${(lastSpace > 120 ? sliced.slice(0, lastSpace) : sliced).trimEnd()}...`;
}

/** Extracts bullet points under matching Markdown headings (e.g. Pros/Cons) as a fallback for older tool rows. */
function extractSectionBullets(markdown: string | null | undefined, headingPattern: RegExp): string[] {
  if (!markdown) return [];
  const lines = markdown.split(/\r?\n/);
  let capturing = false;
  const items: string[] = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const headingMatch = line.match(/^#{2,4}\s+(.+)$/);
    if (headingMatch) {
      if (capturing && items.length > 0) break;
      capturing = headingPattern.test(headingMatch[1]);
      continue;
    }
    if (!capturing) continue;
    const bulletMatch = line.match(/^[-*+]\s+(.+)$/);
    if (bulletMatch) {
      const cleaned = bulletMatch[1]
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .trim();
      if (cleaned.length > 6) items.push(cleaned);
      if (items.length >= 6) break;
    }
  }
  return items;
}

function getSeoDescriptionSnippet(description: string) {
  const cleaned = cleanDescription(cleanToolMarkdownContent(description));
  return cleaned.length > 160 ? `${cleaned.slice(0, 157).trimEnd()}...` : cleaned;
}

function extractGithubUrl(description: string) {
  const match = description.match(
    /https:\/\/github\.com\/[a-zA-Z0-9\-_.]+\/[a-zA-Z0-9\-_.]+/
  );
  return match?.[0] || null;
}

function extractGithubOwnerRepo(githubUrl: string) {
  try {
    const parsedUrl = new URL(githubUrl);
    const [owner, repo] = parsedUrl.pathname.split("/").filter(Boolean);
    if (!owner || !repo) return null;
    return { owner, repo: repo.replace(/\.git$/i, "") };
  } catch {
    return null;
  }
}

async function fetchGithubStats(githubUrl: string): Promise<GitHubStats | null> {
  const repoRef = extractGithubOwnerRepo(githubUrl);
  if (!repoRef) return null;

  try {
    const response = await fetch(
      `https://api.github.com/repos/${repoRef.owner}/${repoRef.repo}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
          "X-GitHub-Api-Version": "2022-11-28",
          Accept: "application/vnd.github+json",
        },
        next: { revalidate },
      }
    );
    if (!response.ok) return null;

    const data = await response.json();
    const stars = Number(data?.stargazers_count || 0);
    if (stars <= 0) return null;

    return {
      stars,
      forks: Number(data?.forks_count || 0),
      language: data?.language ? String(data.language) : null,
      license: data?.license?.spdx_id ? String(data.license.spdx_id) : null,
    };
  } catch {
    return null;
  }
}

async function getToolBySlug(slug: string) {
  try {
    const supabase = getAdmin();
    const { data, error } = await supabase
      .from("open_source_tools")
      .select("*")
      .eq("slug", slug)
      .or("status.eq.approved,status.eq.APPROVED")
      .order("created_at", { ascending: true })
      .limit(20);

    if (!error && Array.isArray(data) && data.length > 0) {
      const [preferred] = dedupeToolRowsBySlug(data);
      if (preferred) return normalizeTool(preferred);
    }
    return null;
  } catch {
    return null;
  }
}

export async function generateStaticParams() {
  try {
    const supabase = getAdmin();
    const { data, error } = await supabase
      .from("open_source_tools")
      .select("slug")
      .not("slug", "is", null)
      .neq("slug", "")
      .or("status.eq.approved,status.eq.APPROVED");

    if (error || !Array.isArray(data)) return [];
    return [...new Set(data
      .map((row) => String(row?.slug || "").trim())
      .filter(Boolean))]
      .map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const tool = await getToolBySlug(params.slug);
  if (!tool) return {};

  const cleanCat = tool.category && !["other", "Developer Resource"].includes(tool.category)
    ? tool.category
    : "Developer";

  let saasTarget: string | null = getReplacedSaaS(params.slug)?.saas || null;
  if (!saasTarget) {
    try {
      const supabase = getAdmin();
      const { data: altRows } = await supabase
        .from("alternatives")
        .select("saas_name, content")
        .or("status.eq.approved,status.eq.published");

      const matched = (altRows ?? []).find((alt: any) => {
        const list = alt?.content?.alternatives;
        if (!Array.isArray(list)) return false;
        return list.some(
          (item: any) =>
            String(item?.slug || "").toLowerCase() === params.slug.toLowerCase() ||
            String(item?.name || "").toLowerCase() === tool.name.toLowerCase()
        );
      });
      if (matched?.saas_name) {
        saasTarget = String(matched.saas_name);
      }
    } catch {
      // Non-blocking fallback
    }
  }

  const rawTitle = saasTarget
    ? `${tool.name}: Open-Source ${saasTarget} Alternative`
    : `${tool.name}: Open-Source ${cleanCat} Tool`;
  const compactTitle = saasTarget
    ? `${tool.name}: ${saasTarget} Alternative (2026)`
    : `${tool.name} (2026): Open-Source Tool`;
  const title =
    rawTitle.length <= 43
      ? cleanSeoTitle(rawTitle)
      : compactTitle.length <= 43
      ? cleanSeoTitle(compactTitle)
      : cleanSeoTitle(rawTitle, 43);

  const starBadge =
    tool.github_stars && tool.github_stars > 0
      ? `★ ${tool.github_stars >= 1000 ? `${(tool.github_stars / 1000).toFixed(1)}k` : tool.github_stars} GitHub Stars`
      : null;
  const licenseBadge = tool.license ? `${formatLicense(tool.license)} License` : null;
  const proofPrefix = [starBadge, licenseBadge].filter(Boolean).join(" · ");

  const rawSnippet = cleanDescription(cleanToolMarkdownContent(tool.description));
  const basePitch = saasTarget
    ? `Self-host ${tool.name} as a free open-source alternative to ${saasTarget}. ${rawSnippet}`
    : `${rawSnippet} Compare Docker Compose setup, VPS RAM requirements, pros, cons, and alternatives.`;
  const fullDesc = proofPrefix ? `${proofPrefix} — ${basePitch}` : basePitch;
  const truncatedDesc =
    fullDesc.length > 158 ? `${fullDesc.slice(0, 155).trimEnd()}...` : fullDesc;
  const description = cleanSeoDescription(truncatedDesc);
  const canonicalUrl = `${siteUrl}/tools/${tool.slug}`;
  const hasSubstantiveContent =
    tool.structured_content_status === "success" ||
    Boolean(tool.ai_content && tool.ai_content.length > 100) ||
    tool.description.length > 60;
  const ogImageUrl = `${siteUrl}/api/og?title=${encodeURIComponent(tool.name)}&subtitle=${encodeURIComponent(description.slice(0, 100))}&badge=${encodeURIComponent(saasTarget ? `Replaces ${saasTarget}` : "VERIFIED OPEN SOURCE")}&category=${encodeURIComponent(cleanCat)}`;

  return {
    title,
    description,
    ...(!hasSubstantiveContent ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${tool.name} – The Cloud Rain`,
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

export default async function ToolSlugPage({ params }: ToolPageProps) {
  const supabaseAdmin = getAdmin();

  const tool = await getToolBySlug(params.slug);
  if (!tool) notFound();

  // Fetch extra columns written by generate / refresh scripts
  const { data: rawRows } = await supabaseAdmin
    .from("open_source_tools")
    .select(
      "id, slug, logo_url, created_at, license, github_last_commit, github_checked_at, github_archived, deployment_info, pros, cons, best_for, not_for, key_features, integrations, pricing_info"
    )
    .eq("slug", params.slug)
    .or("status.eq.approved,status.eq.APPROVED")
    .order("created_at", { ascending: true })
    .limit(20);
  const [rawRow] = dedupeToolRowsBySlug(rawRows ?? []);

  const dbLicense: string | null = rawRow?.license != null ? String(rawRow.license) : null;
  const dbLastCommit: string | null = rawRow?.github_last_commit != null ? String(rawRow.github_last_commit) : null;
  const dbCheckedAt: string | null = rawRow?.github_checked_at != null ? String(rawRow.github_checked_at) : null;
  const isArchived: boolean = rawRow?.github_archived === true;

  const toStringList = (val: unknown): string[] =>
    Array.isArray(val)
      ? val.map((item) => String(item || "").trim()).filter(Boolean)
      : [];

  const rawProsList = toStringList(rawRow?.pros);
  const rawConsList = toStringList(rawRow?.cons);
  const rawBestForList = toStringList(rawRow?.best_for);
  const prosList =
    rawProsList.length > 0
      ? rawProsList
      : extractSectionBullets(tool.ai_content, /\b(pros|strengths|advantages|why choose)\b/i);
  const consList =
    rawConsList.length > 0
      ? rawConsList
      : extractSectionBullets(tool.ai_content, /\b(cons|limitations|trade-?offs|drawbacks)\b/i);
  const bestForList =
    rawBestForList.length > 0
      ? rawBestForList
      : extractSectionBullets(tool.ai_content, /\b(best for|ideal for|use cases)\b/i);
  const notForList = toStringList(rawRow?.not_for);
  const keyFeaturesList = toStringList(rawRow?.key_features);
  const integrationsList = toStringList(rawRow?.integrations);
  const pricingInfo: string | null =
    rawRow?.pricing_info && String(rawRow.pricing_info).trim()
      ? String(rawRow.pricing_info).trim()
      : null;

  // Deployment metadata
  const deploymentInfo = rawRow?.deployment_info as {
    docker?: boolean | null;
    docker_compose?: boolean | null;
    self_hosted?: boolean | null;
  } | null;
  const nonContainerTool = isNonContainerizedTool(
    tool.slug,
    tool.description,
    tool.category
  );
  const isSelfHostable =
    !nonContainerTool &&
    Boolean(
      deploymentInfo?.self_hosted ||
        deploymentInfo?.docker ||
        deploymentInfo?.docker_compose ||
        tool.category.toLowerCase().includes("self-host") ||
        tool.description.toLowerCase().includes("docker") ||
        tool.description.toLowerCase().includes("self-host")
    );
  const categorySlug = resolveCategorySlug(tool.category);
  const mappedSaasReplacement = getReplacedSaaS(tool.slug);

  // Related vs comparisons (find any comparisons involving this tool)
  const cleanToolName = tool.name.replace(/community edition|server|ce/gi, "").trim();
  const baseSlug = tool.slug.replace(/-community-edition|-server/gi, "").trim();
  const slugNoHyphens = baseSlug.replace(/-/g, "");

  const { data: rawRelatedVs } = await supabaseAdmin
    .from("comparisons")
    .select("slug, tool_a, tool_b")
    .or(
      `slug.ilike.%${baseSlug}%,slug.ilike.%${slugNoHyphens}%,tool_a.ilike.%${cleanToolName}%,tool_b.ilike.%${cleanToolName}%`
    )
    .eq("status", "published")
    .limit(10);

  type RelatedComparison = {
    slug: string;
    tool_a: string;
    tool_b: string;
  };

  const relatedVs: RelatedComparison[] = (rawRelatedVs ?? [])
    .filter((comp: any) => {
      if (!isValidSlug(comp?.slug)) return false;
      const slug = String(comp.slug).toLowerCase();
      const a = String(comp?.tool_a || "").toLowerCase();
      const b = String(comp?.tool_b || "").toLowerCase();
      const targetSlug = baseSlug.toLowerCase();
      const targetSlugNoHyphens = slugNoHyphens.toLowerCase();
      const targetName = cleanToolName.toLowerCase();

      return (
        slug.includes(targetSlug) ||
        slug.includes(targetSlugNoHyphens) ||
        a.includes(targetName) ||
        b.includes(targetName)
      );
    })
    .map((comp: any) => ({
      slug: String(comp?.slug || ""),
      tool_a: String(comp?.tool_a || ""),
      tool_b: String(comp?.tool_b || ""),
    }))
    .slice(0, 6);

  // Alternatives pages (find which commercial SaaS this tool replaces)
  const { data: allAlts } = await supabaseAdmin
    .from("alternatives")
    .select("saas_slug, saas_name, content")
    .or("status.eq.approved,status.eq.published");

  const matchingAlternatives = (allAlts ?? [])
    .filter((alt: any) => {
      if (!isValidSlug(alt?.saas_slug)) return false;
      const list = alt?.content?.alternatives;
      if (!Array.isArray(list)) return false;
      return list.some(
        (item: any) =>
          String(item?.slug || "").toLowerCase() === params.slug.toLowerCase() ||
          String(item?.name || "").toLowerCase() === tool.name.toLowerCase()
      );
    })
    .map((alt: any) => ({
      saas_slug: String(alt.saas_slug),
      saas_name: String(alt.saas_name),
    }))
    .slice(0, 3);

  // Check if this tool is featured in an Article Museum deep dive
  const { data: featuredArticle } = await supabaseAdmin
    .from("articles")
    .select("slug, title, mystery_intro, read_time")
    .or(`tool_name.ilike.%${tool.name}%,slug.ilike.%${params.slug}%`)
    .eq("is_published", true)
    .limit(1)
    .maybeSingle();

  // Same-category open-source alternatives
  const { data: categoryToolsCandidates } = await supabaseAdmin
    .from("open_source_tools")
    .select("slug, name, description, url, github_stars")
    .eq("category", tool.category)
    .eq("structured_content_status", "success")
    .or("status.eq.approved,status.eq.APPROVED")
    .ilike("url", "%github.com%")
    .neq("slug", tool.slug)
    .order("github_stars", { ascending: false, nullsFirst: false })
    .limit(8);

  // Extract current tool's GitHub owner to detect same-vendor products
  const currentGithubOwner = (() => {
    const url = tool.url?.includes("github.com") ? tool.url : null;
    if (!url) return null;
    try {
      const parts = new URL(url).pathname.split("/").filter(Boolean);
      return parts[0]?.toLowerCase() ?? null;
    } catch {
      return null;
    }
  })();

  const categoryTools = (categoryToolsCandidates ?? [])
    .filter((ct) => {
      if (!isValidSlug(ct?.slug)) return false;
      if (!currentGithubOwner) return true;
      try {
        const parts = new URL(String(ct.url ?? "")).pathname.split("/").filter(Boolean);
        const owner = parts[0]?.toLowerCase() ?? "";
        return owner !== currentGithubOwner;
      } catch {
        return true;
      }
    })
    .slice(0, 4);

  const faviconUrl = getFaviconUrl(tool.url, rawRow?.logo_url ? String(rawRow.logo_url) : null);
  const cleanedDescription = cleanDescription(cleanToolMarkdownContent(tool.description));
  const heroTagline = firstSentence(cleanedDescription);
  const hasStructuredCards =
    prosList.length > 0 ||
    consList.length > 0 ||
    bestForList.length > 0 ||
    notForList.length > 0 ||
    keyFeaturesList.length > 0;
  const cleanedAiContent = tool.ai_content
    ? cleanToolMarkdownContent(tool.ai_content, {
        stripStructuredDuplicates: hasStructuredCards,
        toolName: tool.name,
      })
    : null;
  const renderedAiHtml =
    cleanedAiContent && cleanedAiContent.trim().length > 0
      ? (marked(cleanedAiContent, { async: false, breaks: true }) as string)
      : null;
  const isLongOverview = Boolean(cleanedAiContent && cleanedAiContent.length > 650);

  const githubUrl =
    (tool.url?.includes("github.com") ? tool.url : null) ??
    extractGithubUrl(tool.description) ??
    (tool.ai_content ? extractGithubUrl(tool.ai_content) : null);
  const githubRepoRef = githubUrl ? extractGithubOwnerRepo(githubUrl) : null;
  const githubStats = githubUrl ? await fetchGithubStats(githubUrl) : null;
  const hasDockerSupport = Boolean(
    deploymentInfo?.docker ||
    deploymentInfo?.docker_compose ||
    tool.description.toLowerCase().includes("docker")
  );

  const starsCount = (githubStats?.stars && githubStats.stars > 0)
    ? githubStats.stars
    : (tool.github_stars && tool.github_stars > 0 ? tool.github_stars : null);
  const forksCount = (githubStats?.forks && githubStats.forks > 0)
    ? githubStats.forks
    : (tool.github_forks && tool.github_forks > 0 ? tool.github_forks : null);
  const displayLanguage = githubStats?.language ?? tool.language;
  const displayLicense = githubStats?.license ?? dbLicense ?? tool.license;

  function fmtMonthYear(iso: string | null): string | null {
    if (!iso) return null;
    try {
      return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });
    } catch {
      return null;
    }
  }

  const lastCommitLabel = fmtMonthYear(dbLastCommit);
  const checkedAtLabel = fmtMonthYear(dbCheckedAt);

  const primarySaas = matchingAlternatives[0]?.saas_name || null;
  const licenseLabel = displayLicense ? formatLicense(displayLicense) : null;
  const toolCategory = tool.category || "developer software";

  const toolFaqs: Array<{ q: string; a: string }> = [
    {
      q: `Is ${tool.name} free and open source?`,
      a: `Yes, ${tool.name} is free, open-source software${licenseLabel ? ` distributed under the ${licenseLabel} license` : ""}. Anyone can inspect, audit, or contribute to its public codebase.`,
    },
  ];

  if (isSelfHostable) {
    toolFaqs.push({
      q: `Can I self-host ${tool.name}?`,
      a: `Yes, ${tool.name} is designed for self-hosting on private clouds, VPS, or on-premise hardware. You can deploy it using Docker or containers to maintain complete control over your data.`,
    });
  }

  if (primarySaas) {
    toolFaqs.push({
      q: `What proprietary SaaS does ${tool.name} replace?`,
      a: `${tool.name} provides a transparent, self-hosted open-source alternative to commercial platforms like ${primarySaas}, preventing vendor lock-in and eliminating per-seat subscription costs.`,
    });
  } else {
    toolFaqs.push({
      q: `What are the best open-source alternatives to ${tool.name}?`,
      a: `Explore top alternatives in the ${toolCategory} category on The Cloud Rain, where projects are verified for active maintenance, license integrity, and developer usability.`,
    });
  }

  toolFaqs.push({
    q: `How is ${tool.name} verified on The Cloud Rain?`,
    a: `Our curation pipeline verifies ${tool.name} for license authenticity, repository commit cadence, and deployment viability according to our transparent audit methodology.`,
  });

  const structuredData = buildToolStructuredData(
    {
      name: tool.name,
      slug: tool.slug,
      category: tool.category,
      description: cleanedDescription,
      url: tool.url,
      stars: starsCount ?? undefined,
      license: displayLicense,
    },
    siteUrl,
    faviconUrl,
    toolFaqs
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-2 py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Breadcrumbs */}
      <Breadcrumbs items={[
        { label: "Home", href: "/" },
        { label: "Explore Tools", href: "/free-tools" },
        { label: tool.name },
      ]} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_310px]">
        <div className="min-w-0 space-y-8">
      {/* ── Hero Section with Instant Action CTAs ── */}
      <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8 backdrop-blur-md">
        <div className="flex flex-col gap-6">
          {/* Top Row: Logo, Badges, Title & Tagline (Full Width) */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5 p-3">
              {faviconUrl ? (
                <Image
                  src={faviconUrl}
                  alt={`${tool.name} logo`}
                  width={64}
                  height={64}
                  className="h-16 w-16 rounded-xl object-contain"
                  unoptimized
                />
              ) : (
                <span className="font-display text-3xl font-bold text-white">
                  {tool.name[0]?.toUpperCase() || "?"}
                </span>
              )}
            </div>

            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={categorySlug ? `/categories/${categorySlug}` : "/free-tools"}
                  className="inline-flex rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-200 transition hover:border-cyan-400/60 hover:bg-cyan-400/20 hover:text-white"
                  title={`Browse all ${tool.category} tools`}
                >
                  {tool.category}
                </Link>
                {mappedSaasReplacement && (
                  <Link
                    href={`/alternatives/${mappedSaasReplacement.slug}`}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300 transition hover:border-emerald-400/60 hover:bg-emerald-400/20 hover:text-white"
                    title={`View all open-source alternatives to ${mappedSaasReplacement.saas}`}
                  >
                    <span className="text-white/60 font-normal">Replaces:</span>
                    <span>{mappedSaasReplacement.saas}</span>
                  </Link>
                )}
                {starsCount != null && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-300/30 text-amber-300" />
                    <span>{starsCount.toLocaleString("en-US")} stars</span>
                  </span>
                )}
                {forksCount != null && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs text-white/75">
                    <GitFork className="h-3 w-3 text-white/50" />
                    <span>{forksCount.toLocaleString("en-US")} forks</span>
                  </span>
                )}
                {displayLanguage && (
                  <Link
                    href={`/free-tools?language=${encodeURIComponent(displayLanguage)}`}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs text-white/80 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-200"
                    title={`Explore open-source tools written in ${displayLanguage}`}
                  >
                    <Code2 className="h-3 w-3 text-cyan-300" />
                    <span>{displayLanguage}</span>
                  </Link>
                )}
                {displayLicense && (
                  <Link
                    href={`/free-tools?license=${encodeURIComponent(displayLicense)}`}
                    className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs text-white/70 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-200"
                    title={`Explore open-source tools under the ${formatLicense(displayLicense)} license`}
                  >
                    <Scale className="h-3 w-3 text-white/50" />
                    <span>{formatLicense(displayLicense)}</span>
                  </Link>
                )}
                {lastCommitLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs text-white/65">
                    <Clock className="h-3 w-3 text-white/50" />
                    <span>Commit: {lastCommitLabel}</span>
                  </span>
                )}
                {checkedAtLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-2.5 py-0.5 text-xs text-emerald-300/85">
                    <span>✓ Verified {checkedAtLabel}</span>
                  </span>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
                {tool.name}
              </h1>

              <p className="text-sm sm:text-base leading-relaxed text-white/70 max-w-3xl">
                {heroTagline}
              </p>
            </div>
          </div>

          {/* Primary Action Buttons (Full Width Flex-Wrap Strip) */}
          <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-white/10">
            <a
              href={tool.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-300 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 shadow-md shadow-cyan-500/10"
            >
              <span>Visit Website</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/10"
              >
                <span>GitHub</span>
                <ExternalLink className="h-3.5 w-3.5 text-white/60" />
              </a>
            )}

            {isSelfHostable && (
              <a
                href="#docker-quickstart"
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-2.5 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/20 hover:text-white"
              >
                <span>🐳 Docker Quickstart</span>
              </a>
            )}

            <ToolDetailActions
              toolName={tool.name}
              slug={tool.slug}
              canonicalUrl={`${siteUrl}/tools/${tool.slug}`}
            />
          </div>

          {/* Quick Jump Anchor Navigation Bar */}
          <nav
            aria-label="Tool page sections"
            className="flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3.5 text-xs"
          >
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-white/40">
              Jump to:
            </span>
            {(prosList.length > 0 || consList.length > 0 || bestForList.length > 0) && (
              <a
                href="#verdict-pros-cons"
                className="rounded-lg border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 font-medium text-emerald-200 transition hover:border-emerald-400/45 hover:text-white"
              >
                ✓ Verdict &amp; Pros/Cons
              </a>
            )}
            <a
              href="#tool-overview"
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-white/75 transition hover:border-cyan-400/40 hover:text-cyan-200"
            >
              📖 Deep-Dive Overview
            </a>
            {isSelfHostable && (
              <>
                <a
                  href="#docker-quickstart"
                  className="rounded-lg border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-1 font-medium text-cyan-200 transition hover:border-cyan-400/45 hover:text-white"
                >
                  🐳 Docker Compose
                </a>
                <a
                  href="#vps-sizing"
                  className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-white/75 transition hover:border-cyan-400/40 hover:text-cyan-200"
                >
                  🖥️ VPS RAM Sizing
                </a>
              </>
            )}
            <a
              href="#health-audit"
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-white/75 transition hover:border-cyan-400/40 hover:text-cyan-200"
            >
              🛡️ Health Score
            </a>
            {(relatedVs.length > 0 || matchingAlternatives.length > 0) && (
              <a
                href="#tool-comparisons"
                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-white/75 transition hover:border-cyan-400/40 hover:text-cyan-200"
              >
                ⚡ Comparisons &amp; Alternatives
              </a>
            )}
            <a
              href="#tool-faq"
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-white/75 transition hover:border-cyan-400/40 hover:text-cyan-200"
            >
              ❓ FAQ
            </a>
          </nav>

          {/* Inline "Compare {Tool} With..." Quick-Switch Bar (Keeps users exploring 3-5 pages/session) */}
          {(relatedVs.length > 0 || categoryTools.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 border-t border-white/5 pt-3 text-xs">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-cyan-300/80">
                ⚡ Compare {tool.name} with:
              </span>
              {relatedVs.slice(0, 4).map((vs) => {
                const otherTool =
                  vs.tool_a.toLowerCase().includes(cleanToolName.toLowerCase())
                    ? vs.tool_b
                    : vs.tool_a;
                return (
                  <Link
                    key={vs.slug}
                    href={`/vs/${vs.slug}`}
                    className="inline-flex items-center gap-1 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-0.5 font-medium text-cyan-200 transition hover:border-cyan-400/50 hover:bg-cyan-400/20 hover:text-white"
                  >
                    <span>vs {otherTool}</span>
                    <span className="text-[10px] text-cyan-300">→</span>
                  </Link>
                );
              })}
              {categoryTools.slice(0, Math.max(0, 4 - relatedVs.length)).map((ct: any) => (
                <Link
                  key={ct.slug}
                  href={`/tools/${ct.slug}`}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-white/75 transition hover:border-white/25 hover:text-white"
                >
                  <span>{ct.name}</span>
                  <span className="text-[10px] text-white/40">→</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Quick Alternatives & Comparison Action Strip ── */}
      {(matchingAlternatives.length > 0 || relatedVs.length > 0) && (
        <section
          aria-label={`${tool.name} alternatives and comparisons`}
          className="rounded-2xl border border-cyan-400/20 bg-gradient-to-r from-cyan-950/30 via-cyan-900/15 to-slate-900/30 p-3.5 sm:p-4 backdrop-blur-sm"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            {matchingAlternatives.map((alt) => (
              <Link
                key={alt.saas_slug}
                href={`/alternatives/${alt.saas_slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/25 hover:text-white"
              >
                <span>All {alt.saas_name} Alternatives</span>
                <span aria-hidden="true">→</span>
              </Link>
            ))}

            {relatedVs.length > 0 && (
              <Link
                href={`/vs/${relatedVs[0].slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/10"
              >
                <span>Compare: {relatedVs[0].tool_a} vs {relatedVs[0].tool_b}</span>
                <span aria-hidden="true">→</span>
              </Link>
            )}
          </div>
        </section>
      )}

      {/* ── Structured Pros & Cons + Best For / Skip If Cards (Immediately Above the Fold) ── */}
      {(prosList.length > 0 || consList.length > 0) && (
        <section id="verdict-pros-cons" className="scroll-mt-24 grid grid-cols-1 gap-4 md:grid-cols-2">
          {prosList.length > 0 && (
            <div className="rounded-3xl border border-emerald-500/20 bg-emerald-950/15 p-6">
              <div className="flex items-center gap-2 text-emerald-300">
                <ThumbsUp className="h-4 w-4" />
                <h2 className="font-display text-lg font-bold text-white">
                  Key Strengths (Pros)
                </h2>
              </div>
              <ul className="mt-4 space-y-2.5">
                {prosList.slice(0, 6).map((pro, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-200">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {consList.length > 0 && (
            <div className="rounded-3xl border border-amber-500/20 bg-amber-950/15 p-6">
              <div className="flex items-center gap-2 text-amber-300">
                <Ban className="h-4 w-4" />
                <h2 className="font-display text-lg font-bold text-white">
                  Limitations &amp; Trade-Offs (Cons)
                </h2>
              </div>
              <ul className="mt-4 space-y-2.5">
                {consList.slice(0, 6).map((con, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-200">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {(bestForList.length > 0 || notForList.length > 0) && (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bestForList.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
                Choose {tool.name} If
              </p>
              <ul className="mt-3 space-y-2 text-sm text-white/80">
                {bestForList.slice(0, 4).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1 text-cyan-400">→</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {notForList.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/45">
                Skip {tool.name} If
              </p>
              <ul className="mt-3 space-y-2 text-sm text-white/70">
                {notForList.slice(0, 4).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1 text-slate-500">✕</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* ── Visual Repository / Project Preview Card (Above Overview) ── */}
      {githubRepoRef && githubUrl && (
        <section className="overflow-hidden rounded-3xl border border-white/10 bg-black/40">
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group block"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://opengraph.githubassets.com/1/${githubRepoRef.owner}/${githubRepoRef.repo}`}
              alt={`${tool.name} GitHub repository preview`}
              width={1280}
              height={640}
              loading="lazy"
              className="h-auto w-full object-cover transition duration-300 group-hover:scale-[1.01]"
            />
          </a>
        </section>
      )}

      {/* ── Scannable Summary, Key Features, Integrations & Collapsible Long Deep-Dive ── */}
      <ScannableToolOverview
        toolName={tool.name}
        description={cleanedDescription}
        heroTagline={heroTagline}
        renderedHtml={renderedAiHtml}
        isLongOverview={isLongOverview}
        keyFeatures={keyFeaturesList}
        integrations={integrationsList}
        pricingInfo={pricingInfo}
      />

      {/* ── 1-Click Docker / Self-Hosting Quickstart (or CLI / Package Install for non-Docker tools) ── */}
      {isSelfHostable ? (
        <div id="docker-quickstart" className="scroll-mt-24">
          <DockerQuickstart
            toolName={tool.name}
            slug={tool.slug}
            repoOwner={currentGithubOwner}
            githubUrl={githubUrl}
          />
        </div>
      ) : (
        githubUrl && (
          <section
            id="quick-install"
            className="scroll-mt-24 rounded-3xl border border-cyan-400/20 bg-white/[0.02] p-6 sm:p-8 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300/85">
                  Local / CLI Quickstart
                </p>
                <h2 className="mt-1 font-display text-xl font-bold text-white">
                  Install {tool.name} Locally
                </h2>
              </div>
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white/80 hover:border-cyan-400/40 hover:text-cyan-200 transition"
              >
                <span>View Install Docs on GitHub</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-black/50 p-4 font-mono text-xs text-cyan-200">
              <code>
                {(() => {
                  const lang = (displayLanguage || "").toLowerCase();
                  const pkg = (githubRepoRef?.repo || tool.slug).toLowerCase();
                  if (lang === "python") return `pip install ${pkg}\n# Or clone from source:\ngit clone ${githubUrl}.git`;
                  if (lang === "javascript" || lang === "typescript") return `npx ${pkg}\n# Or install globally:\nnpm install -g ${pkg}`;
                  if (lang === "rust") return `cargo install ${pkg}\n# Or clone from source:\ngit clone ${githubUrl}.git`;
                  if (lang === "go" && githubRepoRef) return `go install github.com/${githubRepoRef.owner}/${githubRepoRef.repo}@latest`;
                  return `git clone ${githubUrl}.git\ncd ${pkg}`;
                })()}
              </code>
            </pre>
          </section>
        )
      )}

      {/* ── Animated Self-Hosting Architecture Flowchart & VPS Hardware Estimator ── */}
      {isSelfHostable && (
        <div id="vps-sizing" className="scroll-mt-24 space-y-8">
          <VpsSizingEstimator
            toolName={tool.name}
            slug={tool.slug}
            language={displayLanguage}
            saasSlug={matchingAlternatives[0]?.saas_slug || null}
          />
          <ArchitectureFlowchart
            toolName={tool.name}
            slug={tool.slug}
            language={displayLanguage}
            category={tool.category}
            repoOwner={currentGithubOwner}
          />
        </div>
      )}

      {/* ── At-a-Glance Open-Source Health & Readiness Score ── */}
      <div id="health-audit" className="scroll-mt-24 space-y-4">
        <ToolHealthCard
          toolName={tool.name}
          stars={starsCount}
          forks={forksCount}
          license={displayLicense ?? null}
          lastCommitIso={dbLastCommit}
          isSelfHostable={isSelfHostable}
          hasDocker={hasDockerSupport}
          isArchived={isArchived}
        />

        {/* ── Collapsible GitHub Repository Social Preview ── */}
        {githubRepoRef && githubUrl && (
          <RepoPreviewCard
            toolName={tool.name}
            owner={githubRepoRef.owner}
            repo={githubRepoRef.repo}
            githubUrl={githubUrl}
          />
        )}
      </div>

      {/* ── Featured Editorial Museum Article (if published) ── */}
      {featuredArticle && (
        <section className="rounded-3xl border border-purple-500/30 bg-gradient-to-r from-purple-950/40 via-purple-900/20 to-slate-900/40 p-6 sm:p-8 backdrop-blur-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-purple-300/80 font-semibold">The Article Museum</p>
              <h2 className="mt-1 font-display text-xl font-bold text-white">{String(featuredArticle.title)}</h2>
              <p className="mt-2 text-xs sm:text-sm text-white/70 max-w-2xl line-clamp-2">
                {String(featuredArticle.mystery_intro || "")}
              </p>
            </div>
            <Link
              href={`/article-museum/${featuredArticle.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/30 bg-purple-400/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-purple-200 hover:bg-purple-400/20 hover:text-white transition sm:shrink-0"
            >
              <span>Read Museum Deep Dive</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      )}

      {/* ── Bottom Action Strip ── */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div>
          <h3 className="font-display text-base font-semibold text-white">
            Ready to explore {tool.name}?
          </h3>
          <p className="text-xs text-white/50">Visit their official site or check their code repository.</p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={tool.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-300 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
          >
            <span>Visit {tool.name}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/10"
            >
              <span>View Code</span>
              <ExternalLink className="h-3.5 w-3.5 text-white/60" />
            </a>
          )}

          <ToolDetailActions
            toolName={tool.name}
            slug={tool.slug}
            canonicalUrl={`${siteUrl}/tools/${tool.slug}`}
          />
        </div>
      </section>

      {/* ── Community Self-Hosting Upvote & Deployment Notes (UGC) ── */}
      <CommunitySelfHostCard toolName={tool.name} slug={tool.slug} />

      {/* ── Maintainer Badge / Embed in README ── */}
      <MaintainerBadgeCard
        toolName={tool.name}
        slug={tool.slug}
        siteUrl={siteUrl}
        replacesSaaS={matchingAlternatives[0]?.saas_name || null}
      />

      {/* ── Comparisons ── */}
      {relatedVs && relatedVs.length > 0 && (
        <section id="tool-comparisons" className="scroll-mt-24 rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-cyan-300/80 font-semibold">Head-to-Head Benchmarks</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">How {tool.name} Compares</h2>
            </div>
            <Link
              href="/vs"
              className="text-xs text-white/50 transition hover:text-cyan-300 flex items-center gap-1 sm:self-end"
            >
              All Comparisons <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {relatedVs.map((vs: any) => {
              const otherSide =
                vs.tool_a.toLowerCase().includes(cleanToolName.toLowerCase())
                  ? vs.tool_b
                  : vs.tool_a;

              return (
                <Link
                  key={vs.slug}
                  href={`/vs/${vs.slug}`}
                  className="group relative flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-cyan-400/40 hover:bg-white/[0.05] shadow-lg shadow-black/20"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[11px] font-semibold text-cyan-200 uppercase tracking-wider">
                        VS Comparison
                      </span>
                      <ArrowRight className="h-4 w-4 text-white/30 group-hover:text-cyan-300 group-hover:translate-x-0.5 transition" />
                    </div>

                    <h3 className="font-display text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                      {vs.tool_a} <span className="text-cyan-400 font-normal">vs</span> {vs.tool_b}
                    </h3>
                    <p className="mt-1.5 text-xs text-white/50 leading-relaxed">
                      Detailed breakdown of features, architecture, self-hosting difficulty, and clear verdict.
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                    <span className="text-white/40">Compare against:</span>
                    <span className="text-cyan-200 font-semibold">{otherSide} →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── SaaS Alternatives ── */}
      {matchingAlternatives.length > 0 && (
        <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8">
          <p className="text-xs uppercase tracking-[0.24em] text-cyan-300/80 font-semibold">SaaS Replacement</p>
          <h2 className="mt-1 font-display text-xl font-bold text-white">Commercial Software Replaced by {tool.name}</h2>
          <p className="mt-2 text-xs text-white/60">
            {tool.name} serves as a verified open-source, self-hosted replacement for the following proprietary platforms:
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {matchingAlternatives.map((alt) => (
              <Link
                key={alt.saas_slug}
                href={`/alternatives/${alt.saas_slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-2 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-400/20 hover:text-white"
              >
                <span>Browse all {alt.saas_name} Alternatives</span>
                <span aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Same-Category Open-Source Alternatives ── */}
      {categoryTools.length >= 2 && (
        <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8">
          <p className="text-xs uppercase tracking-[0.24em] text-white/40">Similar Tools</p>
          <h2 className="mt-1 font-display text-xl font-bold text-white">Other Open-Source {tool.category} Tools</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {categoryTools.map((ct: any) => {
              const ctDesc = cleanDescription(String(ct.description || ""));
              return (
                <Link
                  key={ct.slug}
                  href={`/tools/${ct.slug}`}
                  className="group rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition hover:border-cyan-400/30 hover:bg-white/[0.05]"
                >
                  <p className="font-semibold text-white group-hover:text-cyan-300 transition-colors">{ct.name}</p>
                  <p className="mt-1 text-xs leading-5 text-white/55 line-clamp-2">
                    {firstSentence(ctDesc)}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Frequently Asked Questions (FAQPage) ── */}
      {toolFaqs.length > 0 && (
        <section id="tool-faq" className="scroll-mt-24 rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8">
          <p className="text-xs uppercase tracking-[0.24em] text-white/40">Knowledge Base</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">Frequently Asked Questions</h2>
          <div className="mt-6 space-y-3">
            {toolFaqs.map((faq, i) => (
              <details
                key={i}
                className="group rounded-2xl border border-white/10 bg-white/[0.02] p-4 transition-colors open:border-cyan-400/30 open:bg-white/[0.04]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-white transition hover:text-cyan-200">
                  <span className="text-sm sm:text-base font-semibold">{faq.q}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-white/40 transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-xs sm:text-sm leading-relaxed text-white/70">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}
        </div>

        {/* Sticky Right Sidebar (OpenAlternative-style Specs, VPS Slot, TOC & Sponsor Card) */}
        <ToolStickySidebar
          toolName={tool.name}
          slug={tool.slug}
          url={tool.url}
          githubUrl={githubUrl}
          category={tool.category}
          categorySlug={categorySlug}
          stars={starsCount}
          forks={forksCount}
          language={displayLanguage}
          licenseFormatted={displayLicense ? formatLicense(displayLicense) : null}
          lastCommitLabel={lastCommitLabel}
          checkedAtLabel={checkedAtLabel}
          isSelfHostable={isSelfHostable}
          replacedSaas={
            mappedSaasReplacement ||
            (matchingAlternatives[0]
              ? {
                  saas: matchingAlternatives[0].saas_name,
                  slug: matchingAlternatives[0].saas_slug,
                }
              : null)
          }
          hasProsCons={
            prosList.length > 0 || consList.length > 0 || bestForList.length > 0
          }
          hasComparisons={
            relatedVs.length > 0 || matchingAlternatives.length > 0
          }
        />
      </div>
    </div>
  );
}
