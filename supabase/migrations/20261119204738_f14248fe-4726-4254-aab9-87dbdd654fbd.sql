create table public.gg_organizacoes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  nome text not null,
  cor text not null,
  consolidadora boolean not null default false,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
grant select on public.gg_organizacoes to authenticated;
grant all on public.gg_organizacoes to service_role;
alter table public.gg_organizacoes enable row level security;

insert into public.gg_organizacoes (slug,nome,cor,consolidadora) values
 ('grupo-gg','Grupo GG','#5B8CFF',true),('lustro','Lustro','#E31E24',false),('voatech','VoaTech','#F97316',false);

create type public.gg_papel as enum ('gestor','comercial','operacional');

create table public.gg_membros (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  organizacao_id uuid not null references public.gg_organizacoes(id),
  papel public.gg_papel not null,
  criado_em timestamptz not null default now(),
  unique (user_id, organizacao_id)
);
grant select on public.gg_membros to authenticated;
grant all on public.gg_membros to service_role;
alter table public.gg_membros enable row level security;

create table public.gg_user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin_grupo')),
  unique (user_id, role)
);
grant select on public.gg_user_roles to authenticated;
grant all on public.gg_user_roles to service_role;
alter table public.gg_user_roles enable row level security;

create or replace function public.gg_eh_admin(_user uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from gg_user_roles where user_id=_user and role='admin_grupo')
$$;

create or replace function public.gg_tem_acesso(_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    public.gg_eh_admin(auth.uid())
    or exists(select 1 from gg_membros where user_id=auth.uid() and organizacao_id=_org)
  )
$$;

create or replace function public.gg_eh_membro()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (public.gg_eh_admin(auth.uid()) or exists(select 1 from gg_membros where user_id=auth.uid()))
$$;

create policy gg_org_leitura on public.gg_organizacoes for select to authenticated
  using (public.gg_tem_acesso(id) or (consolidadora and public.gg_eh_admin()));
create policy gg_membros_leitura on public.gg_membros for select to authenticated
  using (user_id = auth.uid() or public.gg_eh_admin());
create policy gg_roles_leitura on public.gg_user_roles for select to authenticated
  using (user_id = auth.uid());

-- o usuario atual vira administrador do grupo
insert into public.gg_user_roles (user_id, role) select id,'admin_grupo' from auth.users on conflict do nothing;

-- empresa dona nas tabelas principais; tudo o que existe e novos registros padrao vao para a Lustro
do $$
declare t text; lustro uuid; begin
  select id into lustro from public.gg_organizacoes where slug='lustro';
  foreach t in array array['leads_lustro','funis_lustro','clientes_lustro','financeiro_lustro','reunioes_lustro','propostas_lustro','metas_lustro','tarefas_lustro','materiais_lustro','investimento_midia_lustro','closers_lustro','etiquetas_lustro'] loop
    execute format('alter table public.%I add column organizacao_id uuid references public.gg_organizacoes(id) default %L', t, lustro);
    execute format('update public.%I set organizacao_id=%L where organizacao_id is null', t, lustro);
    execute format('create index on public.%I (organizacao_id)', t);
    execute format('drop policy if exists %I on public.%I', 'auth_all_'||t, t);
    execute format('drop policy if exists %I on public.%I', 'auth_'||t, t);
    execute format('create policy gg_acesso on public.%I for all to authenticated using (public.gg_tem_acesso(organizacao_id)) with check (public.gg_tem_acesso(organizacao_id))', t);
  end loop;
end $$;

-- tabelas filhas seguem o registro principal
drop policy if exists auth_all_interacoes_lustro on public.interacoes_lustro;
create policy gg_acesso on public.interacoes_lustro for all to authenticated
  using (exists(select 1 from leads_lustro l where l.id=lead_id and public.gg_tem_acesso(l.organizacao_id)))
  with check (exists(select 1 from leads_lustro l where l.id=lead_id and public.gg_tem_acesso(l.organizacao_id)));
drop policy if exists auth_all_ligacoes_lustro on public.ligacoes_lustro;
create policy gg_acesso on public.ligacoes_lustro for all to authenticated
  using (exists(select 1 from leads_lustro l where l.id=lead_id and public.gg_tem_acesso(l.organizacao_id)))
  with check (exists(select 1 from leads_lustro l where l.id=lead_id and public.gg_tem_acesso(l.organizacao_id)));
drop policy if exists auth_all_lead_etiquetas_lustro on public.lead_etiquetas_lustro;
create policy gg_acesso on public.lead_etiquetas_lustro for all to authenticated
  using (exists(select 1 from leads_lustro l where l.id=lead_id and public.gg_tem_acesso(l.organizacao_id)))
  with check (exists(select 1 from leads_lustro l where l.id=lead_id and public.gg_tem_acesso(l.organizacao_id)));
drop policy if exists auth_all_etapas_lustro on public.etapas_lustro;
create policy gg_acesso on public.etapas_lustro for all to authenticated
  using (exists(select 1 from funis_lustro f where f.id=funil_id and public.gg_tem_acesso(f.organizacao_id)))
  with check (exists(select 1 from funis_lustro f where f.id=funil_id and public.gg_tem_acesso(f.organizacao_id)));

-- configuracoes de pontuacao e eventos do webhook: so membros do grupo
drop policy if exists auth_all_scoring_regras_lustro on public.scoring_regras_lustro;
create policy gg_acesso on public.scoring_regras_lustro for all to authenticated using (public.gg_eh_membro()) with check (public.gg_eh_membro());
drop policy if exists auth_all_scoring_faixas_lustro on public.scoring_faixas_lustro;
create policy gg_acesso on public.scoring_faixas_lustro for all to authenticated using (public.gg_eh_membro()) with check (public.gg_eh_membro());
drop policy if exists auth_all_webhook_eventos_lustro on public.webhook_eventos_lustro;
create policy gg_acesso on public.webhook_eventos_lustro for all to authenticated using (public.gg_eh_membro()) with check (public.gg_eh_membro());