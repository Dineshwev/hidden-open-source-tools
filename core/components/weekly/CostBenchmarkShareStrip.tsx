"use client";

import { useState } from "react";
import { Check, Copy, Rss } from "lucide-react";

type BenchmarkRow = {
  saasName: string;
  saasSlug: string;
  unitsLabel: string;
  saasAnnual: number;
  vpsAnnual: number;
  savingsAnnual: number;
  openSourceAlternative: string;
  vpsSpec: string;
};

type CostBenchmarkShareStripProps = {
  rows: BenchmarkRow[];
  siteUrl: string;
};

export default function CostBenchmarkShareStrip({
  rows,
  siteUrl,
}: CostBenchmarkShareStripProps) {
  const [copiedTable, setCopiedTable] = useState(false);
  const [copiedRss, setCopiedRss] = useState(false);

  const cleanSite = siteUrl.replace(/\/$/, "");
  const rssUrl = `${cleanSite}/feed.xml`;

  const markdownTable = [
    "### 1-Year SaaS vs. Self-Hosted Cost Benchmarks (2026)",
    "",
    "| SaaS Platform | Team / Usage | Annual SaaS Cost | Self-Hosted Alternative | Annual VPS Cost | 1-Year Savings |",
    "| :--- | :--- | ---: | :--- | ---: | ---: |",
    ...rows.map(
      (r) =>
        `| [${r.saasName}](${cleanSite}/alternatives/${r.saasSlug}) | ${r.unitsLabel} | $${r.saasAnnual.toLocaleString("en-US")}/yr | ${r.openSourceAlternative} | ~$${r.vpsAnnual.toLocaleString("en-US")}/yr | **$${r.savingsAnnual.toLocaleString("en-US")}/yr** |`
    ),
    "",
    `Source & interactive calculators: [The Cloud Rain](${cleanSite}/alternatives)`,
  ].join("\n");

  const handleCopyTable = async () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(markdownTable);
      setCopiedTable(true);
      setTimeout(() => setCopiedTable(false), 2500);
    }
  };

  const handleCopyRss = async () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(rssUrl);
      setCopiedRss(true);
      setTimeout(() => setCopiedRss(false), 2500);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5 text-xs">
      <button
        type="button"
        onClick={handleCopyTable}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-semibold transition ${
          copiedTable
            ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-300"
            : "border-cyan-400/40 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20 hover:text-white"
        }`}
      >
        {copiedTable ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-300" />
            <span>Copied Markdown Table!</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            <span>Copy Markdown Table (Reddit / HN)</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={handleCopyRss}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 font-medium transition ${
          copiedRss
            ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"
            : "border-white/15 bg-white/5 text-white/80 hover:border-white/30 hover:text-white"
        }`}
      >
        {copiedRss ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-300" />
            <span>RSS URL Copied!</span>
          </>
        ) : (
          <>
            <Rss className="h-3.5 w-3.5 text-amber-300" />
            <span>Copy RSS Feed URL</span>
          </>
        )}
      </button>
    </div>
  );
}
