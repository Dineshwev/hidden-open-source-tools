import type { Metadata } from "next";
import Link from "next/link";
import UploadForm from "@/components/UploadForm";
import SectionHeading from "@/components/SectionHeading";

export const metadata: Metadata = {
  title: "Submit an Open-Source Tool",
  description:
    "Submit your open-source project or self-hosted SaaS alternative to The Cloud Rain directory. Free community review with SPDX license and Docker verification.",
  alternates: {
    canonical: "/upload",
  },
};

export default function UploadPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <SectionHeading
        eyebrow="Open-Source Directory Submissions"
        title="Submit an Open-Source Tool"
        description="Building or maintaining a self-hosted tool or open-source SaaS alternative? Submit your GitHub repository and website for our editorial review queue."
      />

      <div className="grid gap-3 sm:grid-cols-3 text-xs">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <p className="font-semibold text-cyan-200">1. Public Source Code</p>
          <p className="mt-1 text-white/60">
            Active GitHub, GitLab, or Codeberg repository with a clear SPDX or OSI license.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <p className="font-semibold text-emerald-300">2. Self-Hosting &amp; Docker</p>
          <p className="mt-1 text-white/60">
            We highlight Docker Compose support, VPS RAM sizing, and commercial SaaS replaced.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <p className="font-semibold text-white">3. Free Listing &amp; Badge</p>
          <p className="mt-1 text-white/60">
            Approved projects get a dedicated spec page and{" "}
            <Link href="/badge" className="text-cyan-300 underline underline-offset-2">
              README badge
            </Link>
            . Want faster review?{" "}
            <Link href="/sponsor" className="text-emerald-300 underline underline-offset-2">
              See featured options
            </Link>
            .
          </p>
        </div>
      </div>

      <UploadForm />
    </div>
  );
}
