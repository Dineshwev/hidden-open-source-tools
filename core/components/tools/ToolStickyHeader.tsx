"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, ExternalLink } from "lucide-react";
import ToolDetailActions from "./ToolDetailActions";

interface ToolStickyHeaderProps {
  toolName: string;
  slug: string;
  url: string;
  canonicalUrl: string;
  logoSrc: string | null;
}

export default function ToolStickyHeader({
  toolName,
  slug,
  url,
  canonicalUrl,
  logoSrc,
}: ToolStickyHeaderProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const sentinel = document.getElementById("tool-hero-sentinel");
    if (!sentinel) return;

    const checkScroll = () => {
      const rect = sentinel.getBoundingClientRect();
      // Add hysteresis (60px threshold) + fixed positioning so zero layout shift can occur
      setVisible(rect.top < 60);
    };

    checkScroll();
    window.addEventListener("scroll", checkScroll, { passive: true });
    return () => window.removeEventListener("scroll", checkScroll);
  }, []);

  return (
    <div
      aria-hidden={!visible}
      className={`fixed left-0 right-0 top-[59px] z-30 pointer-events-none transition-all duration-150 ${
        visible ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
      }`}
    >
      <div className="mx-auto max-w-6xl px-4">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div
            className={`flex min-w-0 items-center justify-between gap-3 border-b border-white/10 bg-[#0d0f12]/95 py-2.5 backdrop-blur-md ${
              visible ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#14171c] p-1">
                {logoSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoSrc}
                    alt={`${toolName} logo`}
                    width={20}
                    height={20}
                    className="h-5 w-5 rounded object-contain"
                  />
                ) : (
                  <span className="font-display text-xs font-bold text-white">
                    {toolName[0]?.toUpperCase() || "?"}
                  </span>
                )}
              </div>
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate font-display text-sm sm:text-base font-bold text-white">
                  {toolName}
                </span>
                <BadgeCheck
                  className="h-4 w-4 shrink-0 text-sky-400"
                  aria-label="Verified Open-Source Listing"
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-300"
              >
                <span>Visit</span>
                <ExternalLink className="h-3 w-3" />
              </a>

              <div className="hidden sm:block">
                <ToolDetailActions
                  toolName={toolName}
                  slug={slug}
                  canonicalUrl={canonicalUrl}
                />
              </div>
            </div>
          </div>
          {/* Empty right-column spacer so the bar aligns cleanly with the main column */}
          <div className="hidden lg:block" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
