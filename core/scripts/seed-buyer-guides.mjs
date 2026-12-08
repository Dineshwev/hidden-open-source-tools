import fs from "fs";
import path from "path";

const ENV_PATH = path.resolve(process.cwd(), ".env.local");

function readEnv(key) {
  if (process.env[key]) return process.env[key];
  const raw = fs.readFileSync(ENV_PATH, "utf8");
  const m = raw.match(new RegExp(`^${key}=(.*)$`, "m"));
  return m ? m[1].trim().replace(/^["']|["']$/g, "") : "";
}

const BUYER_GUIDES = [
  {
    slug: "best-open-source-backend-as-a-service",
    meta_title: "Best Open-Source Backend-as-a-Service (Firebase Alternatives, 2026)",
    meta_description:
      "Compare the top open-source BaaS platforms: Supabase, Appwrite, PocketBase, TrailBase, and Hasura. Real GitHub telemetry, licenses, and Docker setups.",
    h1_title: "Best Open-Source Backend-as-a-Service Platforms (2026)",
    intro_paragraph:
      "Proprietary backends like Firebase and AWS Amplify make prototyping fast but lock your database, auth, and cloud functions into vendor-specific APIs and unpredictable read/write billing. These 5 open-source Backend-as-a-Service (BaaS) platforms give you instant REST/GraphQL APIs, authentication, real-time subscriptions, and file storage on your own Docker or Linux infrastructure.",
    tool_slugs: ["supabase", "appwrite", "pocketbase", "trailbase", "hasura"],
    why_open_source:
      "Open-source BaaS platforms eliminate vendor lock-in by building directly on standard databases like PostgreSQL and SQLite. Self-hosting via Docker gives your engineering team predictable flat infrastructure costs, full SQL access, EU/HIPAA data residency, and zero surprise read-operation spikes.",
    how_to_choose:
      "Pick Supabase if you want a full PostgreSQL + pgvector ecosystem with Row-Level Security and Edge Functions. Pick PocketBase or TrailBase for ultra-lightweight single-binary SQLite backends that run on a $4 VPS. Choose Appwrite for polyglot serverless functions and native mobile SDKs, or Hasura if you already have a PostgreSQL database and want an instant high-performance GraphQL API layer.",
    related_vs_slugs: [
      "supabase-vs-firebase",
      "appwrite-vs-firebase",
      "pocketbase-vs-supabase",
      "pocketbase-vs-appwrite",
      "appwrite-vs-supabase",
    ],
    cta_text: "Explore All Developer Tools",
    cta_href: "/free-tools",
  },
  {
    slug: "best-open-source-headless-cms",
    meta_title: "Best Open-Source Headless CMS & Publishing Platforms (2026)",
    meta_description:
      "Top self-hosted open-source CMS platforms compared: Strapi, Ghost, Halo, BookStack, and Docmost. Verified licenses, tech stacks, and Docker readiness.",
    h1_title: "Best Open-Source Headless CMS & Publishing Platforms (2026)",
    intro_paragraph:
      "Hosted headless CMS tools like Contentful and Sanity charge steep per-seat and API-call overages as content teams scale. These 5 battle-tested open-source CMS and publishing platforms let you model structured content, power Next.js/Astro frontends, and run documentation or editorial sites on your own server with full database ownership.",
    tool_slugs: ["strapi", "ghost", "halo", "bookstack", "docmost"],
    why_open_source:
      "Self-hosting your CMS keeps editorial drafts, media assets, and structured content schemas under your own Git and database control. You avoid arbitrary record caps, API bandwidth surcharges, and forced enterprise SSO upgrades.",
    how_to_choose:
      "Choose Strapi for a pure MIT-licensed headless CMS with custom content types and a rich plugin ecosystem. Pick Ghost for publications, newsletters, and paid membership blogs. Choose Halo for a fast extensible publishing engine, BookStack for structured technical manuals, or Docmost for modern collaborative team wikis.",
    related_vs_slugs: [
      "directus-vs-strapi",
      "bookstack-vs-outline",
      "docmost-vs-confluence",
      "outline-vs-notion",
    ],
    cta_text: "Explore All Open-Source Tools",
    cta_href: "/free-tools",
  },
  {
    slug: "best-open-source-search-engines",
    meta_title: "Best Open-Source Search Engines & Vector Databases (2026)",
    meta_description:
      "Compare Meilisearch, Typesense, Qdrant, Chroma, and OpenSearch. Sub-50ms typo-tolerant instant search and hybrid vector RAG without Algolia or Pinecone fees.",
    h1_title: "Best Open-Source Search Engines & Vector Databases (2026)",
    intro_paragraph:
      "Hosted search APIs like Algolia and Pinecone bill per-query and per-record, quickly escalating on active e-commerce catalogs, SaaS documentation, and AI RAG apps. These 5 open-source search and vector engines deliver sub-50ms typo-tolerant instant search, faceted filtering, and high-dimensional semantic retrieval in lightweight Docker containers.",
    tool_slugs: ["meilisearch", "typesense", "qdrant", "chroma", "opensearch"],
    why_open_source:
      "Running your own search or vector engine on a single NVMe VPS eliminates per-1,000-search metering completely. Modern Rust and C++ engines like Meilisearch, Typesense, and Qdrant deliver instant autocomplete and vector similarity search at a fraction of legacy JVM cluster RAM.",
    how_to_choose:
      "Choose Meilisearch for effortless developer ergonomics and hybrid keyword + semantic search out of the box. Choose Typesense for ultra-fast C++ RAM-first faceted filtering and analytics. Pick Qdrant for production-scale Rust vector search with payload filtering, Chroma for rapid Python LLM/RAG prototyping, or OpenSearch for distributed enterprise full-text and log search.",
    related_vs_slugs: [
      "meilisearch-vs-typesense",
      "meilisearch-vs-algolia",
      "chroma-vs-qdrant",
      "qdrant-vs-pinecone",
      "chroma-vs-pinecone",
    ],
    cta_text: "Explore Analytics & Search Tools",
    cta_href: "/categories/analytics-search",
  },
  {
    slug: "best-open-source-team-chat-apps",
    meta_title: "Best Open-Source Team Chat & Slack Alternatives (2026)",
    meta_description:
      "Self-hosted open-source Slack & Teams alternatives compared: Mattermost, Rocket.Chat, Zulip, Element, and Discourse. Unlimited history and full data privacy.",
    h1_title: "Best Open-Source Team Chat & Slack Alternatives (2026)",
    intro_paragraph:
      "Slack hides message history behind 90-day paywalls and charges $8.75–$15/user/month for growing teams. These 5 self-hostable open-source communication platforms give engineering organizations unlimited searchable message history, webhooks, end-to-end encryption, and full on-premise compliance.",
    tool_slugs: ["mattermost", "rocketchat", "zulip", "element", "discourse"],
    why_open_source:
      "Team chat holds your company's most sensitive incident discussions, credentials, and architecture decisions. Self-hosting an open-source chat platform preserves 100% searchable message history forever while keeping communications inside your own private VPC or VPN.",
    how_to_choose:
      "Pick Mattermost for the closest Slack-like DevOps experience with incident playbooks and GitLab/GitHub integrations. Choose Zulip if your remote team wants topic-threaded asynchronous clarity instead of noisy chat streams. Pick Rocket.Chat for omnichannel customer + internal messaging, Element for decentralized Matrix E2EE federation, or Discourse for long-form searchable community discussions.",
    related_vs_slugs: [
      "mattermost-vs-slack",
      "rocketchat-vs-slack",
      "zulip-vs-slack",
    ],
    cta_text: "Browse All Communication Tools",
    cta_href: "/free-tools",
  },
  {
    slug: "best-open-source-customer-support-tools",
    meta_title: "Best Open-Source Customer Support & Helpdesk Tools (2026)",
    meta_description:
      "Replace Zendesk and Intercom with open-source helpdesks: Chatwoot, Zammad, FreeScout, and UVdesk. Omnichannel live chat, email ticketing, and Docker setup.",
    h1_title: "Best Open-Source Customer Support & Helpdesk Software (2026)",
    intro_paragraph:
      "Commercial helpdesks like Intercom and Zendesk scale aggressively with per-agent seats and AI resolution surcharges. These 4 self-hosted open-source support platforms deliver shared email inboxes, live website chat widgets, SLA tracking, and knowledge bases with unlimited support agents.",
    tool_slugs: ["chatwoot", "zammad", "freescout", "uvdesk"],
    why_open_source:
      "Self-hosting your customer support desk lets every engineer, founder, and support specialist respond to tickets without paying $50–$115/agent/month. Customer conversations and attachments stay strictly inside your own database for GDPR and SOC 2 control.",
    how_to_choose:
      "Pick Chatwoot for modern omnichannel live chat, WhatsApp/Instagram/email inboxes, and clean Intercom-style UX. Choose Zammad for structured enterprise ticketing, SLA escalations, and phone/CTI integrations. Pick FreeScout for an ultra-lightweight PHP shared mailbox replacing Help Scout, or UVdesk for e-commerce focused helpdesk workflows.",
    related_vs_slugs: [
      "chatwoot-vs-intercom",
      "chatwoot-vs-zendesk",
      "zammad-vs-zendesk",
    ],
    cta_text: "Browse All Business Tools",
    cta_href: "/categories/business-tools",
  },
  {
    slug: "best-open-source-email-marketing-tools",
    meta_title: "Best Open-Source Email Marketing & Newsletter Tools (2026)",
    meta_description:
      "Self-hosted Mailchimp & HubSpot Marketing alternatives compared: Listmonk, Mautic, Ghost, and Formbricks. Send millions of emails via SES with zero subscriber tax.",
    h1_title: "Best Open-Source Email Marketing & Newsletter Tools (2026)",
    intro_paragraph:
      "SaaS newsletter platforms like Mailchimp and ConvertKit charge steep recurring tiers purely based on subscriber count—even when you only email once a week. These 4 open-source email marketing, newsletter, and audience platforms pair with low-cost SMTP providers like Amazon SES or Postmark so you own your subscriber list forever.",
    tool_slugs: ["listmonk", "mautic", "ghost", "formbricks"],
    why_open_source:
      "Separating your newsletter software from your SMTP transport (Amazon SES, Postmark, Mailgun) cuts email delivery costs by 80–95% at scale while giving you direct PostgreSQL access to subscriber segments, bounce logs, and custom transactional triggers.",
    how_to_choose:
      "Choose Listmonk for a blazing-fast single Go binary backed by PostgreSQL that handles millions of newsletter subscribers effortlessly. Choose Mautic for full HubSpot-style multi-step drip campaigns, lead scoring, and marketing automation. Pick Ghost if you want a unified blog + newsletter + paid membership platform, and pair Formbricks for open-source in-app user surveys and lead capture.",
    related_vs_slugs: [
      "listmonk-vs-mailchimp",
      "mautic-vs-hubspot",
      "formbricks-vs-typeform",
    ],
    cta_text: "Explore All Open-Source Tools",
    cta_href: "/free-tools",
  },
];

async function main() {
  const supabaseUrl = readEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceKey = readEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    throw new Error("Missing Supabase env vars in .env.local");
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };

  // Resolve slugs -> exact UUIDs from open_source_tools
  const toolsRes = await fetch(
    `${supabaseUrl}/rest/v1/open_source_tools?status=eq.approved&select=id,slug,name&limit=1000`,
    { headers }
  );
  const allTools = await toolsRes.json();
  const idBySlug = new Map();
  for (const t of allTools || []) {
    const s = String(t?.slug || "").toLowerCase().trim();
    if (s && !idBySlug.has(s)) idBySlug.set(s, t.id);
  }

  const payload = BUYER_GUIDES.map((g) => {
    const resolvedIds = g.tool_slugs
      .map((s) => idBySlug.get(s.toLowerCase()))
      .filter(Boolean);
    if (resolvedIds.length === 0) {
      throw new Error(`No matching tool IDs found for guide ${g.slug}`);
    }
    return {
      slug: g.slug,
      meta_title: g.meta_title,
      meta_description: g.meta_description,
      h1_title: g.h1_title,
      intro_paragraph: g.intro_paragraph,
      tool_ids: resolvedIds,
      why_open_source: g.why_open_source,
      how_to_choose: g.how_to_choose,
      related_vs_slugs: g.related_vs_slugs,
      cta_text: g.cta_text,
      cta_href: g.cta_href,
      status: "published",
    };
  });

  const res = await fetch(`${supabaseUrl}/rest/v1/industry_pages?on_conflict=slug`, {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation",
    },
    body: JSON.stringify(payload),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Supabase upsert failed (${res.status}): ${text}`);
  }

  const rows = JSON.parse(text);
  console.log(`Successfully upserted ${rows.length} Buyer Guides into industry_pages:`);
  for (const r of rows) {
    console.log(`  [OK] /${r.slug} (${Array.isArray(r.tool_ids) ? r.tool_ids.length : 0} tools)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
