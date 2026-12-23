-- Run before enabling account-only leaderboard submissions.
alter table public.leaderboard_scores add column if not exists account_id uuid references public.sg_accounts(id) on delete cascade;
create index if not exists leaderboard_account_ranking on public.leaderboard_scores(account_id,score desc,created_at asc);
-- Historical name-only scores are intentionally not attributed to accounts.
