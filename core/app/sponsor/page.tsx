import type { Metadata } from "next";
import Link from "next/link";
import { getSiteUrl } from "@/lib/site-url";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: "Sponsor & Featured Listings",
  description:
    "Reach developers, DevOps engineers, and CTOs evaluating open-source tools and self-hosted SaaS alternatives on The Cloud Rain.",
  alternates: { canonical: "/sponsor" },
  openGraph: {
    title: "Sponsor & Featured Listings | The Cloud Rain",
    description:
      "Partner with The Cloud Rain to reach developers and self-hosters actively comparing open-source software and cloud infrastructure.",
    url: `${siteUrl}/sponsor`,
    type: "website",
  },
};

export default function SponsorPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-14">
      <header className="space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-300/85">
          Partnerships &amp; Sponsorships
        </p>
        <h1 className="font-display text-4xl font-bold text-white md:text-5xl">
          Reach Developers Evaluating Open-Source &amp; Self-Hosted Stacks
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-white/65">
          The Cloud Rain connects engineering teams, indie builders, and DevOps leaders comparing
          open-source alternatives to commercial SaaS, Docker deployments, and VPS hosting. Every
          sponsorship is clearly labeled and never alters organic rankings or factual benchmarks.
        </p>
      </header>

      <section className="grid gap-5 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              For Open-Source Projects
            </p>
            <h2 className="mt-2 font-display text-xl font-bold text-white">
              Expedited Review &amp; Featured Card
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-white/60">
              Skip the community queue with priority listing verification, custom Docker Compose
              quickstart, and a clearly labeled Featured placement on relevant category and
              alternatives hubs.
            </p>
          </div>
          <Link
            href="/contact"
            className="mt-6 inline-flex items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-4 py-2.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/20"
          >
            Request Featured Listing →
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-emerald-400/25 bg-emerald-950/15 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              For VPS, Cloud &amp; DevTools
            </p>
            <h2 className="mt-2 font-display text-xl font-bold text-white">
              Category &amp; Cost-Calculator Sponsor
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-white/65">
              High-intent placement alongside our 1-year SaaS vs. Self-Hosted VPS cost calculators
              and Docker deployment guides across 85+ commercial SaaS replacement hubs.
            </p>
          </div>
          <Link
            href="/contact"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-cyan-300 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-200"
          >
            Inquire About Sponsorship →
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              Weekly Digest
            </p>
            <h2 className="mt-2 font-display text-xl font-bold text-white">
              Weekly Roundup Spotlight
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-white/60">
              Sponsor an edition of our Weekly Self-Hosted Roundup featuring newly audited
              open-source releases and infrastructure cost benchmarks.
            </p>
          </div>
          <Link
            href="/weekly-roundups"
            className="mt-6 inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white/80 transition hover:border-white/30 hover:text-white"
          >
            View Weekly Roundups →
          </Link>
        </div>
      </section>

      <section className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 md:p-8 space-y-3">
        <h2 className="font-display text-xl font-bold text-white">
          Editorial Independence Guarantee
        </h2>
        <p className="text-sm leading-7 text-white/65">
          Sponsorships never buy higher GitHub star counts, altered license audits, or biased VS
          verdicts. All sponsored placements carry an explicit disclosure badge in line with our{" "}
          <Link href="/about#methodology" className="text-cyan-300 underline underline-offset-2">
            published ranking methodology
          </Link>
          .
        </p>
        <p className="text-xs text-white/50">
          Direct partnerships email:{" "}
          <a
            href="mailto:dineshwev.tcr@gmail.com"
            className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
          >
            dineshwev.tcr@gmail.com
          </a>
        </p>
      </section>
    </div>
  );
}
