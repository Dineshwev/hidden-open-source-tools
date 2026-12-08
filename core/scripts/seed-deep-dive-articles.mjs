import fs from "fs";
import path from "path";

const ENV_PATH = path.resolve(process.cwd(), ".env.local");

function readEnv(key) {
  if (process.env[key]) return process.env[key];
  const raw = fs.readFileSync(ENV_PATH, "utf8");
  const m = raw.match(new RegExp(`^${key}=(.*)$`, "m"));
  return m ? m[1].trim().replace(/^["']|["']$/g, "") : "";
}

const ARTICLES = [
  {
    slug: "n8n-the-self-hosted-workflow-automation-engine-replacing-zapier",
    tool_name: "n8n",
    title: "n8n: The Self-Hosted Workflow & AI Automation Engine Replacing Zapier",
    read_time: "7 min read",
    reading_time: 7,
    tags: ["workflow-automation", "ai-agents", "zapier-alternative", "docker", "typescript"],
    related_tool_url: "https://n8n.io",
    mystery_intro: `Automation platforms like Zapier and Make feel effortless until your workflows process real webhook traffic. At $0.01–$0.05 per task, syncing Stripe events, enriching leads, or running multi-step AI agents quickly escalates into a $300–$1,500/month automation bill—while locking your business logic inside proprietary SaaS tabs.

**n8n** flips that model completely: it gives developers a visual node-based automation canvas with 400+ integrations, native JavaScript and Python code nodes, and LangChain AI agent support inside a single self-hosted Docker container.`,
    superpower: `### Visual Speed Meets Real Code Escape Hatches
Unlike rigid no-code builders that force you to chain 12 clunky formatter steps just to transform a JSON array, n8n lets you drop a **Code Node** anywhere in your pipeline to write standard JavaScript or Python directly against incoming payloads.

### Key Architectural Strengths
- **400+ Native Integrations & Raw HTTP/Webhooks:** Connect Slack, PostgreSQL, Notion, GitHub, Stripe, or any internal REST/GraphQL service with custom auth headers and pagination.
- **Built-in AI Agent Orchestration:** Wire OpenAI, Anthropic, or local Ollama models with tool-calling nodes, memory buffers, and vector databases.
- **Queue Mode for Production Scale:** Start on a single container with SQLite, then scale horizontally with PostgreSQL + Redis + dedicated worker containers when throughput grows.
- **Execution History & Replay:** Inspect exact JSON inputs and outputs at every node and replay failed webhook runs without losing production data.`,
    user_case: `- **Engineering & DevOps Ops:** Route GitHub PR webhooks, Sentry alerts, and PagerDuty incidents into Slack with automated triage summaries.
- **SaaS & Revenue Sync:** Keep Stripe subscriptions, PostgreSQL user tables, CRM deals, and onboarding emails synchronized in real time with zero per-task fees.
- **Internal AI Agents:** Build Slack or webhook-triggered support assistants backed by your own internal docs and SQL databases.`,
    origin_story: `Created by Jan Oberhauser in 2019, n8n pioneered the **Fair-Code** model (Sustainable Use License)—keeping the full self-hosted platform free for internal business automation while funding a large full-time engineering team. With over 200,000 GitHub stars, it has become the default self-hosted automation layer for modern startups and indie developers.`,
    why_care: `Most teams outgrow Zapier not because they lack ideas, but because per-task pricing punishes automation. Self-hosting n8n on a modest 2 vCPU / 4 GB RAM Linux VPS removes the meter entirely—letting you run tens of thousands of webhook executions, cron jobs, and AI pipelines daily with full data privacy.`,
    hands_on_code: `services:
  n8n:
    image: docker.n8n.io/n8nio/n8n:latest
    restart: unless-stopped
    ports:
      - "5678:5678"
    environment:
      - N8N_HOST=n8n.yourdomain.com
      - N8N_PROTOCOL=https
      - WEBHOOK_URL=https://n8n.yourdomain.com/
      - GENERIC_TIMEZONE=UTC
    volumes:
      - n8n_data:/home/node/.n8n

volumes:
  n8n_data:`,
  },
  {
    slug: "ollama-the-local-llm-runtime-bringing-ai-to-your-hardware",
    tool_name: "Ollama",
    title: "Ollama: The Local LLM Runtime Bringing Private AI to Your Own Hardware",
    read_time: "6 min read",
    reading_time: 6,
    tags: ["local-llm", "ai", "ollama", "privacy", "self-hosted"],
    related_tool_url: "https://ollama.com",
    mystery_intro: `Running open-weights AI models locally used to mean compiling C++ toolchains from source, hunting down the right GGUF quantization files on Hugging Face, and debugging cryptic prompt template mismatches.

**Ollama** brought the Docker developer experience to local AI. One command—\`ollama run llama3.3\`—downloads quantized weights, detects Apple Silicon or NVIDIA/AMD GPUs automatically, and exposes a clean OpenAI-compatible HTTP API on \`localhost:11434\`.`,
    superpower: `### Zero-Friction Model Packaging & Serving
Built in Go on top of \`llama.cpp\`, Ollama abstracts away GPU memory offloading, prompt template formatting, and model weight management into a single lightweight daemon.

### Key Architectural Strengths
- **Docker-Style Modelfiles:** Version-control custom system prompts, temperature defaults, context windows (\`num_ctx\`), and LoRA adapters in a plain-text \`Modelfile\`.
- **Drop-In OpenAI API Compatibility:** Point existing SDKs, Open WebUI, Continue, Cursor, or n8n directly to \`http://localhost:11434/v1\` with zero vendor API keys.
- **Automatic Hardware Acceleration:** Uses Apple Metal on macOS and CUDA/ROCm on Linux/Windows out of the box, gracefully spilling overflow layers to system RAM when VRAM is tight.
- **Hugging Face GGUF Pulls:** Run any community GGUF quant directly via \`ollama run hf.co/<user>/<repo>\`.`,
    user_case: `- **Private Code Assistance:** Pair Ollama + Qwen2.5-Coder with Continue or Zed in VS Code so proprietary source code never leaves your laptop.
- **Zero-Cost Local Development & CI:** Run structured JSON extraction, embeddings, and agent integration tests locally without burning OpenAI or Anthropic API credits.
- **Air-Gapped Team Chat:** Deploy Ollama alongside Open WebUI on an internal GPU server to give your entire company a private ChatGPT-style workspace.`,
    origin_story: `Released under the MIT license in 2023, Ollama rapidly became the universal standard for local LLM tooling. Nearly every open-source AI application—from Open WebUI and Dify to LangChain and Raycast—now ships first-class Ollama support out of the box.`,
    why_care: `Cloud LLM APIs are unbeatable for frontier reasoning, but sending every autocomplete keystroke, internal log snippet, or RAG embedding to a third-party cloud adds latency, privacy risk, and recurring token bills. Ollama makes local inference effortless enough that any developer can adopt it in two minutes.`,
    hands_on_code: `# Install on macOS / Linux:
curl -fsSL https://ollama.com/install.sh | sh

# Pull and chat with a local model:
ollama run llama3.2

# Or run via Docker with NVIDIA GPU support:
docker run -d --gpus=all \\
  -v ollama:/root/.ollama \\
  -p 11434:11434 \\
  --name ollama \\
  ollama/ollama`,
  },
  {
    slug: "dify-the-open-source-llm-app-and-rag-platform",
    tool_name: "Dify",
    title: "Dify: The Open-Source LLM App Builder & Production RAG Studio",
    read_time: "7 min read",
    reading_time: 7,
    tags: ["llm", "rag", "ai-agents", "dify", "docker"],
    related_tool_url: "https://dify.ai",
    mystery_intro: `Most teams start building AI features by wiring a quick Python script around an LLM API. Two weeks later, they are drowning in prompt versioning bugs, brittle PDF chunking pipelines, missing retrieval citations, and zero visibility into why a chatbot hallucinated on a customer question.

**Dify** packages the entire LLM application lifecycle—visual workflow orchestration, built-in RAG document indexing, prompt management, model switching, and instant web/API publishing—into one self-hosted platform.`,
    superpower: `### Production RAG Without Glue-Code Sprawl
Instead of stitching together separate document parsers, embedding scripts, vector database dashboards, and evaluation notebooks, Dify provides an end-to-end visual workspace backed by clean REST APIs.

### Key Architectural Strengths
- **Built-In Document Ingestion & Hybrid Retrieval:** Upload PDFs, Notion exports, Markdown, or web pages; tune chunk size, overlap, semantic + keyword hybrid search, and rerankers with live chunk hit testing.
- **Model-Agnostic Routing:** Swap between OpenAI, Anthropic Claude, Google Gemini, DeepSeek, or self-hosted Ollama / vLLM endpoints per workflow node without rewriting application code.
- **Visual Agent & Workflow Canvas:** Chain conditional branches, HTTP API tools, sandboxed Python/Node code blocks, and knowledge retrieval nodes with step-by-step trace logs.
- **1-Click Publish to Web & API:** Turn any workflow into a production REST endpoint or embeddable customer chat widget in seconds.`,
    user_case: `- **Internal Engineering Knowledge Base:** Index architecture RFCs, runbooks, and Confluence exports into a citation-backed Q&A assistant.
- **Customer Support Copilots:** Embed a RAG chatbot trained strictly on your official documentation with full conversation logs and human review.
- **Rapid AI Prototyping:** Let product engineers test prompts across 5 different models side-by-side before shipping a single backend PR.`,
    origin_story: `Built by LangGenius, Dify has grown into one of the highest-starred open-source AI platforms on GitHub (160k+ stars) by focusing on practical LLMOps—bridging the gap between developer code notebooks and maintainable production AI services.`,
    why_care: `Writing custom RAG plumbing from scratch rarely differentiates your product. Self-hosting Dify gives your team a battle-tested prompt studio, citation-verified retrieval pipeline, and model gateway on day one while keeping sensitive company documents strictly inside your own infrastructure.`,
    hands_on_code: `# Clone Dify and launch the production Docker Compose stack
git clone https://github.com/langgenius/dify.git
cd dify/docker
cp .env.example .env
docker compose up -d

# Open the web studio at http://localhost/install`,
  },
  {
    slug: "supabase-the-open-source-postgres-platform-replacing-firebase",
    tool_name: "Supabase",
    title: "Supabase: The Open-Source PostgreSQL Platform Replacing Firebase",
    read_time: "7 min read",
    reading_time: 7,
    tags: ["postgres", "baas", "firebase-alternative", "supabase", "docker"],
    related_tool_url: "https://supabase.com",
    mystery_intro: `Firebase gave a generation of developers instant auth, real-time sync, and file storage—at the cost of a proprietary NoSQL document store that becomes painful as soon as you need relational joins, SQL analytics, or predictable migration paths.

**Supabase** solves that trade-off by assembling best-in-class open-source tools around **pure PostgreSQL**—giving you auto-generated REST/GraphQL APIs, Row-Level Security (RLS), authentication, S3-compatible storage, pgvector AI embeddings, and Deno Edge Functions.`,
    superpower: `### Pure PostgreSQL—Zero Proprietary Database Lock-In
Every Supabase project is a standard PostgreSQL database under the hood. That means you can connect Prisma, Drizzle, psql, Metabase, or standard \`pg_dump\` backups directly without fighting a proprietary query dialect.

### Key Architectural Strengths
- **Instant Auto-Generated APIs (PostgREST):** Define a SQL table and immediately query it via typed REST or GraphQL endpoints secured by PostgreSQL Row-Level Security policies.
- **Built-In Auth & Social OAuth (GoTrue):** Email/password, magic links, SAML/SSO, and 20+ OAuth providers integrated directly into your database JWT claims.
- **Realtime & pgvector:** Broadcast live PostgreSQL row changes over WebSockets and run production AI vector similarity search in the exact same database as your relational app data.
- **Self-Hostable via Docker:** Run the complete open-source Supabase stack on your own server or Coolify/Dokploy instance with Apache-2.0 core components.`,
    user_case: `- **Full-Stack Next.js & Mobile Apps:** Ship SaaS products with auth, relational Postgres tables, and file uploads in a single weekend.
- **AI & RAG Applications:** Store user records, documents, and \`pgvector\` embeddings together so permission filtering and semantic search happen in one SQL query.
- **Migrating Off Firebase:** Move from Firestore's document-read pricing into predictable relational SQL queries and standard backups.`,
    origin_story: `Launched in 2020 by Paul Copplestone and Ant Wilson, Supabase intentionally avoided reinventing databases from scratch—instead investing in and unifying proven open-source projects like PostgreSQL, PostgREST, GoTrue, and Kong into a cohesive developer platform.`,
    why_care: `Choosing your backend database is one of the hardest architectural decisions to undo. Supabase gives you the instant developer velocity of Firebase while keeping 100% of your data in standard, portable PostgreSQL.`,
    hands_on_code: `# Self-host Supabase locally or on a Linux VPS via Docker Compose
git clone --depth 1 https://github.com/supabase/supabase
cd supabase/docker
cp .env.example .env
# Update POSTGRES_PASSWORD, JWT_SECRET, ANON_KEY & SERVICE_ROLE_KEY in .env
docker compose pull
docker compose up -d`,
  },
  {
    slug: "vaultwarden-the-30mb-rust-password-server-replacing-1password",
    tool_name: "Vaultwarden",
    title: "Vaultwarden: The 30MB Rust Password Server Replacing 1Password",
    read_time: "6 min read",
    reading_time: 6,
    tags: ["security", "password-manager", "rust", "self-hosted", "docker"],
    related_tool_url: "https://github.com/dani-garcia/vaultwarden",
    mystery_intro: `Team password managers like 1Password charge $8–$10/user/month and store your organization's most sensitive credentials exclusively on vendor servers. Meanwhile, the classic official self-hosted Bitwarden stack requires Microsoft SQL Server and several gigabytes of RAM.

**Vaultwarden** re-implements the entire Bitwarden server API in a single, memory-safe **Rust** binary that runs in ~30 MB of RAM—working seamlessly with every official Bitwarden browser extension, iOS/Android app, and desktop client.`,
    superpower: `### Tiny Footprint, 100% Official Client Compatibility
Because Vaultwarden speaks the native Bitwarden client protocol, you don't have to ask teammates or family members to install obscure third-party apps. They install the official Bitwarden app and point it at your server URL.

### Key Architectural Strengths
- **Runs Anywhere (~30 MB RAM):** Deploys cleanly on a $4 VPS, home NAS, or Raspberry Pi using SQLite by default (with PostgreSQL and MySQL supported for larger teams).
- **Zero-Knowledge Client Encryption:** Vault encryption and decryption happen strictly inside the Bitwarden client apps before ciphertext ever reaches your Vaultwarden server.
- **Full Self-Hosted Feature Set:** Includes TOTP 2FA authenticator codes, file attachments, emergency access, Send encrypted links, and shared Organizations/Collections out of the box.
- **Trivial Backups:** Backing up your entire password server is as simple as encrypted nightly snapshots of a single \`/data\` volume.`,
    user_case: `- **Engineering Startups & Agencies:** Share production SSH keys, registrar logins, and client credentials across Organization Collections with zero per-seat SaaS fees.
- **Personal & Family Self-Hosting:** Replace 1Password Family or LastPass with a private HTTPS vault synced across every phone, laptop, and browser.
- **Homelab Security Foundation:** Pair Vaultwarden behind Caddy or Tailscale for private-network-only credential sync.`,
    origin_story: `Originally launched as \`bitwarden_rs\` by Daniel García and later renamed Vaultwarden to respect Bitwarden's trademark, the project has earned 70k+ GitHub stars and become one of the most trusted, battle-tested containers in the entire self-hosting ecosystem.`,
    why_care: `Your password vault is the single most critical piece of digital infrastructure you own. Vaultwarden proves that self-hosting mission-critical security software doesn't require heavyweight enterprise clusters—just one clean Rust container, HTTPS, and automated encrypted backups.`,
    hands_on_code: `services:
  vaultwarden:
    image: vaultwarden/server:latest
    container_name: vaultwarden
    restart: unless-stopped
    environment:
      DOMAIN: "https://vault.yourdomain.com"
      SIGNUPS_ALLOWED: "false"
    volumes:
      - ./vw-data:/data
    ports:
      - "127.0.0.1:8080:80"`,
  },
  {
    slug: "calcom-the-open-source-scheduling-infrastructure-replacing-calendly",
    tool_name: "Cal.com",
    title: "Cal.com: The Open-Source Scheduling Infrastructure Replacing Calendly",
    read_time: "6 min read",
    reading_time: 6,
    tags: ["scheduling", "calendly-alternative", "typescript", "nextjs", "self-hosted"],
    related_tool_url: "https://cal.com",
    mystery_intro: `Calendly starts simple for solo booking links, but the moment a team needs round-robin routing, custom domain branding, CRM webhooks, or embedded marketplace scheduling, per-seat costs and API restrictions pile up fast.

**Cal.com** is open-source scheduling infrastructure built with Next.js, TypeScript, and PostgreSQL—giving developers both a ready-to-use Calendly replacement and composable booking APIs you can embed directly inside your own SaaS product.`,
    superpower: `### Scheduling as Composable Infrastructure
Rather than treating calendar booking as a closed consumer widget, Cal.com was architected from day one as an extensible developer platform with a modular App Store and full REST/webhook control.

### Key Architectural Strengths
- **Full Calendar & Video Ecosystem:** Native two-way sync with Google Calendar, Outlook/Office 365, Apple CalDAV, Zoom, Google Meet, Jitsi, and Microsoft Teams.
- **Team Routing & Collective Events:** Built-in round-robin lead distribution, collective availability checks, buffer times, and custom intake routing forms.
- **White-Label & Embeddable Atoms:** Drop inline booking calendars into React/Next.js apps with full styling control and custom domain URLs.
- **Workflow Automations & Webhooks:** Trigger SMS/email reminders, HubSpot/Twenty CRM updates, or n8n workflows on every booking, reschedule, or cancellation.`,
    user_case: `- **Sales & Consulting Agencies:** Route inbound discovery calls across account executives via round-robin rules on your own domain (\`cal.youragency.com\`).
- **SaaS Marketplaces & Telehealth:** Embed white-labeled booking flows for coaches, doctors, or tutors without building timezone and recurring-availability math from scratch.
- **Privacy-First Teams:** Self-host booking data and client intake responses in your own PostgreSQL database for GDPR/HIPAA alignment.`,
    origin_story: `Started as Calendso in 2021 by Peer Richelsen and Bailey Pumfleet before rebranding to Cal.com, the project has surpassed 50,000 GitHub stars and proved that open-core developer infrastructure can compete head-to-head with category-defining SaaS incumbents.`,
    why_care: `Timezone math, daylight-saving edge cases, and two-way calendar conflict resolution are notoriously painful to build in-house. Cal.com gives you production-hardened open-source scheduling infrastructure you can self-host, customize, and integrate anywhere.`,
    hands_on_code: `# Clone the official Cal.com Docker repository
git clone https://github.com/calcom/docker.git calcom-docker
cd calcom-docker
cp .env.example .env
# Configure NEXT_PUBLIC_WEBAPP_URL, NEXTAUTH_SECRET & CALENDSO_ENCRYPTION_KEY
docker compose up -d`,
  },
];

async function main() {
  const supabaseUrl = readEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceKey = readEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    throw new Error("Missing Supabase env vars in .env.local");
  }

  const now = new Date().toISOString();
  const payload = ARTICLES.map((a) => ({
    slug: a.slug,
    tool_name: a.tool_name,
    title: a.title,
    mystery_intro: a.mystery_intro.trim(),
    superpower: a.superpower.trim(),
    origin_story: a.origin_story.trim(),
    why_care: a.why_care.trim(),
    user_case: a.user_case.trim(),
    hands_on_code: a.hands_on_code.trim(),
    tags: a.tags,
    related_tool_url: a.related_tool_url,
    read_time: a.read_time,
    reading_time: a.reading_time,
    is_published: true,
    published_at: now,
  }));

  const res = await fetch(`${supabaseUrl}/rest/v1/articles?on_conflict=slug`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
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
  console.log(`Successfully upserted ${rows.length} Deep Dive articles into Supabase:`);
  for (const r of rows) {
    console.log(`  [OK] /article-museum/${r.slug} (${r.tool_name})`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
