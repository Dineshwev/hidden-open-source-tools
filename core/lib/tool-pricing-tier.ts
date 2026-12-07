export type PricingTier = "free" | "freemium" | "paid";

export const PRICING_TIER_META: Record<
  PricingTier,
  { label: string; className: string; title: string }
> = {
  free: {
    label: "Free",
    className: "border-emerald-400/35 bg-emerald-400/15 text-emerald-200",
    title: "Free & open-source to self-host with no paywalled core",
  },
  freemium: {
    label: "Freemium",
    className: "border-sky-400/35 bg-sky-400/15 text-sky-200",
    title: "Free tier or self-hosted community edition with optional paid cloud/enterprise plans",
  },
  paid: {
    label: "Paid",
    className: "border-amber-400/35 bg-amber-400/15 text-amber-200",
    title: "Commercial / paid license or subscription required",
  },
};

export function resolveToolPricingTier(input: {
  pricing_info?: string | null;
  description?: string | null;
  license?: string | null;
}): PricingTier {
  const pricing = String(input.pricing_info || "").toLowerCase();
  const desc = String(input.description || "").toLowerCase();
  const lic = String(input.license || "").toLowerCase();
  const combined = `${pricing} ${desc}`;

  // Explicit Paid-only signals
  if (
    /\b(paid[\s-]*only|commercial[\s-]*only|no free (tier|plan)|subscription required)\b/.test(
      pricing
    )
  ) {
    return "paid";
  }

  // Freemium / Open-Core / Fair-Code / Free-tier + Paid cloud signals
  const isFairCodeOrSourceAvailable =
    /\b(fair[\s-]*code|sustainable use|bsl|business source|sspl|elastic license|fsl|functional source|commons clause)\b/.test(
      `${lic} ${pricing}`
    );

  const hasFreemiumText =
    /\b(freemium|free tier|free plan|paid plan|paid tier|pro plan|enterprise plan|enterprise edition|open[\s-]*core|managed cloud|cloud hosted|cloud pricing|starts at \$|\$\d+\s*\/\s*(mo|month|user|seat)|up to \d+[\w\s]*free|subscribers free)\b/.test(
      combined
    );

  if (isFairCodeOrSourceAvailable || hasFreemiumText) {
    return "freemium";
  }

  // Fallback paid check if pricing_info mentions dollar pricing without mentioning free/open-source
  if (
    pricing &&
    /\$\d+/.test(pricing) &&
    !/\b(free|open[\s-]*source|self[\s-]*host)\b/.test(pricing)
  ) {
    return "paid";
  }

  return "free";
}
