"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Check, Copy, Code2, Server, Layers, ChevronDown } from "lucide-react";
import { getDockerSpec } from "@/lib/docker-specs";

const DockerStackModal = dynamic(() => import("./DockerStackModal"), {
  ssr: false,
});

interface DockerQuickstartProps {
  toolName: string;
  slug: string;
  repoOwner?: string | null;
  githubUrl?: string | null;
}

export default function DockerQuickstart({ toolName, slug, repoOwner, githubUrl }: DockerQuickstartProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"compose" | "cli">("compose");
  const [copied, setCopied] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const spec = getDockerSpec(slug, repoOwner);
  const imageName = spec.image;

  // Build Compose snippet
  const portsLines = spec.ports.map((p) => `      - "${p}"`).join("\n");
  const volumesLines = spec.volumes && spec.volumes.length > 0
    ? `\n    volumes:\n${spec.volumes.map((v) => `      - ${v}`).join("\n")}`
    : "";
  const envLines = spec.environment && Object.keys(spec.environment).length > 0
    ? `\n    environment:\n${Object.entries(spec.environment).map(([k, v]) => `      ${k}: "${v}"`).join("\n")}`
    : "";

  const composeSnippet = `services:
  ${slug}:
    image: ${imageName}
    container_name: ${slug}
    restart: unless-stopped
    ports:
${portsLines}${envLines}${volumesLines}`;

  // Build Docker Run CLI snippet
  const cliPorts = spec.ports.map((p) => `  -p ${p} \\`).join("\n");
  const cliVolumes = spec.volumes && spec.volumes.length > 0
    ? spec.volumes.map((v) => `  -v ${v} \\`).join("\n") + "\n"
    : "";
  const cliEnv = spec.environment && Object.keys(spec.environment).length > 0
    ? Object.entries(spec.environment).map(([k, v]) => `  -e ${k}="${v}" \\`).join("\n") + "\n"
    : "";

  const cliSnippet = `docker run -d \\
  --name ${slug} \\
  --restart unless-stopped \\
${cliPorts}
${cliEnv}${cliVolumes}  ${imageName}`;

  const currentSnippet = activeTab === "compose" ? composeSnippet : cliSnippet;

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(currentSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.02] transition-colors hover:border-white/15">
      {/* Compact 1-line header bar */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 cursor-pointer select-none"
      >
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-400/10 border border-cyan-400/20 text-cyan-300">
            <Server className="h-3.5 w-3.5" />
          </span>
          <span className="font-semibold text-white">Docker Setup</span>
          <span className="text-white/30">/</span>
          <span className="inline-flex items-center gap-1 font-mono text-xs text-cyan-300">
            <Code2 className="h-3.5 w-3.5" />
            Compose
          </span>
          {spec.verified ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              ✓ Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
              Template
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
            title="Copy Docker Compose"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-white/60" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1.5 text-xs font-medium text-cyan-200 transition hover:border-cyan-400/50 hover:bg-cyan-400/20"
            title="Open in Multi-Service Stack Builder"
          >
            <Layers className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden sm:inline">Stack Builder</span>
          </button>

          <span className="inline-flex items-center gap-1 text-xs font-medium text-white/60 pl-1">
            <span className="hidden sm:inline">{isOpen ? "Hide" : "View"}</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-180 text-cyan-300" : ""}`}
            />
          </span>
        </div>
      </div>

      {/* Expandable Compose / Docker Run panel */}
      {isOpen && (
        <div className="border-t border-white/10 px-4 pb-4 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <p className="text-xs text-white/50">
              Run {toolName} locally or on your private VPS with zero cloud lock-in.
            </p>
            <div className="inline-flex rounded-lg bg-white/5 p-0.5 border border-white/10 text-xs font-medium">
              <button
                type="button"
                onClick={() => setActiveTab("compose")}
                className={`rounded-md px-2.5 py-1 transition ${
                  activeTab === "compose"
                    ? "bg-cyan-400/20 text-cyan-200 border border-cyan-400/30"
                    : "text-white/60 hover:text-white"
                }`}
              >
                docker-compose.yml
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("cli")}
                className={`rounded-md px-2.5 py-1 transition ${
                  activeTab === "cli"
                    ? "bg-cyan-400/20 text-cyan-200 border border-cyan-400/30"
                    : "text-white/60 hover:text-white"
                }`}
              >
                Docker Run
              </button>
            </div>
          </div>

          <div className="relative rounded-xl border border-white/10 bg-black/60 p-4 font-mono text-xs text-cyan-200 overflow-x-auto">
            <pre className="leading-relaxed">
              <code>{currentSnippet}</code>
            </pre>
          </div>

          <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-white/50 leading-relaxed">
            <p>
              💡 {spec.notes || `Adjust port mappings and storage volumes as specified in ${toolName}'s official repository documentation.`}
            </p>
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 font-semibold text-cyan-300 hover:text-cyan-200 transition"
              >
                Check official repo docs ↗
              </a>
            )}
          </div>
        </div>
      )}

      {isModalOpen && (
        <DockerStackModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          tools={[{ name: toolName, slug }]}
        />
      )}
    </section>
  );
}
