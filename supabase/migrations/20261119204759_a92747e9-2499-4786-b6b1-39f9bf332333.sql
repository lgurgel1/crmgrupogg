revoke execute on function public.gg_eh_admin(uuid) from public, anon;
revoke execute on function public.gg_tem_acesso(uuid) from public, anon;
revoke execute on function public.gg_eh_membro() from public, anon;
grant execute on function public.gg_eh_admin(uuid) to authenticated;
grant execute on function public.gg_tem_acesso(uuid) to authenticated;
grant execute on function public.gg_eh_membro() to authenticated;
create index if not exists gg_membros_org_idx on public.gg_membros(organizacao_id);