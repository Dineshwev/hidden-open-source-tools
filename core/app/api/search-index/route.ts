import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { dedupeToolRowsBySlug } from "@/lib/tool-records";
import { isValidSlug } from "@/lib/seo/metadata-text";

export const revalidate = 3600;

export async function GET() {
  try {
    const supabase = getAdmin();
    const [toolsRes, altsRes] = await Promise.all([
      supabase
        .from("open_source_tools")
        .select("name, slug, category, github_stars")
        .eq("status", "approved")
        .order("github_stars", { ascending: false, nullsFirst: false })
        .limit(700),
      supabase
        .from("alternatives")
        .select("saas_name, saas_slug")
        .eq("status", "approved")
        .order("saas_name", { ascending: true })
        .limit(150),
    ]);

    const tools = dedupeToolRowsBySlug(toolsRes.data || [])
      .filter((t: any) => isValidSlug(t?.slug))
      .map((t: any) => ({
        name: String(t.name || ""),
        slug: String(t.slug).trim(),
        category: String(t.category || "Open Source"),
        stars: typeof t.github_stars === "number" ? t.github_stars : null,
      }));

    const alternatives = (altsRes.data || [])
      .filter((a: any) => isValidSlug(a?.saas_slug))
      .map((a: any) => ({
        name: String(a.saas_name || ""),
        slug: String(a.saas_slug).trim(),
      }));

    return NextResponse.json(
      { tools, alternatives },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
        },
      }
    );
  } catch {
    return NextResponse.json({ tools: [], alternatives: [] }, { status: 200 });
  }
}
