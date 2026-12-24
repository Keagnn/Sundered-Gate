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
        or (p_class='ranger' and key in ('arrowPower','drawSpeed','arrowReach'))
        or (p_class='sorcerer' and key in ('arcaneAffinity','spellweaver','arcaneReach','spellAmplification'));
   class_total=greatest(spent*250,coalesce((cx->>p_class)::bigint,0))+delta;
   w=jsonb_set(w,'{classXp}',jsonb_set(cx,array[p_class],to_jsonb(class_total)));
 end if;
 update public.sg_accounts set mastery=jsonb_set(m,'{warrior}',w),revision=revision+1 where id=p_account;
end; $$;

create or replace function public.sg_mastery_spend(p_account uuid,p_skill text)
returns boolean language plpgsql set search_path='' as $$
declare m jsonb; w jsonb; r jsonb; spent bigint; rank bigint; points_xp bigint; skill_class text;
begin
 if p_skill not in ('damage','haste','health','armor','pickup','xp','heal','reach','arc','projectileBlock','arrowPower','drawSpeed','arrowReach','arcaneAffinity','spellweaver','arcaneReach','spellAmplification') then return false; end if;
 select mastery into m from public.sg_accounts where id=p_account for update;
 w=coalesce(m->'warrior','{"xp":0,"ranks":{}}'::jsonb);
 r=coalesce(w->'ranks','{}'::jsonb);
 skill_class=case when p_skill in ('pickup','health','xp','heal') then 'global' when p_skill in ('arrowPower','drawSpeed','arrowReach') then 'ranger' when p_skill in ('arcaneAffinity','spellweaver','arcaneReach','spellAmplification') then 'sorcerer' else 'warrior' end;
 select coalesce(sum(value::bigint),0) into spent from jsonb_each_text(r)
   where (skill_class='global' and key in ('pickup','health','xp','heal'))
      or (skill_class='ranger' and key in ('arrowPower','drawSpeed','arrowReach'))
      or (skill_class='warrior' and key in ('damage','haste','armor','reach','arc','projectileBlock'))
      or (skill_class='sorcerer' and key in ('arcaneAffinity','spellweaver','arcaneReach','spellAmplification'));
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
