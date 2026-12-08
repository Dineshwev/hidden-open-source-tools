"use client";

import { useEffect, useState, useCallback } from "react";
import { Check, Link2, Mail } from "lucide-react";

interface ToolShareStripProps {
  toolName: string;
  canonicalUrl: string;
  enableShortcut?: boolean;
}

export default function ToolShareStrip({
  toolName,
  canonicalUrl,
  enableShortcut = false,
}: ToolShareStripProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }, [canonicalUrl]);

  useEffect(() => {
    if (!enableShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "c" || e.key === "C") {
        void handleCopy();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enableShortcut, handleCopy]);

  const encodedUrl = encodeURIComponent(canonicalUrl);
  const encodedTitle = encodeURIComponent(
    `${toolName} — Open-source alternative & self-hosting breakdown on The Cloud Rain`
  );

  return (
    <div className="inline-flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#14171c] px-3 py-1.5 text-xs text-white/60">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 font-medium text-white/75 transition hover:text-white"
        title="Copy tool page link (shortcut: C)"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span className="text-emerald-300">Copied</span>
          </>
        ) : (
          <>
            <Link2 className="h-3.5 w-3.5 text-white/50" />
            <span>Copy link</span>
            {enableShortcut && (
              <kbd className="hidden sm:inline-flex h-4 min-w-[16px] items-center justify-center rounded border border-white/15 bg-white/[0.05] px-1 font-mono text-[10px] text-white/50">
                C
              </kbd>
            )}
          </>
        )}
      </button>

      <span className="h-3.5 w-px bg-white/10" aria-hidden="true" />

      <div className="flex items-center gap-2.5">
        <span className="text-[11px] text-white/45">Share:</span>

        {/* X / Twitter */}
        <a
          href={`https://x.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share ${toolName} on X`}
          title="Share on X"
          className="text-white/55 transition hover:text-white"
        >
          <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        </a>

        {/* LinkedIn */}
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share ${toolName} on LinkedIn`}
          title="Share on LinkedIn"
          className="text-white/55 transition hover:text-white"
        >
          <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
          </svg>
        </a>

        {/* Hacker News */}
        <a
          href={`https://news.ycombinator.com/submitlink?u=${encodedUrl}&t=${encodedTitle}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share ${toolName} on Hacker News`}
          title="Share on Hacker News"
          className="text-white/55 transition hover:text-white"
        >
          <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2 2h20v20H2V2zm10.6 11.4 3.6-6.9h-1.8l-2.6 5.2-2.6-5.2H7.3l3.6 6.9v4.1h1.7v-4.1z" />
          </svg>
        </a>

        {/* Reddit */}
        <a
          href={`https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share ${toolName} on Reddit`}
          title="Share on Reddit"
          className="text-white/55 transition hover:text-white"
        >
          <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm5.8 11.3a1.6 1.6 0 0 1-.5 1.1c.1.3.1.6.1.9 0 2.3-2.4 4.2-5.4 4.2s-5.4-1.9-5.4-4.2c0-.3 0-.6.1-.9a1.6 1.6 0 0 1-.5-1.1 1.6 1.6 0 0 1 2.7-1.1 6.7 6.7 0 0 1 3-.8l.7-3.2a.4.4 0 0 1 .5-.3l2.3.5a1.1 1.1 0 1 1-.2.7l-1.9-.4-.6 2.7a6.7 6.7 0 0 1 3 .8 1.6 1.6 0 0 1 2.7 1.1zm-8 .5a1 1 0 1 0 1 1 1 1 0 0 0-1-1zm4.4 0a1 1 0 1 0 1 1 1 1 0 0 0-1-1zm-4.1 3.3a.4.4 0 0 0 .1.5 3.3 3.3 0 0 0 3.6 0 .4.4 0 1 0-.4-.6 2.5 2.5 0 0 1-2.8 0 .4.4 0 0 0-.5.1z" />
          </svg>
        </a>

        {/* Email */}
        <a
          href={`mailto:?subject=${encodedTitle}&body=${encodedUrl}`}
          aria-label={`Share ${toolName} via email`}
          title="Share via Email"
          className="text-white/55 transition hover:text-white"
        >
          <Mail className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
