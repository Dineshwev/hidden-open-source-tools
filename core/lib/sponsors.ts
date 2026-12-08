export interface ActiveSponsor {
  active: boolean;
  name: string;
  tagline: string;
  href: string;
  ctaLabel: string;
  badge?: string;
  external?: boolean;
}

/**
 * Single source of truth for the top banner & sidebar native sponsor slots.
 * Keep `active: false` when no sponsor is booked so the site never shows empty
 * "Buy ad space" placeholders. When a brand sponsors The Cloud Rain, set
 * `active: true`, fill in their copy/URL, and deploy.
 */
export const TOP_SPONSOR_BANNER: ActiveSponsor = {
  active: false,
  name: "Sponsor Slot",
  tagline: "Promote your open-source tool, VPS, or dev platform to engineers comparing SaaS alternatives.",
  href: "/sponsor",
  ctaLabel: "Advertise →",
  badge: "Partner",
  external: false,
};

export const SIDEBAR_SPONSOR_CARD: ActiveSponsor = {
  active: false,
  name: "Featured Partner",
  tagline: "Reach developers self-hosting open-source stacks on Docker & Linux VPS.",
  href: "/sponsor",
  ctaLabel: "Reserve Slot",
  badge: "Ad",
  external: false,
};
