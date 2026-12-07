-- Optional Supabase migration for Weekly Self-Hosted Digest email subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text default 'site',
  subscribed_at timestamptz not null default now()
);
