create table public.gg_contratos (
  id uuid primary key default gen_random_uuid(),
  organizacao_id uuid not null references public.gg_organizacoes(id),
  cliente_id uuid references public.clientes_lustro(id),
  lead_id uuid references public.leads_lustro(id),
  tipo text not null check (tipo in ('mrr','tcv')),
  titulo text not null,
  valor_mensal numeric,
  valor_total numeric,
  parcelas integer not null default 1,
  inicio date not null,
  fim date,
  fechado_em date not null default current_date,
  dia_vencimento integer default 10,
  responsavel_comercial text,
  responsavel_conta text,
  status text not null default 'ativo' check (status in ('ativo','renovacao','renovado','cancelado','finalizado')),
  cancelado_em date,
  forma_pagamento text,
  link_contrato text,
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
grant select, insert, update, delete on public.gg_contratos to authenticated;
grant all on public.gg_contratos to service_role;
alter table public.gg_contratos enable row level security;
create policy "contratos ver" on public.gg_contratos for select to authenticated using (gg_tem_acesso(organizacao_id) and gg_no_escopo(organizacao_id));
create policy "contratos criar" on public.gg_contratos for insert to authenticated with check (gg_tem_acesso(organizacao_id));
create policy "contratos editar" on public.gg_contratos for update to authenticated using (gg_tem_acesso(organizacao_id)) with check (gg_tem_acesso(organizacao_id));
create policy "contratos apagar" on public.gg_contratos for delete to authenticated using (gg_eh_admin(auth.uid()));
create trigger gg_contratos_org before insert on public.gg_contratos for each row execute function public.gg_definir_org();
create trigger gg_contratos_atualizado before update on public.gg_contratos for each row execute function public.set_atualizado_em_lustro();

create table public.gg_recebiveis (
  id uuid primary key default gen_random_uuid(),
  contrato_id uuid not null references public.gg_contratos(id) on delete cascade,
  organizacao_id uuid not null references public.gg_organizacoes(id),
  numero integer not null default 1,
  vencimento date not null,
  valor numeric not null,
  valor_recebido numeric not null default 0,
  recebido_em date,
  status text not null default 'pendente' check (status in ('pendente','pago','parcial','cancelado')),
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (contrato_id, numero)
);
grant select, insert, update, delete on public.gg_recebiveis to authenticated;
grant all on public.gg_recebiveis to service_role;
alter table public.gg_recebiveis enable row level security;
create policy "recebiveis ver" on public.gg_recebiveis for select to authenticated using (gg_tem_acesso(organizacao_id) and gg_no_escopo(organizacao_id));
create policy "recebiveis criar" on public.gg_recebiveis for insert to authenticated with check (gg_tem_acesso(organizacao_id));
create policy "recebiveis editar" on public.gg_recebiveis for update to authenticated using (gg_tem_acesso(organizacao_id)) with check (gg_tem_acesso(organizacao_id));
create policy "recebiveis apagar" on public.gg_recebiveis for delete to authenticated using (gg_eh_admin(auth.uid()));
create trigger gg_recebiveis_atualizado before update on public.gg_recebiveis for each row execute function public.set_atualizado_em_lustro();

create table public.gg_despesas (
  id uuid primary key default gen_random_uuid(),
  organizacao_id uuid not null references public.gg_organizacoes(id),
  natureza text not null check (natureza in ('fixa','variavel')),
  categoria text not null,
  descricao text not null,
  valor numeric not null,
  data date not null,
  recorrente boolean not null default false,
  origem_id uuid references public.gg_despesas(id),
  status text not null default 'pendente' check (status in ('pendente','pago','cancelado')),
  pago_em date,
  responsavel text,
  forma_pagamento text,
  cliente_id uuid references public.clientes_lustro(id),
  comprovante text,
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (origem_id, data)
);
grant select, insert, update, delete on public.gg_despesas to authenticated;
grant all on public.gg_despesas to service_role;
alter table public.gg_despesas enable row level security;
create policy "despesas ver" on public.gg_despesas for select to authenticated using (gg_tem_acesso(organizacao_id) and gg_no_escopo(organizacao_id));
create policy "despesas criar" on public.gg_despesas for insert to authenticated with check (gg_tem_acesso(organizacao_id));
create policy "despesas editar" on public.gg_despesas for update to authenticated using (gg_tem_acesso(organizacao_id)) with check (gg_tem_acesso(organizacao_id));
create policy "despesas apagar" on public.gg_despesas for delete to authenticated using (gg_eh_admin(auth.uid()));
create trigger gg_despesas_atualizado before update on public.gg_despesas for each row execute function public.set_atualizado_em_lustro();

create table public.gg_rateios (
  id uuid primary key default gen_random_uuid(),
  despesa_id uuid not null references public.gg_despesas(id) on delete cascade,
  organizacao_id uuid not null references public.gg_organizacoes(id),
  valor numeric not null check (valor >= 0),
  criado_em timestamptz not null default now(),
  unique (despesa_id, organizacao_id)
);
grant select, insert, update, delete on public.gg_rateios to authenticated;
grant all on public.gg_rateios to service_role;
alter table public.gg_rateios enable row level security;
create policy "rateios ver" on public.gg_rateios for select to authenticated using (gg_tem_acesso(organizacao_id) and gg_no_escopo(organizacao_id));
create policy "rateios gerir" on public.gg_rateios for all to authenticated using (gg_eh_admin(auth.uid())) with check (gg_eh_admin(auth.uid()));

create index on public.gg_contratos(organizacao_id);
create index on public.gg_recebiveis(contrato_id);
create index on public.gg_recebiveis(vencimento);
create index on public.gg_despesas(data);
create index on public.gg_rateios(despesa_id);