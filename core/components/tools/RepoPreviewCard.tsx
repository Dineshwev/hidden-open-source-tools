"use client";

import { useState } from "react";
import { ExternalLink, Github, ChevronDown } from "lucide-react";

export default function RepoPreviewCard({
  toolName,
  owner,
  repo,
  githubUrl,
}: {
  toolName: string;
  owner: string;
  repo: string;
  githubUrl: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !owner || !repo) return null;

  const previewUrl = `https://opengraph.githubassets.com/1/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;

  return (
    <details className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
      <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3.5 text-xs transition hover:bg-white/[0.03]">
        <span className="flex items-center gap-2 font-medium text-white/85">
          <Github className="h-4 w-4 text-cyan-400" />
          <span className="font-mono text-cyan-200">
            {owner}/{repo}
          </span>
          <span className="hidden sm:inline text-white/45">
            — GitHub Repository Snapshot
          </span>
        </span>
        <div className="flex items-center gap-3">
          <a
            href={githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 font-semibold text-cyan-300 hover:text-cyan-200 transition"
          >
            <span>Open on GitHub</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <span className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] text-white/60 group-hover:text-white">
            <span>Preview Card</span>
            <ChevronDown className="h-3.5 w-3.5 transition-transform duration-200 group-open:rotate-180" />
          </span>
        </div>
      </summary>
      <div className="relative aspect-[2/1] max-h-72 w-full border-t border-white/10 bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={previewUrl}
          alt={`${toolName} GitHub repository preview (${owner}/${repo})`}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      </div>
    </details>
  );
}
