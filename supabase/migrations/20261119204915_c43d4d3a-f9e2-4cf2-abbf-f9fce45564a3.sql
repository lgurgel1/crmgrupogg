create or replace function public.gg_no_escopo(_org uuid)
returns boolean language plpgsql stable set search_path = public as $$
declare h text; begin
  begin
    h := current_setting('request.headers', true)::json->>'x-gg-org';
  exception when others then return true; end;
  if h is null or h !~ '^[0-9a-f-]{36}$' then return true; end if;
  if exists(select 1 from gg_organizacoes where id=h::uuid and consolidadora) then return true; end if;
  return _org = h::uuid;
end $$;
revoke execute on function public.gg_no_escopo(uuid) from public, anon;
grant execute on function public.gg_no_escopo(uuid) to authenticated;

do $$ declare t text; begin
  foreach t in array array['leads_lustro','funis_lustro','clientes_lustro','financeiro_lustro','reunioes_lustro','propostas_lustro','metas_lustro','tarefas_lustro','materiais_lustro','investimento_midia_lustro','closers_lustro','etiquetas_lustro'] loop
    execute format('drop policy gg_acesso on public.%I', t);
    execute format('create policy gg_acesso_leitura on public.%I for select to authenticated using (public.gg_tem_acesso(organizacao_id) and public.gg_no_escopo(organizacao_id))', t);
    execute format('create policy gg_acesso_inserir on public.%I for insert to authenticated with check (public.gg_tem_acesso(organizacao_id))', t);
    execute format('create policy gg_acesso_alterar on public.%I for update to authenticated using (public.gg_tem_acesso(organizacao_id)) with check (public.gg_tem_acesso(organizacao_id))', t);
    execute format('create policy gg_acesso_excluir on public.%I for delete to authenticated using (public.gg_tem_acesso(organizacao_id))', t);
  end loop;
end $$;