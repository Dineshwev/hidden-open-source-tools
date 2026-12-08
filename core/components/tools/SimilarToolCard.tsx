import Link from "next/link";
import { Star, Clock, Scale } from "lucide-react";

interface SimilarToolCardProps {
  slug: string;
  name: string;
  logoSrc: string | null;
  shortDesc: string;
  fullDesc: string;
  starsLabel: string | null;
  lastCommitLabel: string | null;
  licenseLabel: string | null;
  currentToolName: string;
  currentToolLogoSrc: string | null;
  compareHref: string | null;
}

export default function SimilarToolCard({
  slug,
  name,
  logoSrc,
  shortDesc,
  fullDesc,
  starsLabel,
  lastCommitLabel,
  licenseLabel,
  currentToolName,
  currentToolLogoSrc,
  compareHref,
}: SimilarToolCardProps) {
  return (
    <div className="group relative flex min-h-[188px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#14171c] p-4 transition-colors duration-200 hover:border-white/25">
      {/* Full-card stretched link to tool detail page */}
      <Link
        href={`/tools/${slug}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`View ${name}`}
        className="absolute inset-0 z-10"
      />

      {/* Always-visible Header: Logo + Tool Name */}
      <div className="relative z-0 flex items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#0d0f12] p-1">
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoSrc}
              alt={`${name} logo`}
              width={20}
              height={20}
              loading="lazy"
              className="h-5 w-5 rounded object-contain"
            />
          ) : (
            <span className="text-[11px] font-bold text-white/80">
              {name.slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>
        <p className="truncate font-display text-sm font-semibold text-white transition-colors group-hover:text-sky-300">
          {name}
        </p>
      </div>

      {/* Body Area: Cross-fade between Default Specs and Hover Preview */}
      <div className="relative mt-2.5 flex-1">
        {/* Default State (fades out on hover) */}
        <div className="flex h-full flex-col justify-between transition-opacity duration-200 group-hover:opacity-0">
          <p className="line-clamp-2 text-xs leading-5 text-white/60">
            {shortDesc}
          </p>

          <div className="mt-4 space-y-1.5 border-t border-white/[0.06] pt-2.5 text-[11px]">
            {starsLabel && (
              <div className="flex items-center justify-between text-white/50">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="h-3 w-3 text-white/40" />
                  <span>Stars</span>
                </span>
                <span className="font-mono font-medium text-white/85">
                  {starsLabel}
                </span>
              </div>
            )}
            {lastCommitLabel && (
              <div className="flex items-center justify-between text-white/50">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3 w-3 text-white/40" />
                  <span>Last commit</span>
                </span>
                <span className="text-white/75">{lastCommitLabel}</span>
              </div>
            )}
            {licenseLabel && (
              <div className="flex items-center justify-between text-white/50">
                <span className="inline-flex items-center gap-1.5">
                  <Scale className="h-3 w-3 text-white/40" />
                  <span>License</span>
                </span>
                <span className="max-w-[115px] truncate font-mono text-white/80">
                  {licenseLabel}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Hover Preview State (fades in on hover) */}
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <p className="line-clamp-4 text-xs leading-relaxed text-white/75">
            {fullDesc}
          </p>

          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px]">
            {compareHref ? (
              <Link
                href={compareHref}
                className="pointer-events-auto relative z-20 inline-flex items-center gap-1.5 font-medium text-white/80 transition hover:text-white"
              >
                <span className="text-white/50">Compare with</span>
                {currentToolLogoSrc && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentToolLogoSrc}
                    alt=""
                    width={14}
                    height={14}
                    className="h-3.5 w-3.5 rounded object-contain"
                  />
                )}
                <span className="truncate max-w-[110px] text-white">
                  {currentToolName}
                </span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-white/65">
                <span>View {name} details →</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
