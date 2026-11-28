import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const env = fs.readFileSync(envPath, "utf8");
  for (const line of env.split(/\r?\n/)) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const SLOP_TERMS = [
  "we live in an era",
  "in today's",
  "delve",
  "testament",
  "tapestry",
  "landscape",
  "seamless",
  "seamlessly",
  "effortlessly",
  "battle-tested",
  "game-changer",
  "cutting-edge",
  "robust",
  "elevate",
  "unlock",
  "empower",
  "leverage",
  "supercharge",
  "revolutionize",
  "out of the box",
  "at the end of the day",
  "notorious",
  "polished",
  "turnkey",
  "snappy",
  "frictionless",
  "zero-friction",
  "minefield",
  "gorgeous",
];

function auditText(text) {
  const s = String(text || "");
  const words = s.trim().split(/\s+/).filter(Boolean).length || 1;
  const emDashes = (s.match(/—/g) || []).length;
  const emDashPer500 = Number(((emDashes / words) * 500).toFixed(1));
  const contrastCrutches = (
    s.match(
      /\b(?:not just|isn't just|aren't just|instead of|unlike legacy|unlike traditional)\b/gi
    ) || []
  ).length;
  const hits = [];
  const lower = s.toLowerCase();
  for (const term of SLOP_TERMS) {
    const re = new RegExp(
      `\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`,
      "gi"
    );
    const c = (lower.match(re) || []).length;
    if (c > 0) hits.push(`${term}(${c})`);
  }
  const slopScore = Math.round(
    emDashPer500 * 3 + hits.length * 4 + contrastCrutches * 3
  );
  return { words, emDashes, emDashPer500, contrastCrutches, hits, slopScore };
}

(async () => {
  const { data: arts } = await sb
    .from("articles")
    .select("slug, mystery_intro, superpower, user_case, origin_story, why_care")
    .eq("is_published", true);

  const artAudit = (arts || [])
    .map((a) => {
      const body = [
        a.mystery_intro,
        a.superpower,
        a.user_case,
        a.origin_story,
        a.why_care,
      ].join("\n\n");
      return { slug: a.slug, ...auditText(body) };
    })
    .sort((a, b) => b.slopScore - a.slopScore);

  const avgArtScore = artAudit.length
    ? (artAudit.reduce((s, x) => s + x.slopScore, 0) / artAudit.length).toFixed(1)
    : "0";
  const totalArtEmDashes = artAudit.reduce((s, x) => s + x.emDashes, 0);

  console.log(`\n=== ARTICLES UNSLOP AUDIT (${artAudit.length} published | avg score: ${avgArtScore} | total em-dashes: ${totalArtEmDashes}) ===`);
  for (const a of artAudit.slice(0, 8)) {
    console.log(
      `  ${a.slug} | score=${a.slopScore} | em-dashes=${a.emDashes} (${a.emDashPer500}/500w) | tells=[${a.hits.join(", ")}]`
    );
  }

  const { data: comps } = await sb
    .from("comparisons")
    .select("slug, content")
    .eq("status", "published");

  const compAudit = (comps || [])
    .map((c) => ({ slug: c.slug, ...auditText(c.content) }))
    .sort((a, b) => b.slopScore - a.slopScore);

  const avgCompScore = compAudit.length
    ? (compAudit.reduce((s, x) => s + x.slopScore, 0) / compAudit.length).toFixed(1)
    : "0";
  const totalCompEmDashes = compAudit.reduce((s, x) => s + x.emDashes, 0);

  console.log(`\n=== COMPARISONS UNSLOP AUDIT (${compAudit.length} published | avg score: ${avgCompScore} | total em-dashes: ${totalCompEmDashes}) ===`);
  for (const c of compAudit.slice(0, 8)) {
    console.log(
      `  ${c.slug} | score=${c.slopScore} | em-dashes=${c.emDashes} (${c.emDashPer500}/500w) | tells=[${c.hits.join(", ")}]`
    );
  }
})();
