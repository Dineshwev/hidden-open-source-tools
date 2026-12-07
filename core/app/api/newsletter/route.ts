import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/backend_lib/supabase-server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body?.email || "").trim().toLowerCase();
  const source = String(body?.source || "site").trim().slice(0, 40);

  if (!EMAIL_RE.test(email) || email.length > 160) {
    return NextResponse.json(
      { ok: false, error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  try {
    const supabase = getAdmin();
    const { error } = await supabase
      .from("newsletter_subscribers")
      .upsert(
        { email, source, subscribed_at: new Date().toISOString() },
        { onConflict: "email" }
      );

    if (error) {
      return NextResponse.json({ ok: true, persisted: false }, { status: 200 });
    }
    return NextResponse.json({ ok: true, persisted: true }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: true, persisted: false }, { status: 200 });
  }
}
