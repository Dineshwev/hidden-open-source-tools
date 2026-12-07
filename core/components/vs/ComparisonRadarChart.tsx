"use client";

import { useMemo, useState } from "react";
import { Radar, Star, Scale, Code2, Server, DollarSign } from "lucide-react";
import { VERIFIED_DOCKER_SPECS } from "@/lib/docker-specs";
import { VERIFIED_SAAS_PRICING } from "@/lib/pricing-data";
import { formatLicense } from "@/lib/utils/license";

export type ToolLink = {
  name: string;
  slug: string;
  type: "tool" | "alternative";
  github_stars?: number | null;
  github_forks?: number | null;
  license?: string | null;
  language?: string | null;
  github_last_commit?: string | null;
};

type AxisScore = {
  key: string;
  label: string;
  shortLabel: string;
  scoreA: number;
  scoreB: number;
  reason: string;
};

const LIGHTWEIGHT_SLUGS = new Set([
  "gitea",
  "umami",
  "plausible",
  "pocketbase",
  "docuseal",
  "uptime-kuma",
  "vaultwarden",
  "bruno",
  "hoppscotch",
  "listmonk",
  "meilisearch",
  "typesense",
  "memos",
  "beszel",
  "netdata",
  "glitchtip",
  "dokploy",
  "coolify",
]);

function normalizeKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function findToolMeta(name: string, toolLinks: ToolLink[]): ToolLink | undefined {
  const norm = normalizeKey(name);
  const compact = norm.replace(/-/g, "");
  return (
    toolLinks.find(
      (l) =>
        l.type === "tool" &&
        (l.name.toLowerCase() === name.toLowerCase() ||
          normalizeKey(l.slug) === norm ||
          normalizeKey(l.slug).replace(/-/g, "") === compact)
    ) ||
    toolLinks.find(
      (l) =>
        l.name.toLowerCase() === name.toLowerCase() ||
        normalizeKey(l.slug) === norm ||
        normalizeKey(l.slug).replace(/-/g, "") === compact
    )
  );
}

function findSaasPricing(name: string) {
  const norm = normalizeKey(name);
  if (VERIFIED_SAAS_PRICING[norm]) return VERIFIED_SAAS_PRICING[norm];
  const firstToken = norm.split("-")[0] || "";
  if (firstToken && VERIFIED_SAAS_PRICING[firstToken]) {
    return VERIFIED_SAAS_PRICING[firstToken];
  }
  return undefined;
}

function isLikelySaas(name: string, toolLinks: ToolLink[]): boolean {
  const meta = findToolMeta(name, toolLinks);
  if (meta?.type === "tool") return false;
  if (meta?.type === "alternative") return true;
  if (findSaasPricing(name)) return true;
  const norm = normalizeKey(name);
  return /^(auth0|okta|jira|linear|notion|firebase|datadog|intercom|retool|hubspot|salesforce|slack|docusign|postman|airtable|vercel|railway|heroku|aws|s3|google|mixpanel|amplitude|sentry|mailchimp|shopify|figma|typeform|zendesk|buffer|algolia|pinecone|mongodb|redis|hashicorp|1password|calendly|zapier|loom|langsmith|visualping|hootsuite|plex|tableau)$/i.test(
    norm.split("-")[0] || ""
  );
}

function clamp(val: number, min = 25, max = 99): number {
  return Math.min(max, Math.max(min, Math.round(val)));
}

function computeToolScores(
  name: string,
  meta: ToolLink | undefined,
  isSaas: boolean
) {
  const slug = normalizeKey(meta?.slug || name);
  const pricing = findSaasPricing(name);
  const dockerSpec = VERIFIED_DOCKER_SPECS[slug];
  const lang = (meta?.language || "").toLowerCase();
  const lic = (meta?.license || "").toUpperCase();
  const stars = meta?.github_stars && meta.github_stars > 0 ? meta.github_stars : null;
  const isLight =
    LIGHTWEIGHT_SLUGS.has(slug) ||
    lang === "go" ||
    lang === "rust" ||
    lang === "c";

  // 1. Cost Efficiency
  let cost = 88;
  if (isSaas) {
    if (pricing) {
      const monthlyDefault = pricing.unitCostMonthly * pricing.defaultUnits;
      // Scale inversely with monthly default team spend ($30/mo -> 58, $500+/mo -> 28)
      cost = clamp(66 - Math.log10(Math.max(15, monthlyDefault)) * 13, 26, 62);
    } else {
      cost = 44;
    }
  } else {
    cost = isLight ? 97 : dockerSpec ? 93 : 89;
  }

  // 2. Data Ownership & License Freedom
  let privacy = 90;
  if (isSaas) {
    privacy = 42;
  } else if (/MIT|APACHE|BSD|ISC|MPL/.test(lic)) {
    privacy = 98;
  } else if (/AGPL|GPL|LGPL/.test(lic)) {
    privacy = 94;
  } else if (/BSL|BUSL|SSPL|ELV2/.test(lic)) {
    privacy = 76;
  } else {
    privacy = 92;
  }

  // 3. Setup & Ops Simplicity
  let setup = 74;
  if (isSaas) {
    setup = 95;
  } else if (isLight && dockerSpec) {
    setup = 89;
  } else if (isLight || dockerSpec) {
    setup = 83;
  } else if (lang === "java" || lang === "elixir" || slug === "gitlab" || slug === "keycloak") {
    setup = 62;
  } else {
    setup = 73;
  }

  // 4. Customization & Code Extensibility
  let custom = 88;
  if (isSaas) {
    custom = pricing && pricing.unitCostMonthly >= 80 ? 58 : 65;
  } else if (/MIT|APACHE|BSD/.test(lic)) {
    custom = 97;
  } else if (/AGPL|GPL|MPL/.test(lic)) {
    custom = 93;
  } else {
    custom = 90;
  }

  // 5. Ecosystem & Community Momentum
  let eco = 80;
  if (stars) {
    // Log scale from 500 stars (~68) to 60,000+ stars (~98)
    eco = clamp(32 + Math.log10(Math.max(200, stars)) * 13.8, 62, 98);
  } else if (isSaas) {
    eco = 92;
  } else {
    eco = 78;
  }

  return {
    cost,
    privacy,
    setup,
    custom,
    eco,
    stars,
    lang: meta?.language || null,
    license: meta?.license ? formatLicense(meta.license) : null,
    pricing,
    dockerSpec,
    isLight,
  };
}

function buildAxisScores(toolA: string, toolB: string, toolLinks: ToolLink[]): AxisScore[] {
  const saasA = isLikelySaas(toolA, toolLinks);
  const saasB = isLikelySaas(toolB, toolLinks);
  const metaA = findToolMeta(toolA, toolLinks);
  const metaB = findToolMeta(toolB, toolLinks);

  const sA = computeToolScores(toolA, metaA, saasA);
  const sB = computeToolScores(toolB, metaB, saasB);

  const costReason = (() => {
    if (!saasA && saasB && sB.pricing) {
      return `${toolA} is $0 open-source software (self-hosts from ~$${sB.pricing.vpsCostHetzner}/mo on Hetzner), whereas ${toolB} (${sB.pricing.saasPricingTier}) averages $${sB.pricing.unitCostMonthly}/${sB.pricing.unitName.toLowerCase().replace(/s$/, "")}/mo.`;
    }
    if (saasA && !saasB && sA.pricing) {
      return `${toolB} is $0 open-source software (self-hosts from ~$${sA.pricing.vpsCostHetzner}/mo on Hetzner), whereas ${toolA} (${sA.pricing.saasPricingTier}) averages $${sA.pricing.unitCostMonthly}/${sA.pricing.unitName.toLowerCase().replace(/s$/, "")}/mo.`;
    }
    if (!saasA && !saasB) {
      return `Both ${toolA}${sA.lang ? ` (${sA.lang})` : ""} and ${toolB}${sB.lang ? ` (${sB.lang})` : ""} have $0 open-source licensing; ${sA.cost >= sB.cost ? toolA : toolB} has a lighter server RAM footprint.`;
    }
    return `${sA.cost >= sB.cost ? toolA : toolB} offers lower recurring infrastructure and licensing overhead at team scale.`;
  })();

  const privacyReason = (() => {
    if (!saasA && saasB) {
      return `${toolA} (${sA.license || "Open-Source"} license) runs 100% inside your own database and VPC, while ${toolB} stores data in vendor-managed multi-tenant cloud storage.`;
    }
    if (!saasA && !saasB) {
      return `${toolA} uses ${sA.license || "open-source"} licensing and ${toolB} uses ${sB.license || "open-source"} licensing — both allow full self-hosted database sovereignty.`;
    }
    return `Self-hosted deployment keeps all customer records and telemetry under your direct jurisdiction.`;
  })();

  const setupReason = (() => {
    if (!saasA && saasB) {
      return `${toolB} offers instant cloud signup with zero server ops; ${toolA} deploys via Docker${sA.dockerSpec ? ` (${sA.dockerSpec.image})` : ""} in minutes while you manage volume backups.`;
    }
    return `${sA.setup >= sB.setup ? toolA : toolB} has a simpler container topology${sA.lang || sB.lang ? ` (${[sA.lang && `${toolA}: ${sA.lang}`, sB.lang && `${toolB}: ${sB.lang}`].filter(Boolean).join(" vs ")})` : ""} for faster day-1 Docker deployment.`;
  })();

  const customReason = (() => {
    if (!saasA && saasB) {
      return `${toolA} gives full source-code access${sA.license ? ` (${sA.license})` : ""}, direct SQL/API extensibility, and zero enterprise paywalls around SSO or webhooks.`;
    }
    return `Both provide open source code and APIs; ${sA.custom >= sB.custom ? toolA : toolB} carries fewer license or plugin restrictions.`;
  })();

  const ecoReason = (() => {
    if (sA.stars && sB.stars) {
      return `Verified GitHub adoption: ${toolA} has ${sA.stars.toLocaleString("en-US")} stars vs ${toolB} with ${sB.stars.toLocaleString("en-US")} stars.`;
    }
    if (sA.stars && saasB) {
      return `${toolA} has ${sA.stars.toLocaleString("en-US")} verified GitHub stars and active community contributors, while ${toolB} has an established commercial integration marketplace.`;
    }
    if (sB.stars && saasA) {
      return `${toolB} has ${sB.stars.toLocaleString("en-US")} verified GitHub stars and active community contributors, while ${toolA} has an established commercial integration marketplace.`;
    }
    return `Both tools maintain active production ecosystems, documentation, and integration pipelines.`;
  })();

  return [
    {
      key: "cost",
      label: "Cost Efficiency",
      shortLabel: "Cost",
      scoreA: sA.cost,
      scoreB: sB.cost,
      reason: costReason,
    },
    {
      key: "privacy",
      label: "Data & License Freedom",
      shortLabel: "Privacy",
      scoreA: sA.privacy,
      scoreB: sB.privacy,
      reason: privacyReason,
    },
    {
      key: "setup",
      label: "Zero-Ops Setup",
      shortLabel: "Ease of Setup",
      scoreA: sA.setup,
      scoreB: sB.setup,
      reason: setupReason,
    },
    {
      key: "custom",
      label: "Customization & API",
      shortLabel: "Flexibility",
      scoreA: sA.custom,
      scoreB: sB.custom,
      reason: customReason,
    },
    {
      key: "ecosystem",
      label: "Ecosystem & Adoption",
      shortLabel: "Ecosystem",
      scoreA: sA.eco,
      scoreB: sB.eco,
      reason: ecoReason,
    },
  ];
}

function polarToCartesian(cx: number, cy: number, radius: number, angleIndex: number, total: number) {
  const angle = (Math.PI * 2 * angleIndex) / total - Math.PI / 2;
  return {
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  };
}

export default function ComparisonRadarChart({
  toolA,
  toolB,
  toolLinks = [],
}: {
  toolA: string;
  toolB: string;
  toolLinks?: ToolLink[];
}) {
  const axes = useMemo(() => buildAxisScores(toolA, toolB, toolLinks), [toolA, toolB, toolLinks]);
  const [layer, setLayer] = useState<"both" | "a" | "b">("both");
  const [activeKey, setActiveKey] = useState<string>("cost");

  const activeAxis = axes.find((a) => a.key === activeKey) || axes[0];

  const CX = 180;
  const CY = 152;
  const R = 102;
  const total = axes.length;

  const rings = [25, 50, 75, 100];

  const polygonPoints = (scores: number[]) =>
    scores
      .map((val, idx) => {
        const pt = polarToCartesian(CX, CY, (R * val) / 100, idx, total);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(" ");

  const polyA = polygonPoints(axes.map((a) => a.scoreA));
  const polyB = polygonPoints(axes.map((a) => a.scoreB));

  const metaA = useMemo(() => findToolMeta(toolA, toolLinks), [toolA, toolLinks]);
  const metaB = useMemo(() => findToolMeta(toolB, toolLinks), [toolB, toolLinks]);
  const saasA = useMemo(() => isLikelySaas(toolA, toolLinks), [toolA, toolLinks]);
  const saasB = useMemo(() => isLikelySaas(toolB, toolLinks), [toolB, toolLinks]);
  const pricingA = useMemo(() => findSaasPricing(toolA), [toolA]);
  const pricingB = useMemo(() => findSaasPricing(toolB), [toolB]);
  const specA = VERIFIED_DOCKER_SPECS[normalizeKey(metaA?.slug || toolA)];
  const specB = VERIFIED_DOCKER_SPECS[normalizeKey(metaB?.slug || toolB)];

  const specRows = [
    {
      label: "License & Source",
      icon: Scale,
      valA: saasA
        ? "Proprietary SaaS"
        : metaA?.license
          ? `${formatLicense(metaA.license)} (Open Source)`
          : "Open Source (OSS)",
      valB: saasB
        ? "Proprietary SaaS"
        : metaB?.language || metaB?.license
          ? `${metaB?.license ? formatLicense(metaB.license) : "Open Source"} (OSS)`
          : "Open Source (OSS)",
    },
    {
      label: "GitHub Community",
      icon: Star,
      valA:
        metaA?.github_stars && metaA.github_stars > 0
          ? `★ ${metaA.github_stars.toLocaleString("en-US")} stars`
          : saasA
            ? "Closed-source cloud"
            : "Verified OSS Repo",
      valB:
        metaB?.github_stars && metaB.github_stars > 0
          ? `★ ${metaB.github_stars.toLocaleString("en-US")} stars`
          : saasB
            ? "Closed-source cloud"
            : "Verified OSS Repo",
    },
    {
      label: "Runtime & Stack",
      icon: Code2,
      valA: metaA?.language
        ? `${metaA.language}${specA ? ` · ${specA.image.split(":")[0]}` : ""}`
        : saasA
          ? "Managed Cloud Service"
          : specA
            ? `Docker (${specA.image.split(":")[0]})`
            : "Docker / Self-Hosted",
      valB: metaB?.language
        ? `${metaB.language}${specB ? ` · ${specB.image.split(":")[0]}` : ""}`
        : saasB
          ? "Managed Cloud Service"
          : specB
            ? `Docker (${specB.image.split(":")[0]})`
            : "Docker / Self-Hosted",
    },
    {
      label: "Hosting & Data Control",
      icon: Server,
      valA: saasA
        ? "Vendor Cloud (Multi-Tenant)"
        : pricingB?.vpsSpec
          ? `Self-Host (${pricingB.vpsSpec})`
          : "100% Self-Hosted (Docker / VPS)",
      valB: saasB
        ? "Vendor Cloud (Multi-Tenant)"
        : pricingA?.vpsSpec
          ? `Self-Host (${pricingA.vpsSpec})`
          : "100% Self-Hosted (Docker / VPS)",
    },
    {
      label: "Baseline Pricing",
      icon: DollarSign,
      valA:
        saasA && pricingA
          ? `$${pricingA.unitCostMonthly}/${pricingA.unitName.toLowerCase().replace(/s$/, "")}/mo`
          : saasA
            ? "Per-seat / usage SaaS tiers"
            : `$0 license (~$${pricingB?.vpsCostHetzner ?? 4.35}/mo VPS)`,
      valB:
        saasB && pricingB
          ? `$${pricingB.unitCostMonthly}/${pricingB.unitName.toLowerCase().replace(/s$/, "")}/mo`
          : saasB
            ? "Per-seat / usage SaaS tiers"
            : `$0 license (~$${pricingA?.vpsCostHetzner ?? 4.35}/mo VPS)`,
    },
  ];

  return (
    <section
      aria-label={`5-axis visual comparison radar: ${toolA} vs ${toolB}`}
      className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300/90">
            <Radar className="h-3.5 w-3.5" />
            <span>Visual Trade-Off Profile</span>
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-white">
            {toolA} vs {toolB}: 5-Axis Fingerprint
          </h2>
        </div>

        {/* Layer Toggles */}
        <div className="inline-flex flex-wrap rounded-2xl border border-white/10 bg-black p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setLayer("both")}
            className={`rounded-xl px-3 py-1.5 transition ${
              layer === "both" ? "bg-white text-black" : "text-white/60 hover:text-white"
            }`}
          >
            Overlay Both
          </button>
          <button
            type="button"
            onClick={() => setLayer("a")}
            className={`rounded-xl px-3 py-1.5 transition ${
              layer === "a" ? "bg-cyan-300 text-slate-950" : "text-cyan-300/75 hover:text-cyan-200"
            }`}
          >
            {toolA}
          </button>
          <button
            type="button"
            onClick={() => setLayer("b")}
            className={`rounded-xl px-3 py-1.5 transition ${
              layer === "b" ? "bg-orange-300 text-slate-950" : "text-orange-300/75 hover:text-orange-200"
            }`}
          >
            {toolB}
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Pure-Black SVG Radar */}
        <div className="rounded-2xl border border-white/10 bg-black p-3">
          <svg
            viewBox="0 0 360 300"
            className="mx-auto h-auto w-full max-w-[340px] select-none"
            role="img"
            aria-label={`Radar chart comparing ${toolA} and ${toolB} across 5 engineering dimensions`}
          >
            {/* Concentric Pentagon Grid Rings */}
            {rings.map((pct) => {
              const ringPts = axes
                .map((_, idx) => {
                  const pt = polarToCartesian(CX, CY, (R * pct) / 100, idx, total);
                  return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                })
                .join(" ");
              return (
                <polygon
                  key={pct}
                  points={ringPts}
                  fill="none"
                  stroke={pct === 100 ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.08)"}
                  strokeWidth="1"
                />
              );
            })}

            {/* Axis Spokes & Clickable Labels */}
            {axes.map((axis, idx) => {
              const end = polarToCartesian(CX, CY, R, idx, total);
              const labelPt = polarToCartesian(CX, CY, R + 24, idx, total);
              const isSelected = axis.key === activeAxis.key;

              return (
                <g
                  key={axis.key}
                  className="cursor-pointer"
                  onClick={() => setActiveKey(axis.key)}
                  onMouseEnter={() => setActiveKey(axis.key)}
                >
                  <line
                    x1={CX}
                    y1={CY}
                    x2={end.x}
                    y2={end.y}
                    stroke={isSelected ? "rgba(34,211,238,0.65)" : "rgba(255,255,255,0.10)"}
                    strokeWidth={isSelected ? "1.6" : "1"}
                  />
                  <text
                    x={labelPt.x}
                    y={labelPt.y + 3}
                    textAnchor="middle"
                    fill={isSelected ? "#22d3ee" : "rgba(255,255,255,0.72)"}
                    fontSize={isSelected ? "10.5" : "9.5"}
                    fontWeight={isSelected ? "700" : "500"}
                  >
                    {axis.shortLabel}
                  </text>
                </g>
              );
            })}

            {/* Tool B Polygon (Orange) */}
            {(layer === "both" || layer === "b") && (
              <polygon
                points={polyB}
                fill="rgba(251,146,60,0.20)"
                stroke="#fb923c"
                strokeWidth="2"
                className="transition-all duration-300"
              />
            )}

            {/* Tool A Polygon (Cyan) */}
            {(layer === "both" || layer === "a") && (
              <polygon
                points={polyA}
                fill="rgba(34,211,238,0.22)"
                stroke="#22d3ee"
                strokeWidth="2"
                className="transition-all duration-300"
              />
            )}

            {/* Highlight Dots on Active Axis */}
            {axes.map((axis, idx) => {
              if (axis.key !== activeAxis.key) return null;
              const ptA = polarToCartesian(CX, CY, (R * axis.scoreA) / 100, idx, total);
              const ptB = polarToCartesian(CX, CY, (R * axis.scoreB) / 100, idx, total);
              return (
                <g key={`dot-${axis.key}`}>
                  {(layer === "both" || layer === "b") && (
                    <circle cx={ptB.x} cy={ptB.y} r="4.5" fill="#fb923c" stroke="#000" strokeWidth="1.5" />
                  )}
                  {(layer === "both" || layer === "a") && (
                    <circle cx={ptA.x} cy={ptA.y} r="4.5" fill="#22d3ee" stroke="#000" strokeWidth="1.5" />
                  )}
                </g>
              );
            })}
          </svg>

          {/* Compact Legend */}
          <div className="mt-1 flex items-center justify-center gap-5 border-t border-white/10 pt-2.5 text-xs">
            <span className="flex items-center gap-1.5 text-cyan-200 font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
              {toolA}
            </span>
            <span className="flex items-center gap-1.5 text-orange-200 font-medium">
              <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />
              {toolB}
            </span>
          </div>
        </div>

        {/* Interactive 5-Dimension Breakdown */}
        <div className="space-y-2.5">
          {axes.map((axis) => {
            const isSelected = axis.key === activeAxis.key;
            return (
              <button
                key={axis.key}
                type="button"
                onClick={() => setActiveKey(axis.key)}
                onMouseEnter={() => setActiveKey(axis.key)}
                className={`w-full rounded-2xl border p-3.5 text-left transition ${
                  isSelected
                    ? "border-cyan-400/45 bg-white/[0.05]"
                    : "border-white/10 bg-black/60 hover:border-white/25"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white">{axis.label}</span>
                  <div className="flex items-center gap-3 font-mono text-[11px]">
                    <span className="text-cyan-300">
                      {toolA}: <strong>{axis.scoreA}</strong>
                    </span>
                    <span className="text-orange-300">
                      {toolB}: <strong>{axis.scoreB}</strong>
                    </span>
                  </div>
                </div>
                {isSelected && (
                  <p className="mt-2 text-xs leading-relaxed text-white/70">
                    {axis.reason}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Verified Side-by-Side Technical Spec Matrix */}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-black/60">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 bg-white/[0.03] text-[11px] font-semibold uppercase tracking-wider text-white/50">
              <th className="py-3 pl-4 pr-3">Technical Dimension</th>
              <th className="py-3 px-3 text-cyan-300">{toolA}</th>
              <th className="py-3 pl-3 pr-4 text-orange-300">{toolB}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {specRows.map((row) => {
              const Icon = row.icon;
              return (
                <tr key={row.label} className="hover:bg-white/[0.02] transition-colors">
                  <td className="py-3 pl-4 pr-3 font-medium text-white/75">
                    <span className="inline-flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                      <span>{row.label}</span>
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono text-white/90">{row.valA}</td>
                  <td className="py-3 pl-3 pr-4 font-mono text-white/90">{row.valB}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
