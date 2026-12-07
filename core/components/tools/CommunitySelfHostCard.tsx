"use client";

import { useEffect, useState } from "react";
import { Check, MessageSquarePlus, Server, ThumbsUp } from "lucide-react";

type DeploymentNote = {
  id: string;
  vps_spec: string;
  difficulty: string;
  note: string;
  created_at: string;
};

type CommunitySelfHostCardProps = {
  toolName: string;
  slug: string;
};

export default function CommunitySelfHostCard({
  toolName,
  slug,
}: CommunitySelfHostCardProps) {
  const voteStorageKey = `cloudrain:selfhost-vote:${slug}`;
  const notesStorageKey = `cloudrain:selfhost-notes:${slug}`;

  const [voted, setVoted] = useState(false);
  const [selfHostCount, setSelfHostCount] = useState(0);
  const [notes, setNotes] = useState<DeploymentNote[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [vpsSpec, setVpsSpec] = useState("Hetzner CX22 · 4GB RAM");
  const [difficulty, setDifficulty] = useState<"Easy" | "Moderate" | "Advanced">("Easy");
  const [noteText, setNoteText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let localVoted = false;
    let localNotes: DeploymentNote[] = [];
    try {
      localVoted = localStorage.getItem(voteStorageKey) === "1";
      const raw = localStorage.getItem(notesStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) localNotes = parsed;
      }
    } catch {
      // Ignore storage access failures
    }
    setVoted(localVoted);
    if (localNotes.length > 0) setNotes(localNotes);

    fetch(`/api/tools/${encodeURIComponent(slug)}/community`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        const remoteCount = Number(data.selfHostCount || 0);
        setSelfHostCount(remoteCount + (localVoted && !data.persisted ? 1 : 0));
        if (Array.isArray(data.notes) && data.notes.length > 0) {
          const mergedIds = new Set(data.notes.map((n: DeploymentNote) => n.id));
          const extraLocal = localNotes.filter((n) => !mergedIds.has(n.id));
          setNotes([...data.notes, ...extraLocal].slice(0, 12));
        }
      })
      .catch(() => {
        if (localVoted) setSelfHostCount(1);
      });
  }, [slug, voteStorageKey, notesStorageKey]);

  const handleToggleSelfHost = async () => {
    if (voted) return;
    setVoted(true);
    setSelfHostCount((c) => c + 1);
    try {
      localStorage.setItem(voteStorageKey, "1");
    } catch {}
    await fetch(`/api/tools/${encodeURIComponent(slug)}/community`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "self_host" }),
    }).catch(() => null);
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (trimmed.length < 6) {
      setFeedback("Please share at least a short 1-line deployment note (6+ chars).");
      return;
    }
    setSubmitting(true);
    setFeedback(null);

    const newNote: DeploymentNote = {
      id: `local-${Date.now()}`,
      vps_spec: vpsSpec.trim() || "4GB VPS",
      difficulty,
      note: trimmed,
      created_at: new Date().toISOString(),
    };

    try {
      const res = await fetch(`/api/tools/${encodeURIComponent(slug)}/community`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "note",
          vpsSpec: newNote.vps_spec,
          difficulty: newNote.difficulty,
          note: newNote.note,
        }),
      });
      const json = await res.json().catch(() => null);
      const finalNote: DeploymentNote = json?.item
        ? {
            id: String(json.item.id),
            vps_spec: String(json.item.vps_spec || newNote.vps_spec),
            difficulty: String(json.item.difficulty || newNote.difficulty),
            note: String(json.item.note || newNote.note),
            created_at: String(json.item.created_at || newNote.created_at),
          }
        : newNote;

      setNotes((prev) => {
        const next = [finalNote, ...prev].slice(0, 12);
        try {
          localStorage.setItem(notesStorageKey, JSON.stringify(next));
        } catch {}
        return next;
      });
      setNoteText("");
      setShowForm(false);
      setFeedback("Thanks! Your self-hosting note is live.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="community-selfhost"
      className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 scroll-mt-20"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-300/85">
            Community Field Notes
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-white">
            Do You Self-Host {toolName}?
          </h2>
          <p className="mt-1 text-xs text-white/55 max-w-xl">
            Help other teams gauge real-world RAM usage, VPS sizing, and Docker setup reliability.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleSelfHost}
            disabled={voted}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
              voted
                ? "border-emerald-400/50 bg-emerald-400/15 text-emerald-200 cursor-default"
                : "border-cyan-400/40 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20 hover:text-white"
            }`}
          >
            {voted ? (
              <Check className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <ThumbsUp className="h-3.5 w-3.5 text-cyan-300" />
            )}
            <span>{voted ? "Self-Hosting Verified" : "I Self-Host This"}</span>
            {selfHostCount > 0 && (
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold">
                {selfHostCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-white/80 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 text-cyan-300" />
            <span>{showForm ? "Cancel" : "Add VPS Note"}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <p className="mt-3 text-xs text-emerald-300">{feedback}</p>
      )}

      {showForm && (
        <form
          onSubmit={handleAddNote}
          className="mt-5 space-y-3 rounded-2xl border border-white/10 bg-black/40 p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-white/50">
                VPS / Hardware Spec
              </label>
              <input
                type="text"
                value={vpsSpec}
                onChange={(e) => setVpsSpec(e.target.value)}
                maxLength={60}
                placeholder="e.g. Hetzner CX22 · 4GB RAM"
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder-white/40 focus:border-cyan-400/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-white/50">
                Setup Difficulty
              </label>
              <div className="mt-1 flex gap-1.5">
                {(["Easy", "Moderate", "Advanced"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`flex-1 rounded-xl border py-2 text-xs font-medium transition ${
                      difficulty === lvl
                        ? "border-cyan-400/60 bg-cyan-400/20 text-cyan-100"
                        : "border-white/10 bg-white/5 text-white/60 hover:text-white"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-white/50">
              Production Note (max 280 chars)
            </label>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              maxLength={280}
              rows={2}
              placeholder={`e.g. Runs ${toolName} smoothly via Docker Compose behind Caddy with ~350MB idle RAM.`}
              className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder-white/40 focus:border-cyan-400/60 focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-cyan-300 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:opacity-50"
            >
              {submitting ? "Posting..." : "Post Deployment Note"}
            </button>
          </div>
        </form>
      )}

      {notes.length > 0 && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {notes.map((n) => (
            <div
              key={n.id}
              className="rounded-2xl border border-white/10 bg-black/30 p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 font-mono text-cyan-200">
                  <Server className="h-3 w-3" />
                  {n.vps_spec}
                </span>
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-white/65">
                  {n.difficulty}
                </span>
              </div>
              <p className="mt-2 leading-relaxed text-white/80">{n.note}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
