-- Optional Supabase migration for global cross-user persistence of
-- "I Self-Host This" upvotes and short production deployment notes.
create table if not exists public.tool_community_signals (
  id uuid primary key default gen_random_uuid(),
  tool_slug text not null,
  signal_type text not null check (signal_type in ('self_host', 'note')),
  vps_spec text,
  difficulty text,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_tool_community_signals_slug
  on public.tool_community_signals (tool_slug, created_at desc);
