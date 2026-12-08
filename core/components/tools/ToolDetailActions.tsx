"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Check, Code2, Copy, Flag, X } from "lucide-react";
import { isToolSaved, toggleSaveTool } from "@/lib/saved-tools";

type ToolDetailActionsProps = {
  toolName: string;
  slug: string;
  canonicalUrl?: string;
};

export default function ToolDetailActions({
  toolName,
  slug,
  canonicalUrl,
}: ToolDetailActionsProps) {
  const [saved, setSaved] = useState(false);
  const [embedOpen, setEmbedOpen] = useState(false);
  const [embedFormat, setEmbedFormat] = useState<"markdown" | "html">("markdown");
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  useEffect(() => {
    setSaved(isToolSaved(slug));
    const handleSavedChange = () => setSaved(isToolSaved(slug));
    window.addEventListener("cloudrain:saved-change", handleSavedChange);
    return () => window.removeEventListener("cloudrain:saved-change", handleSavedChange);
  }, [slug]);

  useEffect(() => {
    if (!embedOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEmbedOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [embedOpen]);

  const handleToggleSave = () => {
    const next = toggleSaveTool(slug, {
      name: toolName,
      url: canonicalUrl,
    });
    setSaved(next);
  };

  const siteBase = canonicalUrl
    ? canonicalUrl.replace(/\/tools\/.*$/, "")
    : "https://www.thecloudrain.org";
  const toolUrl = `${siteBase}/tools/${slug}`;
  const badgeUrl = `${siteBase}/api/badge/${slug}`;
  const badgeAlt = `${toolName} — Verified Open Source on The Cloud Rain`;
  const markdownCode = `[![${badgeAlt}](${badgeUrl})](${toolUrl})`;
  const htmlCode = `<a href="${toolUrl}" target="_blank" rel="noopener noreferrer"><img src="${badgeUrl}" alt="${badgeAlt}" loading="lazy" /></a>`;
  const activeCode = embedFormat === "markdown" ? markdownCode : htmlCode;

  const handleCopyEmbed = async () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(activeCode);
      setCopiedEmbed(true);
      setTimeout(() => setCopiedEmbed(false), 2000);
    }
  };

  return (
    <>
      <div className="inline-flex items-center divide-x divide-white/10 overflow-hidden rounded-lg border border-white/15 bg-[#14171c] text-xs">
        {/* 1. Save */}
        <button
          type="button"
          onClick={handleToggleSave}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-medium transition ${
            saved
              ? "bg-emerald-400/15 text-emerald-300"
              : "text-white/80 hover:bg-white/[0.06] hover:text-white"
          }`}
          title={saved ? "Saved in your stack (click to remove)" : "Save tool to your stack"}
          aria-pressed={saved}
        >
          {saved ? (
            <Check className="h-3.5 w-3.5 text-emerald-300" />
          ) : (
            <Bookmark className="h-3.5 w-3.5 text-white/60" />
          )}
          <span>{saved ? "Saved" : "Save"}</span>
        </button>

        {/* 2. Report / Suggest Edit */}
        <Link
          href={`/contact?subject=${encodeURIComponent(`Suggest edit / report issue: ${toolName}`)}`}
          className="inline-flex items-center justify-center px-2.5 py-1.5 text-white/65 transition hover:bg-white/[0.06] hover:text-white"
          title={`Report an issue or suggest an edit for ${toolName}`}
          aria-label={`Report an issue or suggest an edit for ${toolName}`}
        >
          <Flag className="h-3.5 w-3.5" />
        </Link>

        {/* 3. </> Embed Badge Modal Trigger */}
        <button
          type="button"
          onClick={() => setEmbedOpen(true)}
          className="inline-flex items-center justify-center px-2.5 py-1.5 text-white/65 transition hover:bg-white/[0.06] hover:text-white"
          title={`Embed the ${toolName} verified badge`}
          aria-label={`Embed the ${toolName} verified badge`}
        >
          <Code2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Embed Badge Dialog Modal */}
      {embedOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setEmbedOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="embed-badge-title"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#14171c] p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="embed-badge-title" className="font-display text-base font-semibold text-white">
                  Embed the {toolName} badge
                </h3>
                <p className="mt-1 text-xs text-white/55">
                  Showcase your verified listing on your GitHub README or documentation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEmbedOpen(false)}
                className="rounded-lg p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-white/50">Preview</p>
              <div className="flex items-center justify-center rounded-xl border border-white/10 bg-[#0b0d11] py-5 px-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/badge/${slug}`}
                  alt={badgeAlt}
                  className="h-7 w-auto"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex rounded-lg border border-white/10 bg-white/[0.03] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setEmbedFormat("markdown")}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      embedFormat === "markdown"
                        ? "bg-white/15 text-white"
                        : "text-white/55 hover:text-white"
                    }`}
                  >
                    Markdown
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmbedFormat("html")}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      embedFormat === "html"
                        ? "bg-white/15 text-white"
                        : "text-white/55 hover:text-white"
                    }`}
                  >
                    HTML
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyEmbed}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    copiedEmbed
                      ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"
                      : "border-white/15 bg-white/[0.05] text-white/85 hover:bg-white/10"
                  }`}
                >
                  {copiedEmbed ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <pre className="max-h-28 overflow-x-auto rounded-xl border border-white/10 bg-[#0b0d11] p-3 font-mono text-[11px] leading-relaxed text-white/75 whitespace-pre-wrap break-all select-all">
                {activeCode}
              </pre>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
