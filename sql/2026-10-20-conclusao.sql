-- Execute no SQL Editor do Supabase depois do schema inicial.
-- Migração transacional e repetível. Não remove registros existentes.
begin;

-- Acrescenta follow-up sem trocar IDs de etapas referenciadas por leads.
do $$ declare f record; e record; n int; begin
  for f in select id from public.funis_lustro loop
    -- Deslocamento em ordem decrescente evita colisão da chave única de ordem.
    for e in select id, ordem from public.etapas_lustro where funil_id=f.id order by ordem desc loop
      update public.etapas_lustro set ordem=e.ordem+10000 where id=e.id;
    end loop;
    insert into public.etapas_lustro(funil_id,chave,nome,ordem,tipo,limite_atencao_horas,limite_critico_horas)
    values(f.id,'follow_agendamento','Follow-up para agendamento',20001,'aberta',24,72)
    on conflict(funil_id,chave) do update set nome=excluded.nome;
    insert into public.etapas_lustro(funil_id,chave,nome,ordem,tipo,limite_atencao_horas,limite_critico_horas)
    values(f.id,'follow_pos','Follow-up pós reunião',20002,'aberta',72,168)
    on conflict(funil_id,chave) do update set nome=excluded.nome;
    n:=0;
    for e in select id from public.etapas_lustro where funil_id=f.id order by
      case chave when 'novo' then 1 when 'tentando_contato' then 2 when 'contatado' then 3
      when 'confirmando_data' then 4 when 'follow_agendamento' then 5 when 'reuniao_agendada' then 6
      when 'reuniao_realizada' then 7 when 'follow_pos' then 8 when 'no_show' then 9
      when 'ganho' then 10 when 'perdido' then 11 when 'futuro_contato' then 12 else 13 end,ordem loop
      n:=n+1; update public.etapas_lustro set ordem=n where id=e.id;
    end loop;
  end loop;
end $$;

alter table public.clientes_lustro add column if not exists nps numeric check(nps between 0 and 10);
alter table public.tarefas_lustro add column if not exists concluida_em timestamptz;
create unique index if not exists idx_metas_escopo_lustro on public.metas_lustro(periodo,area,indicador,closer_id) nulls not distinct;
create or replace function public.marcar_conclusao_lustro() returns trigger language plpgsql set search_path=public as $$
begin
  if new.status='concluida' and (tg_op='INSERT' or old.status is distinct from 'concluida') then new.concluida_em=now();
  elsif new.status<>'concluida' then new.concluida_em=null; end if;
  return new;
end $$;
drop trigger if exists trg_tarefa_conclusao on public.tarefas_lustro;
create trigger trg_tarefa_conclusao before insert or update on public.tarefas_lustro for each row execute function public.marcar_conclusao_lustro();
update public.tarefas_lustro set concluida_em=atualizado_em where status='concluida' and concluida_em is null;

create table if not exists public.materiais_lustro (
  id uuid primary key default gen_random_uuid(), titulo text not null,
  descricao text, link text, arquivo text, criado_em timestamptz not null default now(),
  check(link is not null or arquivo is not null)
);
alter table public.materiais_lustro enable row level security;
drop policy if exists auth_materiais_lustro on public.materiais_lustro;
create policy auth_materiais_lustro on public.materiais_lustro for all to authenticated using(true) with check(true);
grant select,insert,update,delete on public.materiais_lustro to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('materiais-lustro','materiais-lustro',false,20971520,array['application/pdf','image/png','image/jpeg','application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict(id) do nothing;
drop policy if exists materiais_lustro_storage on storage.objects;
create policy materiais_lustro_storage on storage.objects for all to authenticated using(bucket_id='materiais-lustro') with check(bucket_id='materiais-lustro');

-- O espelho considera todas as reuniões e também exclusões/reagendamentos.
create or replace function public.sincronizar_reuniao_lead_lustro() returns trigger language plpgsql set search_path=public as $$
declare v_lead uuid; begin
  if tg_op='DELETE' then v_lead:=old.lead_id; else v_lead:=new.lead_id; end if;
  if v_lead is not null then
    update leads_lustro set reuniao_em=(select min(inicio) from reunioes_lustro where lead_id=v_lead and status='agendada') where id=v_lead;
  end if;
  if tg_op='UPDATE' and old.lead_id is distinct from new.lead_id and old.lead_id is not null then
    update leads_lustro set reuniao_em=(select min(inicio) from reunioes_lustro where lead_id=old.lead_id and status='agendada') where id=old.lead_id;
  end if;
  if tg_op='DELETE' then return old; end if; return new;
end $$;
drop trigger if exists trg_reunioes_sync on public.reunioes_lustro;
create trigger trg_reunioes_sync after insert or update or delete on public.reunioes_lustro for each row execute function public.sincronizar_reuniao_lead_lustro();

create or replace function public.agendar_reuniao_lustro(p_lead_id uuid,p_closer_id uuid,p_inicio timestamptz,p_fim timestamptz)
returns uuid language plpgsql security invoker set search_path=public as $$
declare l leads_lustro%rowtype; etapa uuid; reuniao uuid; begin
  if auth.uid() is null then raise exception 'Sessão expirada. Entre novamente.'; end if;
  if p_inicio is null or p_fim is null or p_fim<=p_inicio or p_fim-p_inicio>interval '8 hours' then raise exception 'Horário ou duração inválidos.'; end if;
  -- Serializa agendamentos por closer e por lead para impedir conflitos concorrentes.
  perform 1 from closers_lustro where id=p_closer_id and ativo for update;
  if not found then raise exception 'Escolha um closer ativo.'; end if;
  select * into l from leads_lustro where id=p_lead_id for update;
  if not found then raise exception 'Lead não encontrado.'; end if;
  if exists(select 1 from reunioes_lustro where closer_id=p_closer_id and status='agendada' and lead_id is distinct from p_lead_id and inicio<p_fim and fim>p_inicio) then
    raise exception 'Este closer já possui reunião neste horário.';
  end if;
  select id into etapa from etapas_lustro where funil_id=l.funil_id and chave='reuniao_agendada';
  if etapa is null then raise exception 'A etapa de reunião agendada não foi configurada.'; end if;
  update reunioes_lustro set status='cancelada' where lead_id=l.id and status='agendada';
  insert into reunioes_lustro(lead_id,closer_id,titulo,inicio,fim,status)
    values(l.id,p_closer_id,'Reunião com '||l.nome,p_inicio,p_fim,'agendada') returning id into reuniao;
  update leads_lustro set etapa_id=etapa,closer_id=p_closer_id,reuniao_em=p_inicio,proximo_contato_em=null where id=l.id;
  return reuniao;
end $$;

create or replace function public.atualizar_reuniao_lustro(p_reuniao_id uuid,p_status text,p_notas text default null)
returns void language plpgsql security invoker set search_path=public as $$
declare r reunioes_lustro%rowtype; l leads_lustro%rowtype; etapa uuid; begin
  if auth.uid() is null then raise exception 'Sessão expirada.'; end if;
  if p_status not in ('realizada','no_show','cancelada') then raise exception 'Status inválido.'; end if;
  select * into r from reunioes_lustro where id=p_reuniao_id for update;
  if not found then raise exception 'Reunião não encontrada.'; end if;
  if r.status<>'agendada' then raise exception 'Esta reunião já foi finalizada. Atualize a tela.'; end if;
  update reunioes_lustro set status=p_status,notas=coalesce(p_notas,notas) where id=r.id;
  if r.lead_id is not null then
    select * into l from leads_lustro where id=r.lead_id for update;
    select id into etapa from etapas_lustro where funil_id=l.funil_id and chave=case p_status when 'realizada' then 'reuniao_realizada' when 'no_show' then 'no_show' else 'follow_agendamento' end;
    if etapa is not null and not exists(select 1 from etapas_lustro where id=l.etapa_id and tipo in ('ganho','perdido')) then
      update leads_lustro set etapa_id=etapa where id=l.id;
    end if;
    insert into interacoes_lustro(lead_id,tipo,descricao) values(l.id,'reuniao','Reunião: '||p_status||coalesce('. '||p_notas,''));
  end if;
end $$;

create or replace function public.registrar_followup_lustro(p_lead_id uuid,p_etapa_id uuid,p_data date,p_notas text default null)
returns void language plpgsql security invoker set search_path=public as $$
declare l leads_lustro%rowtype; e etapas_lustro%rowtype; begin
  if auth.uid() is null then raise exception 'Sessão expirada.'; end if;
  if p_data is null or p_data<(now() at time zone 'America/Fortaleza')::date then raise exception 'Escolha hoje ou uma data futura.'; end if;
  select * into l from leads_lustro where id=p_lead_id for update;
  if not found then raise exception 'Lead não encontrado.'; end if;
  select * into e from etapas_lustro where id=p_etapa_id and funil_id=l.funil_id and chave in ('follow_agendamento','follow_pos');
  if not found then raise exception 'Etapa de follow-up inválida.'; end if;
  update leads_lustro set etapa_id=e.id,proximo_contato_em=p_data where id=l.id;
  insert into interacoes_lustro(lead_id,tipo,descricao) values(l.id,'nota',e.nome||' em '||to_char(p_data,'DD/MM/YYYY')||coalesce('. '||nullif(p_notas,''),''));
end $$;

create or replace function public.alterar_proposta_lustro(p_proposta_id uuid,p_status text)
returns void language plpgsql security invoker set search_path=public as $$
declare p propostas_lustro%rowtype; begin
  if auth.uid() is null then raise exception 'Sessão expirada.'; end if;
  if p_status not in ('rascunho','enviada','em_analise','aceita','recusada','expirada') then raise exception 'Status inválido.'; end if;
  select * into p from propostas_lustro where id=p_proposta_id for update;
  if not found then raise exception 'Proposta não encontrada.'; end if;
  if p_status in ('enviada','em_analise','aceita') and p.validade<(now() at time zone 'America/Fortaleza')::date then raise exception 'A validade desta proposta venceu.'; end if;
  update propostas_lustro set status=p_status,enviada_em=case when p_status='enviada' then coalesce(enviada_em,now()) else enviada_em end where id=p.id;
  if p.status is distinct from p_status then insert into interacoes_lustro(lead_id,tipo,descricao) values(p.lead_id,'proposta',p.titulo||': '||p_status); end if;
end $$;

-- Validação e trava no lead tornam o fechamento repetido seguro.
create or replace function public.passagem_de_bastao_lustro(p_lead_id uuid,p_plano text,p_valor_mensal numeric,p_valor_fechado numeric,p_inicio date,p_meses int,p_responsavel text,p_briefing text)
returns uuid language plpgsql security invoker set search_path=public as $$
declare l leads_lustro%rowtype; cliente uuid; etapa uuid; i int; begin
  if auth.uid() is null then raise exception 'Sessão expirada.'; end if;
  if p_meses is null or p_meses<1 or p_meses>120 or p_valor_mensal is null or p_valor_mensal<=0 or p_valor_fechado is null or p_valor_fechado<=0 or p_inicio is null or nullif(trim(p_plano),'') is null or nullif(trim(p_responsavel),'') is null or nullif(trim(p_briefing),'') is null then raise exception 'Preencha todos os dados do contrato com valores válidos.'; end if;
  select * into l from leads_lustro where id=p_lead_id for update;
  if not found then raise exception 'Lead não encontrado.'; end if;
  if exists(select 1 from clientes_lustro where lead_id=l.id) then raise exception 'Este lead já possui passagem de bastão.'; end if;
  select id into etapa from etapas_lustro where funil_id=l.funil_id and tipo='ganho' limit 1;
  if etapa is null then raise exception 'Etapa de ganho não configurada.'; end if;
  update leads_lustro set etapa_id=etapa,valor_fechado=p_valor_fechado,proximo_contato_em=null where id=l.id;
  insert into clientes_lustro(lead_id,nome,empresa,telefone,instagram,plano,valor_mensal,inicio_contrato,fim_contrato,status,responsavel,briefing)
    values(l.id,l.nome,l.empresa,l.telefone,l.instagram,p_plano,p_valor_mensal,p_inicio,(p_inicio+make_interval(months=>p_meses))::date,'onboarding',p_responsavel,p_briefing) returning id into cliente;
  for i in 0..p_meses-1 loop
    insert into financeiro_lustro(cliente_id,lead_id,tipo,categoria,descricao,valor,competencia,recorrente)
      values(cliente,l.id,'receita','mensalidade','Mensalidade '||l.nome,p_valor_mensal,(p_inicio+make_interval(months=>i))::date,true);
  end loop;
  insert into interacoes_lustro(lead_id,tipo,descricao) values(l.id,'nota','Passagem de bastão realizada');
  return cliente;
end $$;

create or replace function public.criar_funil_lustro(p_nome text) returns uuid language plpgsql security invoker set search_path=public as $$
declare f uuid; begin
  if auth.uid() is null then raise exception 'Sessão expirada.'; end if;
  if nullif(trim(p_nome),'') is null then raise exception 'Informe o nome do funil.'; end if;
  insert into funis_lustro(nome,padrao,ativo) values(trim(p_nome),false,true) returning id into f;
  insert into etapas_lustro(funil_id,chave,nome,ordem,tipo,limite_atencao_horas,limite_critico_horas)
  select f,v.chave,v.nome,v.ordem,v.tipo,v.atencao,v.critico from (values
    ('novo','Novo',1,'aberta',1,4),('tentando_contato','Tentando contato',2,'aberta',24,48),
    ('contatado','Contatado',3,'aberta',48,96),('confirmando_data','Confirmando data',4,'aberta',24,48),
    ('follow_agendamento','Follow-up para agendamento',5,'aberta',24,72),('reuniao_agendada','Reunião agendada',6,'aberta',null,null),
    ('reuniao_realizada','Reunião realizada',7,'aberta',24,72),('follow_pos','Follow-up pós reunião',8,'aberta',72,168),
    ('no_show','No show',9,'aberta',24,72),('ganho','Ganho',10,'ganho',null,null),
    ('perdido','Perdido',11,'perdido',null,null),('futuro_contato','Futuro contato',12,'neutra',null,null)
  ) as v(chave,nome,ordem,tipo,atencao,critico);
  return f;
end $$;
revoke all on function public.criar_funil_lustro(text) from public,anon;
grant execute on function public.criar_funil_lustro(text) to authenticated;

revoke all on function public.agendar_reuniao_lustro(uuid,uuid,timestamptz,timestamptz) from public,anon;
revoke all on function public.atualizar_reuniao_lustro(uuid,text,text) from public,anon;
revoke all on function public.registrar_followup_lustro(uuid,uuid,date,text) from public,anon;
revoke all on function public.alterar_proposta_lustro(uuid,text) from public,anon;
revoke all on function public.passagem_de_bastao_lustro(uuid,text,numeric,numeric,date,int,text,text) from public,anon;
grant execute on function public.agendar_reuniao_lustro(uuid,uuid,timestamptz,timestamptz),public.atualizar_reuniao_lustro(uuid,text,text),public.registrar_followup_lustro(uuid,uuid,date,text),public.alterar_proposta_lustro(uuid,text),public.passagem_de_bastao_lustro(uuid,text,numeric,numeric,date,int,text,text) to authenticated;

do $$ declare t text; begin
  foreach t in array array['leads_lustro','reunioes_lustro','clientes_lustro','tarefas_lustro','financeiro_lustro','propostas_lustro','metas_lustro','investimento_midia_lustro','materiais_lustro','closers_lustro'] loop
    if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then execute format('alter publication supabase_realtime add table public.%I',t); end if;
  end loop;
end $$;
notify pgrst,'reload schema';
commit;
