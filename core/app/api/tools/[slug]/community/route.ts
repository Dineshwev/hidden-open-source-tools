import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/backend_lib/supabase-server";
import { isValidSlug } from "@/lib/seo/metadata-text";

type NoteRow = {
  id: string;
  vps_spec: string;
  difficulty: string;
  note: string;
  created_at: string;
};

export async function GET(
  _req: Request,
  { params }: { params: { slug: string } }
) {
  const slug = String(params?.slug || "").trim().toLowerCase();
  if (!isValidSlug(slug)) {
    return NextResponse.json({ selfHostCount: 0, notes: [], persisted: false });
  }

  try {
    const supabase = getAdmin();
    const { data, error } = await supabase
      .from("tool_community_signals")
      .select("id, signal_type, vps_spec, difficulty, note, created_at")
      .eq("tool_slug", slug)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error || !Array.isArray(data)) {
      return NextResponse.json({ selfHostCount: 0, notes: [], persisted: false });
    }

    const selfHostCount = data.filter((r: any) => r.signal_type === "self_host").length;
    const notes: NoteRow[] = data
      .filter((r: any) => r.signal_type === "note" && String(r.note || "").trim().length > 0)
      .slice(0, 12)
      .map((r: any) => ({
        id: String(r.id),
        vps_spec: String(r.vps_spec || "4GB VPS"),
        difficulty: String(r.difficulty || "Easy"),
        note: String(r.note || ""),
        created_at: String(r.created_at || new Date().toISOString()),
      }));

    return NextResponse.json({ selfHostCount, notes, persisted: true });
  } catch {
    return NextResponse.json({ selfHostCount: 0, notes: [], persisted: false });
  }
}

export async function POST(
  req: Request,
  { params }: { params: { slug: string } }
) {
  const slug = String(params?.slug || "").trim().toLowerCase();
  if (!isValidSlug(slug)) {
    return NextResponse.json({ ok: false, error: "Invalid slug" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const signalType = body?.type === "note" ? "note" : "self_host";
  const vpsSpec = String(body?.vpsSpec || "").trim().slice(0, 60);
  const difficulty = ["Easy", "Moderate", "Advanced"].includes(String(body?.difficulty))
    ? String(body.difficulty)
    : "Easy";
  const note = String(body?.note || "").trim().slice(0, 280);

  if (signalType === "note" && note.length < 6) {
    return NextResponse.json(
      { ok: false, error: "Deployment note must be at least 6 characters." },
      { status: 400 }
    );
  }

  try {
    const supabase = getAdmin();
    const { data, error } = await supabase
      .from("tool_community_signals")
      .insert({
        tool_slug: slug,
        signal_type: signalType,
        vps_spec: signalType === "note" ? vpsSpec || "4GB VPS" : null,
        difficulty: signalType === "note" ? difficulty : null,
        note: signalType === "note" ? note : null,
      })
      .select("id, vps_spec, difficulty, note, created_at")
      .single();

    if (error) {
      return NextResponse.json({ ok: true, persisted: false });
    }

    return NextResponse.json({ ok: true, persisted: true, item: data }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: true, persisted: false });
  }
}
