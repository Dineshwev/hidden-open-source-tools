import Link from "next/link";
import { TOP_SPONSOR_BANNER } from "@/lib/sponsors";

export default function SponsorBanner() {
  const s = TOP_SPONSOR_BANNER;
  if (!s.active) return null;
  const content = (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#14171c] px-3.5 py-2 text-xs transition hover:border-white/20">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="shrink-0 rounded border border-white/15 bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-white/60">
          {s.badge || "Ad"}
        </span>
        <p className="truncate text-white/80">
          <strong className="font-semibold text-white">{s.name}</strong>
          <span className="mx-1.5 text-white/35">—</span>
          <span className="text-white/65">{s.tagline}</span>
        </p>
      </div>
      <span className="shrink-0 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-white/85">
        {s.ctaLabel}
      </span>
    </div>
  );

  if (s.external) {
    return (
      <a href={s.href} target="_blank" rel="noopener noreferrer sponsored" className="block">
        {content}
      </a>
    );
  }
  return (
    <Link href={s.href} className="block">
      {content}
    </Link>
  );
}
