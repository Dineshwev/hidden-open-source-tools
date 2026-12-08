import { TOOL_SCREENSHOT_MAP } from "@/lib/tool-screenshots-manifest";

export function isHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getToolLogoSrc(url?: string | null, logoUrl?: string | null): string | null {
  if (isHttpUrl(logoUrl)) {
    return logoUrl.trim();
  }
  if (isHttpUrl(url)) {
    try {
      const parsed = new URL(url.trim());
      const hostname = parsed.hostname.replace(/^www\./, "").toLowerCase();
      // For GitHub-only tools, use the real GitHub org/owner avatar instead of the generic GitHub octocat favicon
      if (hostname === "github.com") {
        const owner = parsed.pathname.split("/").filter(Boolean)[0];
        if (owner && !["topics", "search", "explore", "orgs", "users"].includes(owner.toLowerCase())) {
          return `https://github.com/${encodeURIComponent(owner)}.png?size=128`;
        }
      }
      if (hostname) {
        return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostname)}&sz=128`;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export function formatCompactStars(stars?: number | string | null): string | null {
  if (stars == null) return null;
  if (typeof stars === "string") {
    const trimmed = stars.trim();
    if (!trimmed || trimmed === "0" || trimmed.toLowerCase() === "n/a") return null;
    const numeric = Number(trimmed.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(numeric) || numeric <= 0) return trimmed;
    if (trimmed.toLowerCase().includes("k")) return trimmed;
    return numeric >= 1000 ? `${(numeric / 1000).toFixed(1)}k` : Math.round(numeric).toLocaleString("en-US");
  }
  if (!Number.isFinite(stars) || stars <= 0) return null;
  return stars >= 1000 ? `${(stars / 1000).toFixed(1)}k` : Math.round(stars).toLocaleString("en-US");
}

export function formatCommitFreshness(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

const SAAS_DOMAIN_MAP: Record<string, string> = {
  "1password": "1password.com",
  "acuity-scheduling": "acuityscheduling.com",
  airtable: "airtable.com",
  algolia: "algolia.com",
  amplitude: "amplitude.com",
  asana: "asana.com",
  auth0: "auth0.com",
  "aws-s3": "aws.amazon.com",
  bitly: "bitly.com",
  buffer: "buffer.com",
  calendly: "calendly.com",
  clickup: "clickup.com",
  cloudflare: "cloudflare.com",
  confluence: "atlassian.com",
  cursor: "cursor.com",
  datadog: "datadoghq.com",
  "docker-desktop": "docker.com",
  docusign: "docusign.com",
  dropbox: "dropbox.com",
  evernote: "evernote.com",
  figma: "figma.com",
  firebase: "firebase.google.com",
  github: "github.com",
  gitlab: "gitlab.com",
  "google-analytics": "analytics.google.com",
  "google-drive": "drive.google.com",
  "google-photos": "photos.google.com",
  "hashicorp-vault": "vaultproject.io",
  heroku: "heroku.com",
  hootsuite: "hootsuite.com",
  hubspot: "hubspot.com",
  intercom: "intercom.com",
  jira: "atlassian.com",
  linear: "linear.app",
  logrocket: "logrocket.com",
  loom: "loom.com",
  mailchimp: "mailchimp.com",
  miro: "miro.com",
  monday: "monday.com",
  "new-relic": "newrelic.com",
  ngrok: "ngrok.com",
  notion: "notion.so",
  obsidian: "obsidian.md",
  okta: "okta.com",
  openai: "openai.com",
  pagerduty: "pagerduty.com",
  pinecone: "pinecone.io",
  planetscale: "planetscale.com",
  plex: "plex.tv",
  pocket: "getpocket.com",
  postman: "postman.com",
  railway: "railway.app",
  redis: "redis.io",
  render: "render.com",
  retool: "retool.com",
  salesforce: "salesforce.com",
  sentry: "sentry.io",
  slack: "slack.com",
  splunk: "splunk.com",
  stripe: "stripe.com",
  supabase: "supabase.com",
  terraform: "terraform.io",
  trello: "trello.com",
  typeform: "typeform.com",
  vercel: "vercel.com",
  zapier: "zapier.com",
  zendesk: "zendesk.com",
};

export function getToolScreenshotSrc(
  slug?: string | null,
  githubRepo?: string | null
): { src: string; isRealUi: boolean } | null {
  const key = String(slug || "").toLowerCase().trim();
  if (key && TOOL_SCREENSHOT_MAP[key]) {
    return { src: TOOL_SCREENSHOT_MAP[key], isRealUi: true };
  }
  if (githubRepo && githubRepo.includes("/")) {
    return {
      src: `https://opengraph.githubassets.com/1/${githubRepo}`,
      isRealUi: false,
    };
  }
  return null;
}

export function getSaasLogoSrc(saasSlug?: string | null, pricingUrl?: string | null): string | null {
  if (isHttpUrl(pricingUrl)) {
    try {
      const host = new URL(pricingUrl.trim()).hostname.replace(/^www\./, "");
      if (host) {
        return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128`;
      }
    } catch {
      // fall through
    }
  }
  const key = String(saasSlug || "").toLowerCase().trim();
  if (!key) return null;
  const mappedDomain = SAAS_DOMAIN_MAP[key] || `${key.replace(/[^a-z0-9]/g, "")}.com`;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(mappedDomain)}&sz=128`;
}
