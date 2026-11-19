create or replace function public.gg_definir_org()
returns trigger language plpgsql set search_path = public as $$
declare h text; org uuid; begin
  begin
    h := current_setting('request.headers', true)::json->>'x-gg-org';
  exception when others then h := null; end;
  if h is not null and h ~ '^[0-9a-f-]{36}$' then
    org := h::uuid;
    if exists(select 1 from gg_organizacoes where id=org and not consolidadora) and gg_tem_acesso(org) then
      new.organizacao_id := org;
    end if;
  end if;
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['leads_lustro','funis_lustro','clientes_lustro','financeiro_lustro','reunioes_lustro','propostas_lustro','metas_lustro','tarefas_lustro','materiais_lustro','investimento_midia_lustro','closers_lustro','etiquetas_lustro'] loop
    execute format('create trigger trg_gg_org before insert on public.%I for each row execute function public.gg_definir_org()', t);
  end loop;
end $$;

-- clientes e financeiro criados a partir de um lead herdam a empresa do lead
create or replace function public.gg_herdar_org_lead()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.lead_id is not null then
    select organizacao_id into new.organizacao_id from leads_lustro where id=new.lead_id;
  end if;
  return new;
end $$;
create trigger trg_gg_org_lead after insert on public.clientes_lustro for each row execute function public.gg_herdar_org_lead();
drop trigger trg_gg_org_lead on public.clientes_lustro;
create trigger trg_zz_gg_org_lead before insert on public.clientes_lustro for each row execute function public.gg_herdar_org_lead();
create trigger trg_zz_gg_org_lead before insert on public.financeiro_lustro for each row execute function public.gg_herdar_org_lead();
create trigger trg_zz_gg_org_lead before insert on public.reunioes_lustro for each row execute function public.gg_herdar_org_lead();
create trigger trg_zz_gg_org_lead before insert on public.propostas_lustro for each row execute function public.gg_herdar_org_lead();