-- Paste this in the Supabase SQL Editor ONCE before deploying.
-- The game server holds the private service-role key; browsers never receive it.
create table if not exists public.leaderboard_scores (
    id uuid primary key default gen_random_uuid(),
    run_id uuid not null unique,
    player_name varchar(18) not null check (char_length(player_name) between 2 and 18),
    score integer not null check (score >= 0),
    kills integer not null check (kills >= 0),
    boss_kills integer not null default 0 check (boss_kills >= 0),
    duration_seconds integer not null check (duration_seconds >= 0),
    level integer not null check (level >= 1),
    created_at timestamptz not null default now()
);

create index if not exists leaderboard_scores_ranking
    on public.leaderboard_scores (score desc, created_at asc);

alter table public.leaderboard_scores enable row level security;

-- No direct browser writes: only the backend's service-role account can insert.
revoke all on public.leaderboard_scores from anon, authenticated;
-- Reads are served by /api/leaderboard, so direct-table read grants aren't needed.
-- The Supabase service-role key bypasses RLS on the server.
