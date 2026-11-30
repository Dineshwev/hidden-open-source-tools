"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Sparkles, Puzzle, DollarSign } from "lucide-react";

interface ScannableToolOverviewProps {
  toolName: string;
  description: string;
  heroTagline: string;
  renderedHtml: string | null;
  isLongOverview: boolean;
  keyFeatures?: string[];
  integrations?: string[];
  pricingInfo?: string | null;
}

export default function ScannableToolOverview({
  toolName,
  description,
  heroTagline,
  renderedHtml,
  isLongOverview,
  keyFeatures = [],
  integrations = [],
  pricingInfo = null,
}: ScannableToolOverviewProps) {
  const [expanded, setExpanded] = useState(false);

  // Avoid repeating the hero tagline if description is identical to it
  const showTopDescription =
    description &&
    description.trim().toLowerCase() !== heroTagline.trim().toLowerCase() &&
    (!renderedHtml || description.length > heroTagline.length + 20);

  return (
    <section
      id="tool-overview"
      className="scroll-mt-24 rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-white/40">
            Quick Summary
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            About {toolName}
          </h2>
        </div>

        {pricingInfo && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200">
            <DollarSign className="h-3.5 w-3.5 text-emerald-300" />
            <span className="max-w-xs truncate" title={pricingInfo}>
              {pricingInfo.length > 55 ? `${pricingInfo.slice(0, 52)}...` : pricingInfo}
            </span>
          </span>
        )}
      </div>

      {/* Scannable Key Features Grid (if present in DB) */}
      {keyFeatures.length > 0 && (
        <div className="mt-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300/90">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Core Capabilities</span>
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {keyFeatures.slice(0, 6).map((feat, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-xs sm:text-sm text-white/85"
              >
                <span className="mt-0.5 text-cyan-400 font-bold">•</span>
                <span className="leading-snug">{feat}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scannable Integrations Pill Strip (if present in DB) */}
      {integrations.length > 0 && (
        <div className="mt-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/45">
            <Puzzle className="h-3.5 w-3.5 text-cyan-300" />
            <span>Works With</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {integrations.slice(0, 10).map((item, idx) => (
              <span
                key={idx}
                className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-white/75"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      )}

      {showTopDescription && !renderedHtml && (
        <p className="mt-4 whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-white/75">
          {description}
        </p>
      )}

      {renderedHtml ? (
        <div className="mt-5">
          <div
            className={`relative overflow-hidden transition-all duration-300 ${
              isLongOverview && !expanded ? "max-h-[260px]" : "max-h-none"
            }`}
          >
            <div
              className="prose prose-invert max-w-none text-sm sm:text-base leading-relaxed
                prose-headings:text-white prose-headings:font-display prose-headings:font-semibold
                prose-h2:text-lg prose-h2:mt-5 prose-h2:mb-2
                prose-h3:text-base prose-h3:mt-4 prose-h3:mb-1.5
                prose-p:text-white/75 prose-p:leading-relaxed prose-p:my-2.5
                prose-li:text-white/75 prose-li:my-1
                prose-strong:text-white prose-strong:font-semibold
                prose-code:text-cyan-300 prose-code:bg-white/5 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:text-xs
                prose-pre:bg-slate-900 prose-pre:border prose-pre:border-white/10 prose-pre:rounded-xl
                prose-a:text-cyan-400 prose-a:no-underline hover:prose-a:text-cyan-300"
              dangerouslySetInnerHTML={{ __html: renderedHtml }}
            />

            {isLongOverview && !expanded && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#070707] via-[#070707]/85 to-transparent" />
            )}
          </div>

          {isLongOverview && (
            <div className="mt-3 flex justify-center border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/20 hover:text-white"
              >
                {expanded ? (
                  <>
                    <span>Show Less</span>
                    <ChevronUp className="h-3.5 w-3.5" />
                  </>
                ) : (
                  <>
                    <span>Read Full Technical Breakdown</span>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      ) : (
        !showTopDescription && (
          <p className="mt-4 text-sm text-white/70">{description}</p>
        )
      )}
    </section>
  );
}
