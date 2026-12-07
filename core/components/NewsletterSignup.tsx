"use client";

import { useState } from "react";
import { Check, Mail } from "lucide-react";

type NewsletterSignupProps = {
  variant?: "compact" | "card";
  source?: string;
};

export default function NewsletterSignup({
  variant = "compact",
  source = "footer",
}: NewsletterSignupProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
      setStatus("error");
      setMessage("Please enter a valid email address.");
      return;
    }

    setStatus("submitting");
    setMessage("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, source }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus("error");
        setMessage(json?.error || "Could not subscribe. Try again.");
        return;
      }
      setStatus("done");
      setEmail("");
      setMessage("You're on the Weekly Self-Hosted Digest!");
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  };

  if (variant === "card") {
    return (
      <div className="rounded-3xl border border-cyan-400/25 bg-gradient-to-r from-cyan-950/35 via-white/[0.03] to-emerald-950/20 p-6 md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
              <Mail className="h-3.5 w-3.5" />
              <span>Weekly Self-Hosted Digest</span>
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-white">
              Get 5 Verified Open-Source Tools &amp; SaaS-Exit Benchmarks Weekly
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-white/60">
              Zero spam. One crisp engineering digest with Docker Compose picks, license alerts, and real VPS cost breakdowns.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              aria-label="Email address for weekly digest"
              className="flex-1 rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-xs text-white placeholder-white/40 focus:border-cyan-400/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={status === "submitting" || status === "done"}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-cyan-300 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:opacity-70"
            >
              {status === "done" ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Subscribed</span>
                </>
              ) : status === "submitting" ? (
                <span>Joining...</span>
              ) : (
                <span>Subscribe Free</span>
              )}
            </button>
          </form>
        </div>
        {message && (
          <p className={`mt-3 text-xs ${status === "error" ? "text-rose-300" : "text-emerald-300"}`}>
            {message}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-cyan-400/20 bg-white/[0.03] p-4 space-y-2.5">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200/90">
        Weekly Self-Hosted Digest
      </p>
      <p className="text-xs leading-relaxed text-white/65">
        5 new open-source tools, Docker guides &amp; SaaS cost benchmarks every week.
      </p>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@domain.com"
          aria-label="Email address"
          className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white placeholder-white/40 focus:border-cyan-400/60 focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === "submitting" || status === "done"}
          className="shrink-0 rounded-xl bg-cyan-300 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:opacity-70"
        >
          {status === "done" ? "Joined ✓" : "Join"}
        </button>
      </form>
      {message && (
        <p className={`text-[11px] ${status === "error" ? "text-rose-300" : "text-emerald-300"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
