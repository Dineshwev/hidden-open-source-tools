"use client";

import { useState } from "react";
import { ExternalLink, Terminal, Star, Scale } from "lucide-react";

interface ToolScreenshotPreviewProps {
  toolName: string;
  slug: string;
  src: string | null;
  isRealUi: boolean;
  href: string;
  repoPath?: string | null;
  language?: string | null;
  license?: string | null;
  stars?: number | null;
  isSelfHostable: boolean;
}

function buildQuickCommand(
  slug: string,
  repoPath: string | null | undefined,
  language: string | null | undefined,
  isSelfHostable: boolean
): string {
  if (isSelfHostable) {
    return `docker compose up -d   # Self-host ${slug}`;
  }
  const lang = (language || "").toLowerCase();
  const repo = repoPath || `open-source/${slug}`;
  const pkg = (repo.split("/")[1] || slug).toLowerCase();
  if (lang === "go" && repoPath) return `go install github.com/${repoPath}@latest`;
  if (lang === "python") return `pip install ${pkg}`;
  if (lang === "rust") return `cargo install ${pkg}`;
  if (lang === "javascript" || lang === "typescript") return `npx ${pkg}`;
  return `git clone https://github.com/${repo}.git`;
}

export default function ToolScreenshotPreview({
  toolName,
  slug,
  src,
  isRealUi,
  href,
  repoPath,
  language,
  license,
  stars,
  isSelfHostable,
}: ToolScreenshotPreviewProps) {
  const [imgFailed, setImgFailed] = useState(!src);

  if (!imgFailed && src) {
    return (
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#111318]">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="group block"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={
              isRealUi
                ? `${toolName} live interface screenshot`
                : `${toolName} GitHub repository preview`
            }
            width={1280}
            height={720}
            onError={() => setImgFailed(true)}
            className="h-auto w-full object-cover transition duration-300 group-hover:scale-[1.01]"
          />
        </a>
      </div>
    );
  }

  const quickCmd = buildQuickCommand(slug, repoPath, language, isSelfHostable);

  return (
    <div className="overflow-hidden rounded-2xl border border-sky-400/20 bg-gradient-to-br from-[#101622] via-[#11141b] to-[#0d0f12]">
      {/* Terminal Chrome Bar */}
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-2 inline-flex items-center gap-1.5 font-mono text-[11px] text-white/55">
            <Terminal className="h-3.5 w-3.5 text-sky-400" />
            <span>{repoPath || slug}</span>
          </span>
        </div>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-300 transition hover:text-sky-200"
        >
          <span>Open Repository</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* Engineering Preview Body */}
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-sky-300/80">
              {isSelfHostable ? "Self-Hosted Stack" : "Open-Source CLI / Library"}
            </p>
            <p className="mt-1 font-display text-lg sm:text-xl font-bold text-white">
              {toolName}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {typeof stars === "number" && stars > 0 && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-white/85">
                <Star className="h-3.5 w-3.5 text-amber-300" />
                <span>{stars.toLocaleString("en-US")}</span>
              </span>
            )}
            {language && (
              <span className="rounded-lg border border-sky-400/20 bg-sky-400/10 px-2.5 py-1 font-mono text-sky-200">
                {language}
              </span>
            )}
            {license && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-white/75">
                <Scale className="h-3 w-3 text-white/45" />
                <span>{license}</span>
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#090b0f] px-4 py-3 font-mono text-xs text-sky-200 overflow-x-auto">
          <span className="select-none text-white/35">$ </span>
          <span>{quickCmd}</span>
        </div>
      </div>
    </div>
  );
}
