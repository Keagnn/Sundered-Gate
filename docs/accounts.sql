-- Run once in the SAME Supabase project as the leaderboard, through SQL Editor.
-- No existing leaderboard or guest data is modified.
begin;
create table if not exists public.sg_accounts (
  id uuid primary key,
  username text not null unique check (username ~ '^[a-z0-9_-]{3,18}$'),
  password_hash text not null,
  gold bigint not null default 0 check (gold >= 0),
  unlocked text[] not null default '{}',
  threshold_cleared boolean not null default false,
  best_score bigint not null default 0,
  best_seconds integer not null default 0,
  best_kills integer not null default 0,
  runs_finished integer not null default 0,
  revision bigint not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.sg_sessions (
  token_hash text primary key,
  account_id uuid not null references public.sg_accounts(id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists sg_sessions_expiry on public.sg_sessions(expires_at);
create table if not exists public.sg_auth_limits (
  bucket text primary key, window_start timestamptz not null, attempts integer not null
);
create table if not exists public.sg_run_checkpoints (
  account_id uuid not null references public.sg_accounts(id) on delete cascade,
  run_id uuid not null,
  gold integer not null default 0,
  finished boolean not null default false,
  primary key (account_id, run_id)
);
alter table public.sg_accounts enable row level security;
alter table public.sg_sessions enable row level security;
alter table public.sg_auth_limits enable row level security;
alter table public.sg_run_checkpoints enable row level security;
revoke all on public.sg_accounts,public.sg_sessions,public.sg_auth_limits,public.sg_run_checkpoints from public,anon,authenticated;
grant select,insert,update,delete on public.sg_accounts,public.sg_sessions,public.sg_auth_limits,public.sg_run_checkpoints to service_role;

create or replace function public.sg_rate_limit(p_bucket text,p_limit integer)
returns boolean language plpgsql set search_path = '' as $$
declare n integer;
begin
  insert into public.sg_auth_limits as l(bucket,window_start,attempts) values(p_bucket,now(),1)
  on conflict(bucket) do update set
    attempts=case when l.window_start < now()-interval '15 minutes' then 1 else least(l.attempts+1,1000000) end,
    window_start=case when l.window_start < now()-interval '15 minutes' then now() else l.window_start end
  returning attempts into n;
  return n <= p_limit;
end; $$;

-- Lock the account row before touching a run or spending gold. Cumulative
-- checkpoints are idempotent even if a response is lost or a retry races.
create or replace function public.sg_checkpoint(p_account uuid,p_run uuid,p_gold integer,p_cleared boolean,p_finished boolean,p_score bigint,p_seconds integer,p_kills integer)
returns void language plpgsql set search_path = '' as $$
declare previous_gold integer; previous_finished boolean;
begin
  perform 1 from public.sg_accounts where id=p_account for update;
  if not found then raise exception 'Unknown account'; end if;
  insert into public.sg_run_checkpoints(account_id,run_id) values(p_account,p_run)
    on conflict(account_id,run_id) do nothing;
  select gold,finished into previous_gold,previous_finished from public.sg_run_checkpoints
    where account_id=p_account and run_id=p_run;
  update public.sg_run_checkpoints set gold=greatest(gold,p_gold),finished=finished or p_finished
    where account_id=p_account and run_id=p_run;
  update public.sg_accounts set
    gold=gold+greatest(0,p_gold-previous_gold),
    threshold_cleared=threshold_cleared or p_cleared,
    best_score=greatest(best_score,case when p_finished then p_score else 0 end),
    best_seconds=greatest(best_seconds,case when p_finished then p_seconds else 0 end),
    best_kills=greatest(best_kills,case when p_finished then p_kills else 0 end),
    runs_finished=runs_finished+case when p_finished and not previous_finished then 1 else 0 end,
    revision=revision+1
    where id=p_account;
end; $$;

create or replace function public.sg_purchase(p_account uuid,p_ability text)
returns boolean language plpgsql set search_path = '' as $$
declare price integer;
begin
  price=case p_ability when 'ranger_crystal_elf' then 2000 when 'void_arrow' then 1000 when 'arrowrain' then 250 when 'whirlwind' then 250 when 'aegis' then 350 when 'rift' then 1000 else null end;
  if price is null then return false; end if;
  update public.sg_accounts set gold=gold-price,unlocked=array_append(unlocked,p_ability),revision=revision+1
    where id=p_account and gold>=price and not(p_ability=any(unlocked));
  return found;
end; $$;
revoke all on function public.sg_rate_limit(text,integer),public.sg_checkpoint(uuid,uuid,integer,boolean,boolean,bigint,integer,integer),public.sg_purchase(uuid,text) from public,anon,authenticated;
grant execute on function public.sg_rate_limit(text,integer),public.sg_checkpoint(uuid,uuid,integer,boolean,boolean,bigint,integer,integer),public.sg_purchase(uuid,text) to service_role;
alter table public.sg_accounts add column if not exists mastery jsonb not null default '{}';
alter table public.sg_run_checkpoints add column if not exists mastery_xp integer not null default 0;
create or replace function public.sg_mastery_checkpoint(p_account uuid,p_run uuid,p_xp integer)
returns void language plpgsql set search_path='' as $$
declare old_xp integer; m jsonb;
begin
 select mastery into m from public.sg_accounts where id=p_account for update;
 insert into public.sg_run_checkpoints(account_id,run_id) values(p_account,p_run) on conflict do nothing;
 select mastery_xp into old_xp from public.sg_run_checkpoints where account_id=p_account and run_id=p_run;
 update public.sg_run_checkpoints set mastery_xp=greatest(mastery_xp,p_xp) where account_id=p_account and run_id=p_run;
 m=jsonb_set(m,'{warrior}',coalesce(m->'warrior','{"xp":0,"ranks":{}}'::jsonb));
 m=jsonb_set(m,'{warrior,xp}',to_jsonb(coalesce((m#>>'{warrior,xp}')::bigint,0)+greatest(0,p_xp-old_xp)));
 update public.sg_accounts set mastery=m,revision=revision+1 where id=p_account;
end; $$;
create or replace function public.sg_mastery_spend(p_account uuid,p_skill text)
returns boolean language plpgsql set search_path='' as $$
declare m jsonb; r jsonb; spent bigint; rank bigint;
begin
 if p_skill not in ('damage','haste','health','armor','pickup','xp','heal','reach','arc','projectileBlock','arrowPower','drawSpeed','arrowReach') then return false; end if;
 select mastery into m from public.sg_accounts where id=p_account for update;
 r=coalesce(m#>'{warrior,ranks}','{}'::jsonb);
 select coalesce(sum(value::bigint),0) into spent from jsonb_each_text(r) where key <> 'speed' and (case when key in ('pickup','health','xp','heal') then 0 when key in ('arrowPower','drawSpeed','arrowReach') then 2 else 1 end) = (case when p_skill in ('pickup','health','xp','heal') then 0 when p_skill in ('arrowPower','drawSpeed','arrowReach') then 2 else 1 end);
 rank=coalesce((r->>p_skill)::bigint,0);
 if rank>=(case when p_skill='projectileBlock' then 20 else 1000 end) or spent>=coalesce((m#>>'{warrior,xp}')::bigint,0)/250 then return false; end if;
 m=jsonb_set(m,'{warrior,ranks}',jsonb_set(r,array[p_skill],to_jsonb(rank+1)));
 update public.sg_accounts set mastery=m,revision=revision+1 where id=p_account;
 return true;
end; $$;
revoke all on function public.sg_mastery_checkpoint(uuid,uuid,integer),public.sg_mastery_spend(uuid,text) from public,anon,authenticated;
grant execute on function public.sg_mastery_checkpoint(uuid,uuid,integer),public.sg_mastery_spend(uuid,text) to service_role;
notify pgrst, 'reload schema';
commit;
-- Apply once in the existing Supabase SQL Editor. Retains global XP and purchased ranks.
begin;
alter table public.sg_run_checkpoints add column if not exists mastery_class text;

create or replace function public.sg_class_mastery_checkpoint(p_account uuid,p_run uuid,p_xp integer,p_class text)
returns void language plpgsql set search_path='' as $$
declare old_xp integer; old_class text; delta integer; m jsonb; w jsonb; r jsonb; cx jsonb; spent bigint; class_total bigint; class_key text;
begin
 if p_class is not null and p_class not in ('warrior','ranger','sorcerer') then raise exception 'Invalid class'; end if;
 class_key=coalesce(p_class,'legacy');
 select mastery into m from public.sg_accounts where id=p_account for update;
 if not found then raise exception 'Unknown account'; end if;
 insert into public.sg_run_checkpoints(account_id,run_id) values(p_account,p_run) on conflict do nothing;
 select mastery_xp,mastery_class into old_xp,old_class from public.sg_run_checkpoints where account_id=p_account and run_id=p_run;
 if old_class is not null and old_class<>class_key then raise exception 'Run class cannot change'; end if;
 delta=greatest(0,p_xp-old_xp);
 update public.sg_run_checkpoints set mastery_xp=greatest(mastery_xp,p_xp),mastery_class=class_key where account_id=p_account and run_id=p_run;
 if delta=0 then return; end if;
 w=coalesce(m->'warrior','{"xp":0,"ranks":{}}'::jsonb);
 w=jsonb_set(w,'{xp}',to_jsonb(coalesce((w->>'xp')::bigint,0)+delta));
 if p_class is not null then
   r=coalesce(w->'ranks','{}'::jsonb);
   cx=coalesce(w->'classXp','{}'::jsonb);
   select coalesce(sum(value::bigint),0) into spent from jsonb_each_text(r)
     where (p_class='warrior' and key in ('damage','haste','armor','reach','arc','projectileBlock'))
        or (p_class='ranger' and key in ('arrowPower','drawSpeed','arrowReach'));
   class_total=greatest(spent*250,coalesce((cx->>p_class)::bigint,0))+delta;
   w=jsonb_set(w,'{classXp}',jsonb_set(cx,array[p_class],to_jsonb(class_total)));
 end if;
 update public.sg_accounts set mastery=jsonb_set(m,'{warrior}',w),revision=revision+1 where id=p_account;
end; $$;

create or replace function public.sg_mastery_spend(p_account uuid,p_skill text)
returns boolean language plpgsql set search_path='' as $$
declare m jsonb; w jsonb; r jsonb; spent bigint; rank bigint; points_xp bigint; skill_class text;
begin
 if p_skill not in ('damage','haste','health','armor','pickup','xp','heal','reach','arc','projectileBlock','arrowPower','drawSpeed','arrowReach') then return false; end if;
 select mastery into m from public.sg_accounts where id=p_account for update;
 w=coalesce(m->'warrior','{"xp":0,"ranks":{}}'::jsonb);
 r=coalesce(w->'ranks','{}'::jsonb);
 skill_class=case when p_skill in ('pickup','health','xp','heal') then 'global' when p_skill in ('arrowPower','drawSpeed','arrowReach') then 'ranger' else 'warrior' end;
 select coalesce(sum(value::bigint),0) into spent from jsonb_each_text(r)
   where (skill_class='global' and key in ('pickup','health','xp','heal'))
      or (skill_class='ranger' and key in ('arrowPower','drawSpeed','arrowReach'))
      or (skill_class='warrior' and key in ('damage','haste','armor','reach','arc','projectileBlock'));
 points_xp=case when skill_class='global' then coalesce((w->>'xp')::bigint,0)
   else greatest(spent*250,coalesce((w->'classXp'->>skill_class)::bigint,0)) end;
 rank=coalesce((r->>p_skill)::bigint,0);
 if rank>=(case when p_skill='projectileBlock' then 20 else 1000 end) or spent>=points_xp/250 then return false; end if;
 w=jsonb_set(w,'{ranks}',jsonb_set(r,array[p_skill],to_jsonb(rank+1)));
 update public.sg_accounts set mastery=jsonb_set(m,'{warrior}',w),revision=revision+1 where id=p_account;
 return true;
end; $$;
revoke all on function public.sg_class_mastery_checkpoint(uuid,uuid,integer,text),public.sg_mastery_spend(uuid,text) from public,anon,authenticated;
grant execute on function public.sg_class_mastery_checkpoint(uuid,uuid,integer,text),public.sg_mastery_spend(uuid,text) to service_role;
notify pgrst, 'reload schema';
commit;
