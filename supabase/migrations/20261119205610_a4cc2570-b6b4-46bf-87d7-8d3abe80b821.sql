alter table public.gg_rateios add column if not exists data date;
create index if not exists gg_rateios_org_idx on public.gg_rateios(organizacao_id);
create index if not exists gg_recebiveis_org_idx on public.gg_recebiveis(organizacao_id);
create index if not exists gg_despesas_org_idx on public.gg_despesas(organizacao_id);
create index if not exists gg_contratos_cliente_idx on public.gg_contratos(cliente_id);
create index if not exists gg_contratos_lead_idx on public.gg_contratos(lead_id);
create index if not exists gg_despesas_cliente_idx on public.gg_despesas(cliente_id);