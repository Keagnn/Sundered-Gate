create or replace function public.sg_purchase(p_account uuid,p_ability text)
returns boolean language plpgsql set search_path = '' as $$
declare price integer;
begin
  price=case p_ability when 'ranger_obsidian' then 400 when 'ranger_crimson' then 400 when 'ranger_frost' then 400 when 'warrior_obsidian' then 400 when 'warrior_royal' then 400 when 'warrior_emerald' then 400 when 'void_arrow' then 1000 when 'arrowrain' then 250 when 'whirlwind' then 250 when 'aegis' then 350 when 'rift' then 1000 else null end;
  if price is null then return false; end if;
  update public.sg_accounts set gold=gold-price,unlocked=array_append(unlocked,p_ability),revision=revision+1
    where id=p_account and gold>=price and not(p_ability=any(unlocked));
  return found;
end; $$;
revoke all on function public.sg_purchase(uuid,text) from public,anon,authenticated;
grant execute on function public.sg_purchase(uuid,text) to service_role;
