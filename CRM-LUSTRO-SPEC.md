# CRM Lustro

Especificação completa para construção do zero.

---

## 1. Contexto

A Lustro é uma assessoria de marketing que atende exclusivamente estética automotiva no Brasil. O método comercial se chama Método Alto Brilho.

Os leads chegam de tráfego pago (Meta) para um formulário no Respondi. O Respondi dispara um webhook, o lead entra pontuado no CRM, e o time comercial trabalha o funil até a reunião e o fechamento. Depois do fechamento, o cliente passa para o operacional através da passagem de bastão.

Este sistema é o painel único da operação: comercial, propostas, operacional, marketing e financeiro.

**O que ele faz:** recebe e pontua leads automaticamente, organiza o funil em kanban, controla agenda de reuniões por closer, calcula métricas de aquisição, gerencia propostas, faz a passagem para o operacional e consolida o financeiro.

**O que ele não faz nesta versão:** assistente de IA, módulo de marketing e RH. Esses entram como telas de "em breve".

---

## 2. Stack

- Next.js 15, App Router, TypeScript
- Supabase para banco, autenticação, realtime e storage
- Tailwind CSS
- shadcn/ui como base de componentes
- dnd-kit para o kanban
- framer-motion para transições
- react-hook-form e zod
- date-fns com locale pt-BR
- recharts para gráficos
- Deploy na Vercel

Variáveis de ambiente:
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
RESPONDI_WEBHOOK_TOKEN
```

---

## 3. Identidade visual

Esta é a identidade da Lustro e deve ser seguida à risca. Não usar azul, roxo nem gradiente colorido.

```css
:root{
  --bg:#050506;        /* fundo principal */
  --bg-soft:#0c0c0e;   /* cards e superfícies */
  --bg-card:#101013;   /* cards elevados */
  --line:#1e1e22;      /* bordas */
  --line-soft:#141418; /* divisores internos */
  --red:#E31E24;       /* cor de destaque, única */
  --text:#EDEDEF;      /* texto principal */
  --muted:#8A8A92;     /* texto secundário */
  --dim:#5C5C64;       /* rótulos e labels */
}
```

**Tipografia**
- Corpo, interface, números: **Nunito** (300, 400, 600, 700, 800)
- Títulos de página e números grandes de dashboard: **Playfair Display** (500, 700), com itálico usado como acento
- Google Fonts, com fallback real declarado

**Regras de estilo**
- Tema escuro fixo. Não construir modo claro.
- Uma cor de destaque só. Hierarquia vem de peso tipográfico e espaço em branco, nunca de múltiplas cores.
- Labels de seção em maiúsculas, `letter-spacing: .18em`, tamanho 11px, cor `--dim`.
- Cantos arredondados de 6 a 8px. Sombra apenas em elemento levantado ou flutuante.
- Números de dashboard em `font-variant-numeric: tabular-nums`.
- Estado vazio sempre com uma frase útil, nunca card em branco.
- Cores semânticas permitidas apenas em indicadores de resultado: verde `#22C55E` para positivo, âmbar `#F59E0B` para atenção, e o vermelho da marca para negativo. Nunca como cor de interface.

**Proibido em toda a interface e em todo o texto gerado:** travessão, o hífen longo. Usar vírgula, ponto ou dois pontos.

---

## 4. Schema do banco

Rodar no SQL Editor do Supabase na ordem abaixo.

**Convenção obrigatória:** toda tabela deste projeto termina em `_lustro`. O banco é compartilhado com outros projetos, então nenhum nome genérico pode ficar sem o sufixo. Isso vale para tabelas criadas depois desta especificação também.

```sql
-- ============================================================
-- ESTRUTURA DE FUNIL
-- ============================================================

create table funis_lustro (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  padrao boolean not null default false,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

insert into funis_lustro (nome, padrao) values ('Funil Respondi', true);

create table etapas_lustro (
  id uuid primary key default gen_random_uuid(),
  funil_id uuid not null references funis_lustro(id) on delete cascade,
  chave text not null,
  nome text not null,
  ordem int not null,
  tipo text not null default 'aberta'
    check (tipo in ('aberta','ganho','perdido','neutra')),
  limite_atencao_horas int,
  limite_critico_horas int,
  unique (funil_id, chave),
  unique (funil_id, ordem)
);

insert into etapas_lustro (funil_id, chave, nome, ordem, tipo, limite_atencao_horas, limite_critico_horas)
select id, v.chave, v.nome, v.ordem, v.tipo, v.atencao, v.critico
from funis_lustro, (values
  ('novo',              'Novo',                     1,  'aberta',  1,   4),
  ('tentando_contato',  'Tentando contato',         2,  'aberta',  24,  48),
  ('contatado',         'Contatado',                3,  'aberta',  48,  96),
  ('confirmando_data',  'Confirmando data',         4,  'aberta',  24,  48),
  ('reuniao_agendada',  'Reunião agendada',         5,  'aberta',  null, null),
  ('reuniao_realizada', 'Reunião realizada',        6,  'aberta',  24,  72),
  ('follow_pos',        'Follow pós reunião',       7,  'aberta',  72,  168),
  ('no_show',           'No show',                  8,  'aberta',  24,  72),
  ('ganho',             'Ganho',                    9,  'ganho',   null, null),
  ('perdido',           'Perdido',                 10,  'perdido', null, null),
  ('futuro_contato',    'Futuro contato',          11,  'neutra',  null, null)
) as v(chave, nome, ordem, tipo, atencao, critico)
where funis_lustro.padrao = true;

-- ============================================================
-- PESSOAS
-- ============================================================

create table closers_lustro (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  email text unique,
  cor text not null default '#E31E24',
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- ============================================================
-- PONTUAÇÃO
-- ============================================================
-- Nota de 0 a 10, vinda de dois critérios apenas: faturamento mensal e
-- disposição a investir. Regras editáveis em /configuracoes. O webhook e o
-- cadastro manual leem daqui. Nenhum dos dois calcula nota por conta própria.

create table scoring_regras_lustro (
  id uuid primary key default gen_random_uuid(),
  campo text not null,          -- faturamento | disposicao
  valor text not null,          -- texto exato da opção no formulário
  pontos int not null,
  ativo boolean not null default true,
  unique (campo, valor)
);

-- O texto de cada valor precisa bater caractere por caractere com o que o
-- Respondi manda, acento e sinal incluídos. Sem casar, a regra não soma e o
-- lead pontua zero em silêncio.
-- O delete deixa o bloco repetível: em banco novo não faz nada, e em banco já
-- populado repovoa sem esbarrar no unique (campo, valor).
delete from scoring_regras_lustro;

insert into scoring_regras_lustro (campo, valor, pontos) values
  ('faturamento','Até R$20.000',         0),
  ('faturamento','R$20.000 a R$30.000',  2),
  ('faturamento','R$30.000 a R$50.000',  5),
  ('faturamento','R$50.000 a R$70.000',  6),
  ('faturamento','R$70.000 a R$100.000', 7),
  ('faturamento','+R$100.000',           8),
  ('disposicao','Sim',                   2),
  ('disposicao','Não',                   0);

create table scoring_faixas_lustro (
  id uuid primary key default gen_random_uuid(),
  categoria text not null unique check (categoria in ('A','B','C','D','E')),
  pontos_min int not null,
  pontos_max int not null,
  cor text not null
);

delete from scoring_faixas_lustro;

insert into scoring_faixas_lustro (categoria, pontos_min, pontos_max, cor) values
  ('A', 7, 8, '#22C55E'),
  ('B', 5, 6, '#F59E0B'),
  ('C', 3, 4, '#E31E24'),
  ('D', 1, 2, '#5C5C64'),
  ('E', 0, 0, '#5C5C64');

-- E divide o cinza com D de propósito. A escala tem cinco letras, mas só
-- quatro níveis de atenção visual.

-- ============================================================
-- LEADS
-- ============================================================

create table leads_lustro (
  id uuid primary key default gen_random_uuid(),

  -- identificação
  nome text not null,
  telefone text,
  email text,
  instagram text,
  empresa text,

  -- funil
  funil_id uuid not null references funis_lustro(id),
  etapa_id uuid not null references etapas_lustro(id),
  etapa_alterada_em timestamptz not null default now(),
  closer_id uuid references closers_lustro(id),

  -- qualificação
  pontuacao int not null default 0,
  categoria text check (categoria in ('A','B','C','D','E') or categoria is null),
  qualificado boolean not null default false,
  faturamento_faixa text,
  faturamento_valor numeric(12,2),
  disposicao text check (disposicao in ('disposto','nao_disposto','nao_informado')
                         or disposicao is null),
  ja_investe text,              -- informativo, não entra na pontuação
  segmento text,                -- informativo, não entra na pontuação

  -- comercial
  valor_negociacao numeric(12,2),
  valor_fechado numeric(12,2),
  motivo_perda text,
  briefing_closer text,
  observacoes text,
  proximo_contato_em date,

  -- reunião (espelho do agendamento ativo, para leitura rápida no card)
  reuniao_em timestamptz,

  -- origem
  origem text,
  origem_texto text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  campaign_name text,
  adset_name text,
  ad_name text,

  -- formulário cru
  respostas jsonb not null default '{}'::jsonb,
  payload_bruto jsonb,

  recebido_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table etiquetas_lustro (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique,
  cor text not null default '#E31E24'
);

create table lead_etiquetas_lustro (
  lead_id uuid not null references leads_lustro(id) on delete cascade,
  etiqueta_id uuid not null references etiquetas_lustro(id) on delete cascade,
  primary key (lead_id, etiqueta_id)
);

create table ligacoes_lustro (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads_lustro(id) on delete cascade,
  atendeu boolean not null,
  descricao text,
  closer_id uuid references closers_lustro(id),
  criado_em timestamptz not null default now()
);

create table interacoes_lustro (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads_lustro(id) on delete cascade,
  tipo text not null check (tipo in ('criacao','etapa','nota','ligacao','reuniao','proposta')),
  de text,
  para text,
  descricao text,
  usuario text,
  criado_em timestamptz not null default now()
);

-- ============================================================
-- AGENDA
-- ============================================================

create table reunioes_lustro (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads_lustro(id) on delete set null,
  closer_id uuid references closers_lustro(id),
  titulo text not null,
  inicio timestamptz not null,
  fim timestamptz not null,
  status text not null default 'agendada'
    check (status in ('agendada','realizada','no_show','cancelada')),
  link_reuniao text,
  notas text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ============================================================
-- PROPOSTAS
-- ============================================================

create table propostas_lustro (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads_lustro(id) on delete cascade,
  titulo text not null,
  valor numeric(12,2) not null,
  plano text,
  status text not null default 'rascunho'
    check (status in ('rascunho','enviada','em_analise','aceita','recusada','expirada')),
  enviada_em timestamptz,
  validade date,
  link text,
  observacoes text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ============================================================
-- OPERACIONAL
-- ============================================================

create table clientes_lustro (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads_lustro(id) on delete set null,
  nome text not null,
  empresa text,
  telefone text,
  instagram text,
  cidade text,
  plano text,
  valor_mensal numeric(12,2),
  inicio_contrato date,
  fim_contrato date,
  status text not null default 'onboarding'
    check (status in ('onboarding','ativo','pausado','encerrado')),
  responsavel text,
  briefing text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table tarefas_lustro (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references clientes_lustro(id) on delete cascade,
  titulo text not null,
  descricao text,
  status text not null default 'a_fazer'
    check (status in ('a_fazer','fazendo','revisao','concluida')),
  prioridade text check (prioridade in ('alta','media','baixa') or prioridade is null),
  prazo date,
  responsavel text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- ============================================================
-- FINANCEIRO E MÍDIA
-- ============================================================

create table financeiro_lustro (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references clientes_lustro(id) on delete set null,
  lead_id uuid references leads_lustro(id) on delete set null,
  tipo text not null check (tipo in ('receita','despesa')),
  categoria text,
  descricao text not null,
  valor numeric(12,2) not null,
  competencia date not null,
  pago_em date,
  recorrente boolean not null default false,
  cancelado boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table investimento_midia_lustro (
  id uuid primary key default gen_random_uuid(),
  data date not null,
  valor numeric(12,2) not null,
  plataforma text not null default 'meta',
  campanha text,
  criado_em timestamptz not null default now()
);

-- ============================================================
-- METAS
-- ============================================================

create table metas_lustro (
  id uuid primary key default gen_random_uuid(),
  area text not null check (area in ('comercial','operacional','marketing','financeiro_lustro')),
  indicador text not null,      -- reunioes_agendadas | vendas | faturamento | nps | leads_lustro | cpl
  periodo date not null,        -- primeiro dia do mês
  alvo numeric(12,2) not null,
  closer_id uuid references closers_lustro(id),
  criado_em timestamptz not null default now(),
  unique (area, indicador, periodo, closer_id)
);

-- ============================================================
-- WEBHOOK
-- ============================================================

create table webhook_eventos_lustro (
  id uuid primary key default gen_random_uuid(),
  origem text not null default 'respondi',
  payload jsonb not null,
  processado boolean not null default false,
  lead_id uuid references leads_lustro(id) on delete set null,
  erro text,
  criado_em timestamptz not null default now()
);

-- ============================================================
-- ÍNDICES
-- ============================================================

create index idx_leads_etapa on leads_lustro(etapa_id);
create index idx_leads_funil on leads_lustro(funil_id);
create index idx_leads_recebido on leads_lustro(recebido_em desc);
create index idx_leads_closer on leads_lustro(closer_id);
create index idx_leads_categoria on leads_lustro(categoria);
create index idx_leads_campanha on leads_lustro(utm_campaign);
create index idx_leads_anuncio on leads_lustro(ad_name);
create index idx_leads_proximo_contato on leads_lustro(proximo_contato_em)
  where proximo_contato_em is not null;
create index idx_leads_telefone on leads_lustro(telefone);
create index idx_interacoes_lead on interacoes_lustro(lead_id, criado_em desc);
create index idx_ligacoes_lead on ligacoes_lustro(lead_id, criado_em desc);
create index idx_reunioes_inicio on reunioes_lustro(inicio);
create index idx_reunioes_closer on reunioes_lustro(closer_id, inicio);
create index idx_propostas_lead on propostas_lustro(lead_id);
create index idx_financeiro_competencia on financeiro_lustro(competencia desc)
  where cancelado = false;
create index idx_tarefas_cliente on tarefas_lustro(cliente_id, status);

-- ============================================================
-- TRIGGERS
-- ============================================================

create or replace function set_atualizado_em_lustro()
returns trigger language plpgsql as $$
begin
  new.atualizado_em = now();
  return new;
end $$;

create trigger trg_leads_upd before update on leads_lustro
  for each row execute function set_atualizado_em_lustro();
create trigger trg_reunioes_upd before update on reunioes_lustro
  for each row execute function set_atualizado_em_lustro();
create trigger trg_propostas_upd before update on propostas_lustro
  for each row execute function set_atualizado_em_lustro();
create trigger trg_clientes_upd before update on clientes_lustro
  for each row execute function set_atualizado_em_lustro();
create trigger trg_tarefas_upd before update on tarefas_lustro
  for each row execute function set_atualizado_em_lustro();
create trigger trg_financeiro_upd before update on financeiro_lustro
  for each row execute function set_atualizado_em_lustro();

-- histórico de mudança de etapa
create or replace function registrar_mudanca_etapa_lustro()
returns trigger language plpgsql as $$
declare
  v_de text; v_para text;
begin
  if new.etapa_id is distinct from old.etapa_id then
    new.etapa_alterada_em = now();
    select nome into v_de   from etapas_lustro where id = old.etapa_id;
    select nome into v_para from etapas_lustro where id = new.etapa_id;
    insert into interacoes_lustro (lead_id, tipo, de, para)
    values (new.id, 'etapa', v_de, v_para);
  end if;
  return new;
end $$;

create trigger trg_leads_etapa before update on leads_lustro
  for each row execute function registrar_mudanca_etapa_lustro();

create or replace function registrar_criacao_lead_lustro()
returns trigger language plpgsql as $$
begin
  insert into interacoes_lustro (lead_id, tipo, descricao)
  values (new.id, 'criacao', coalesce(new.ad_name, new.origem, 'Lead criado'));
  return new;
end $$;

create trigger trg_leads_criacao after insert on leads_lustro
  for each row execute function registrar_criacao_lead_lustro();

-- espelha a reunião ativa no lead, para o card do kanban
create or replace function sincronizar_reuniao_lead_lustro()
returns trigger language plpgsql as $$
begin
  if new.lead_id is not null then
    if new.status = 'agendada' then
      update leads_lustro set reuniao_em = new.inicio where id = new.lead_id;
    elsif new.status in ('cancelada','no_show') then
      update leads_lustro set reuniao_em = null where id = new.lead_id;
    end if;
  end if;
  return new;
end $$;

create trigger trg_reunioes_sync after insert or update on reunioes_lustro
  for each row execute function sincronizar_reuniao_lead_lustro();

-- ============================================================
-- FUNÇÕES
-- ============================================================

-- Calcula pontuação e categoria a partir das regras da tabela.
-- Dois critérios apenas, faturamento e disposição. Os parâmetros p_ja_investe
-- e p_segmento continuam na assinatura por compatibilidade e são ignorados.
--
-- A disposição é condicional. O formulário do Respondi só faz essa pergunta
-- para quem marca uma das duas faixas de faturamento de baixo, então nas
-- quatro de cima ela chega vazia. Somar zero ali puniria justamente quem
-- fatura mais, por isso a disposição só entra na conta quando o faturamento
-- vale 2 pontos ou menos. Máximo possível: 8.
--
-- Qualificado é categoria A ou B e disposição diferente de Não. Com o
-- faturamento alto a disposição chega nula, e nulo não é Não, então esse lead
-- qualifica. Quem responde Não nunca qualifica.
create or replace function calcular_pontuacao_lustro(
  p_faturamento text,
  p_disposicao  text,
  p_ja_investe  text default null,
  p_segmento    text default null
) returns table (pontos int, categoria text, qualificado boolean)
language plpgsql as $$
declare
  v_fat int := 0;
  v_disp int := 0;
  v_pontos int := 0;
  v_cat text;
begin
  select coalesce(max(r.pontos),0) into v_fat
  from scoring_regras_lustro r
  where r.ativo and r.campo = 'faturamento' and r.valor = p_faturamento;

  -- a disposição só é perguntada nas duas faixas de baixo, então só soma lá
  if v_fat <= 2 then
    select coalesce(max(r.pontos),0) into v_disp
    from scoring_regras_lustro r
    where r.ativo and r.campo = 'disposicao' and r.valor = p_disposicao;
  end if;

  v_pontos := v_fat + v_disp;

  select f.categoria into v_cat
  from scoring_faixas_lustro f
  where v_pontos between f.pontos_min and f.pontos_max
  limit 1;

  v_cat := coalesce(v_cat, 'E');

  return query select
    v_pontos,
    v_cat,
    (v_cat in ('A','B') and p_disposicao is distinct from 'Não')::boolean;
end $$;

-- Fecha o lead: move para ganho, cria cliente e lança a receita, atomicamente.
create or replace function passagem_de_bastao_lustro(
  p_lead_id uuid,
  p_plano text,
  p_valor_mensal numeric,
  p_valor_fechado numeric,
  p_inicio date,
  p_meses int,
  p_responsavel text,
  p_briefing text
) returns uuid language plpgsql as $$
declare
  v_lead leads_lustro%rowtype;
  v_cliente_id uuid;
  v_etapa_ganho uuid;
  i int;
begin
  select * into v_lead from leads_lustro where id = p_lead_id;

  select id into v_etapa_ganho from etapas_lustro
   where funil_id = v_lead.funil_id and tipo = 'ganho' limit 1;

  update leads_lustro
     set etapa_id = v_etapa_ganho, valor_fechado = p_valor_fechado
   where id = p_lead_id;

  insert into clientes_lustro (lead_id, nome, empresa, telefone, instagram,
                        plano, valor_mensal, inicio_contrato,
                        fim_contrato, status, responsavel, briefing)
  values (p_lead_id, v_lead.nome, v_lead.empresa, v_lead.telefone, v_lead.instagram,
          p_plano, p_valor_mensal, p_inicio,
          (p_inicio + (p_meses || ' months')::interval)::date,
          'onboarding', p_responsavel, p_briefing)
  returning id into v_cliente_id;

  for i in 0..(p_meses - 1) loop
    insert into financeiro_lustro (cliente_id, lead_id, tipo, categoria, descricao,
                            valor, competencia, recorrente)
    values (v_cliente_id, p_lead_id, 'receita', 'mensalidade',
            'Mensalidade ' || v_lead.nome,
            p_valor_mensal,
            (p_inicio + (i || ' months')::interval)::date, true);
  end loop;

  insert into interacoes_lustro (lead_id, tipo, descricao)
  values (p_lead_id, 'nota', 'Passagem de bastão realizada');

  return v_cliente_id;
end $$;

-- ============================================================
-- RLS
-- ============================================================
-- Acesso interno. Todo usuário autenticado enxerga tudo.

alter table funis_lustro enable row level security;
alter table etapas_lustro enable row level security;
alter table closers_lustro enable row level security;
alter table scoring_regras_lustro enable row level security;
alter table scoring_faixas_lustro enable row level security;
alter table leads_lustro enable row level security;
alter table etiquetas_lustro enable row level security;
alter table lead_etiquetas_lustro enable row level security;
alter table ligacoes_lustro enable row level security;
alter table interacoes_lustro enable row level security;
alter table reunioes_lustro enable row level security;
alter table propostas_lustro enable row level security;
alter table clientes_lustro enable row level security;
alter table tarefas_lustro enable row level security;
alter table financeiro_lustro enable row level security;
alter table investimento_midia_lustro enable row level security;
alter table metas_lustro enable row level security;
alter table webhook_eventos_lustro enable row level security;

do $$
declare t text;
begin
  foreach t in array array['funis_lustro','etapas_lustro','closers_lustro','scoring_regras_lustro','scoring_faixas_lustro',
                           'leads_lustro','etiquetas_lustro','lead_etiquetas_lustro','ligacoes_lustro','interacoes_lustro',
                           'reunioes_lustro','propostas_lustro','clientes_lustro','tarefas_lustro','financeiro_lustro',
                           'investimento_midia_lustro','metas_lustro','webhook_eventos_lustro']
  loop
    execute format(
      'create policy "auth_all_%s" on %I for all to authenticated using (true) with check (true)',
      t, t);
  end loop;
end $$;
```

---

## 5. Rotas

```
/login

/                        Visão geral
/crm                     Funil de leads (kanban)
/agenda                  Agenda comercial
/metricas                Métricas comerciais
/assistente              Assistente IA (em breve)
/metas/comercial         Metas comerciais

/propostas/apresentacao  Apresentação comercial
/propostas               Gerenciador de propostas
/propostas/bastao        Passagem de bastão

/operacional             Operacional
/operacional/clientes    Novos clientes
/metas/operacional       Metas operacionais

/marketing               Marketing (em breve)
/metas/marketing         Metas de marketing (em breve)

/financeiro              Financeiro
/metas/financeiro        Metas financeiras

/configuracoes           Closers, etiquetas, funis e regras de pontuação

/api/webhook/respondi    Entrada de leads
```

Middleware protege tudo exceto `/login` e a rota de webhook.

---

## 6. Layout base

**Sidebar fixa à esquerda**, recolhível, com a marca Lustro no topo e o texto "PAINEL" abaixo em `--dim`, maiúsculas, tracking largo.

Grupos da sidebar, nesta ordem e com rótulo de seção em maiúsculas:

```
Visão geral

COMERCIAL
  Funil de leads (CRM)
  Agenda
  Métricas
  Assistente IA
  Metas comerciais

PROPOSTAS
  Apresentação comercial
  Gerenciador de propostas
  Passagem de bastão

OPERACIONAL
  Operacional
  Novos clientes
  Metas operacionais

MARKETING
  Marketing
  Metas de marketing

FINANCEIRO
  Financeiro
  Metas financeiras

Configurações
```

Item ativo marcado com barra vertical vermelha de 2px à esquerda e texto em `--text`. Os demais em `--muted`.

**Topbar** com título da página à esquerda, e à direita o seletor global de período, notificações e o usuário logado com botão de sair.

---

## 7. Visão geral

Página de entrada. Cabeçalho com a marca, o nome do painel e uma linha de descrição.

Abaixo, as mesmas seções da sidebar, cada uma com um label em maiúsculas e uma linha divisória, e cards de atalho em grade de três colunas. Cada card tem ícone em quadrado arredondado com fundo vermelho translúcido, título, uma linha de descrição e uma seta diagonal no canto superior direito.

Cards e descrições:

**Comercial**
- Funil de leads (CRM): gerencie leads, tarefas e o funil comercial
- Agenda: reuniões e calendário semanal por closer
- Métricas comerciais: acompanhe performance e custo de aquisição

**Propostas**
- Apresentação comercial: pitch e materiais de venda
- Gerenciador de propostas: crie, envie e acompanhe propostas
- Passagem de bastão: registre o cliente fechado e envie ao operacional

**Operacional**
- Operacional: execução e acompanhamento das entregas
- Novos clientes: lista dos clientes recebidos via passagem de bastão
- Metas operacionais: metas de entrega, NPS e retenção

**Marketing**
- Marketing: campanhas, criativos e performance de mídia
- Metas de marketing: metas de leads, CPL e investimento

**Financeiro**
- Financeiro: receitas, despesas e fluxo de caixa
- Metas financeiras: faturamento, margem e metas de caixa

Acima das seções, uma faixa com quatro números do mês corrente, lidos ao vivo: leads recebidos, reuniões agendadas, vendas fechadas e faturamento. Números grandes em Playfair Display.

---

## 8. Funil de leads

Tela principal do sistema.

### Barra de controles

Da esquerda para a direita: seletor de período, seletor de funil, seletor de visualização (Kanban ou Lista), campo de busca por nome, email ou telefone, filtro por categoria, filtro por closer. À direita, botões **Novo lead** e **Exportar CSV**.

### Colunas

Onze colunas, na ordem das etapas, com rolagem horizontal. Cabeçalho de cada coluna com nome da etapa, contagem de cards e, nas etapas de ganho, soma dos valores fechados.

### O card

Conteúdo, do topo para baixo:

1. Inicial da categoria em quadrado colorido de 20px, usando a cor da faixa, mais o nome do lead em negrito
2. Arroba do Instagram em `--muted`
3. Selo de disposição: "Disposto a investir" em verde, "Não disposto" em vermelho, "Disposição não informada" em cinza
4. Faixa de faturamento declarada, em texto pequeno
5. Linha inferior com o faturamento formatado à esquerda e o contador de ligações com ícone de telefone à direita
6. Campo inline "Valor da negociação", clicável, que vira input ao receber foco
7. Barra fina de envelhecimento no rodapé, calculada sobre `etapa_alterada_em` contra os limites da etapa

No canto superior direito do card, três botões de ação rápida: abrir WhatsApp, agendar reunião, adicionar nota.

Borda esquerda do card colorida pela categoria.

### Arrastar

dnd-kit com sensores de ponteiro e toque. Ao levantar, inclinação leve e sombra. A coluna de destino abre espaço no ponto de soltura. Atualização otimista com reversão e toast em caso de falha. Transições entre 150 e 250ms, sem bounce.

### Regras de transição

Ao soltar em uma etapa que exige dado, abre um painel pedindo só o que falta:

- **Reunião agendada:** data, hora e closer. Cria registro em `reunioes`.
- **Reunião realizada:** marca a reunião como realizada.
- **No show:** marca a reunião como no_show.
- **Ganho:** redireciona para a passagem de bastão.
- **Perdido:** motivo, escolhido de lista fechada: preço, sem fit, escolheu concorrente, sem verba, sumiu, fora do perfil, sem previsão.
- **Futuro contato:** data de próximo contato.

Movimento para trás é livre e não apaga dado.

### Painel lateral do lead

Abre deslizando da direita, sem trocar de rota. Estrutura, de cima para baixo:

**Cabeçalho:** nome, selo de categoria, selo de qualificado, botão de fechar.

**Faixa de destaque:** faturamento mensal em número grande, dentro de card com borda verde translúcida.

**Abas:** Detalhes, Briefing p/ Closer, Histórico de ligação.

*Detalhes:* Instagram, telefone, email, anúncio de origem, estágio atual, origem, data de recebimento. Abaixo, bloco "Respostas do formulário", renderizado como tabela de duas colunas a partir do `jsonb`, com a pergunta em `--muted` e a resposta em `--text`. Depois, bloco de etiquetas com input de nova etiqueta. Depois, bloco "Tentativas de ligação" com contador de atendidas sobre tentativas, campo de descrição opcional e dois botões, **Atendeu** em verde e **Não atendeu** em vermelho, que inserem em `ligacoes_lustro`. Por último, bloco "UTM / Origem completa" em fonte monoespaçada dentro de card escuro, listando source, medium, campaign, content, term, campaign_name, adset_name e ad_name.

*Briefing p/ Closer:* campo de texto longo com salvamento automático. É o resumo que o pré-atendimento deixa para quem vai conduzir a reunião.

*Histórico de ligação:* lista cronológica das ligações com resultado, descrição e data.

**Rodapé do painel:** botões Excluir, em vermelho, e Editar.

Salvamento automático com debounce de 800ms por campo. Sem botão de salvar.

### Visualização em lista

Tabela com nome, categoria, faturamento, etapa, closer, valor da negociação, data de recebimento e última interação. Ordenável por qualquer coluna. Linha clicável abre o mesmo painel.

### Exportar CSV

Exporta o que estiver filtrado na tela, com todas as colunas do lead mais as respostas do formulário achatadas.

---

## 9. Agenda

Três abas: **Calendário**, **Lista** e **Métricas**.

Botão **Conectar Google Agenda** no canto superior direito. Nesta versão ele abre um aviso de que a integração chega em breve, sem implementar OAuth.

### Calendário

Grade semanal no estilo Google Agenda: coluna de horas à esquerda, sete colunas de dias, hora de 08:00 às 20:00. Navegação com setas e botão Hoje, e o intervalo escrito por extenso ao lado.

Acima da grade, chips com os closers ativos, cada um na sua cor, usados como legenda e como filtro. Seletor de closer à direita, com opção "Todos". Botão **Agendar** em vermelho.

Cada reunião aparece como bloco colorido pela cor do closer, ocupando a altura proporcional à duração, com hora, nome do lead e status. Clicar abre o painel do lead. Dia atual com cabeçalho destacado em vermelho.

Sem reuniões na semana, a grade aparece vazia com uma linha central dizendo que não há reuniões no período.

### Lista

Tabela de reuniões futuras e passadas com data, hora, lead, closer, status e ações. Filtro por status.

### Métricas da agenda

Reuniões agendadas, realizadas, no show e canceladas no período, mais a taxa de comparecimento, quebradas por closer.

---

## 10. Métricas comerciais

Filtros no topo: período, closer e funil.

### Volume

Quatro cards: leads no período, leads que agendaram com o percentual sobre o total, reuniões agendadas excluindo canceladas, e realizadas.

### Resultado

Quatro cards: vendas fechadas com o valor somado abaixo, não fechou, no show, follow pós reunião. Números coloridos conforme a semântica: fechadas em verde, não fechou e no show em vermelho, follow em âmbar.

### Custos de aquisição

Label da seção mostrando o investimento total do período, lido de `investimento_midia_lustro`.

Três cards com a fórmula escrita embaixo em texto pequeno:
- **CPO**, custo por oportunidade: investimento dividido por reuniões agendadas
- **CPRR**, custo por reunião realizada: investimento dividido por reuniões realizadas
- **CPA**, custo por fechamento: investimento dividido por contratos fechados

Quando o divisor for zero, mostrar um traço em vez de erro ou infinito.

### Taxas de conversão

Quatro cards, cada um com o percentual em número grande e a fração que o originou em texto pequeno:
- Lead para agendou
- Taxa de show: realizadas sobre realizadas mais no show
- Conversão realizada para venda
- Fechamento sobre decididas: venda sobre venda mais não fechou

### Financeiro

Faturamento fechado, ticket médio com a base de vendas abaixo, e canceladas.

### Comparativo por closer

Tabela com uma linha por closer e colunas: agendadas, realizadas, no show, vendas, não fechou, taxa de show, conversão realizada para venda, fechamento e faturamento. Números coloridos pela semântica, faturamento alinhado à direita.

### Desempenho por anúncio

Tabela agrupando por `ad_name`, com leads, reuniões agendadas, vendas, faturamento e CPA. É a tela que responde qual criativo paga a conta.

---

## 11. Assistente IA

Tela construída, funcionalidade não. Cabeçalho com o título, o subtítulo "Inteligência sobre todos os dados do sistema", e um card central com a marca, um parágrafo explicando o que vai fazer, e quatro sugestões de pergunta em cards clicáveis, todos desabilitados.

Campo de input na base, desabilitado, com placeholder e um selo **Em breve** em vermelho.

Nenhuma chamada de API. Nenhum backend.

---

## 12. Metas

Três telas com a mesma estrutura, variando os indicadores: comercial, operacional e financeiro. As de marketing ficam como "em breve".

Seletor de mês no topo. Lista de indicadores, cada um com alvo editável, realizado lido ao vivo do banco, percentual atingido e barra de progresso em vermelho, virando verde ao atingir 100%.

**Comercial:** reuniões agendadas, reuniões realizadas, vendas fechadas, faturamento. Com opção de meta por closer além da meta geral.

**Operacional:** entregas concluídas no prazo, NPS médio, clientes ativos, retenção.

**Financeiro:** faturamento, despesas, margem, caixa.

---

## 13. Propostas

### Apresentação comercial

Página simples que hospeda os materiais de venda: lista de links e arquivos com título, descrição e botão de abrir. Upload via Supabase Storage.

### Gerenciador de propostas

Tabela com lead, título, plano, valor, status, data de envio e validade. Botão de nova proposta abre formulário com seleção de lead. Mudança de status registra interação no lead. Proposta com validade vencida e status enviada vira expirada automaticamente na leitura.

### Passagem de bastão

Formulário que recebe um lead em etapa avançada e faz o fechamento. Campos: lead, plano, valor mensal, valor total fechado, data de início, duração em meses, responsável pelo operacional e briefing.

Ao confirmar, chama a função `passagem_de_bastao_lustro`, que em uma transação move o lead para ganho, cria o cliente em onboarding e lança as receitas recorrentes de todos os meses do contrato.

Feito isso, o cliente aparece em Novos clientes e as receitas aparecem no Financeiro. Não existe cadastro manual de cliente nem lançamento manual de mensalidade.

---

## 14. Operacional

Versão enxuta. Não construir módulo de colaboradores, sprints, chat interno nem histórico por pessoa.

**Operacional:** cabeçalho com indicadores consolidados, clientes ativos, tarefas em aberto e tarefas atrasadas. Abaixo, um kanban de tarefas com quatro colunas: A fazer, Fazendo, Revisão, Concluída. Card com título, cliente, prioridade e prazo, com prazo vencido em vermelho. Filtro por cliente.

**Novos clientes:** lista dos clientes vindos da passagem de bastão. Colunas: nome, empresa, plano, valor mensal, início, fim, status e responsável. Clicar abre painel lateral com briefing, dados de contato e as tarefas daquele cliente.

---

## 15. Financeiro

Filtro global de período, aplicado sobre `competencia`.

**Cards:** receita do período, despesas, resultado, e receita recorrente mensal somando os clientes ativos.

**Gráficos:** evolução mensal de receita e despesa nos últimos doze meses, em linhas. Receita por cliente, em barras.

**Tabela de lançamentos:** data de competência, tipo, categoria, descrição, cliente, valor, pago em. Filtros por tipo e categoria. Botão de novo lançamento para despesas e receitas avulsas. Edição inline de valor e data de pagamento. Exportação em CSV.

Lançamentos cancelados só aparecem com filtro explícito, riscados e fora dos totais.

---

## 16. Marketing

Tela de "em breve", no mesmo padrão do Assistente IA. Cabeçalho, card central explicando que vai reunir campanhas, criativos e performance de mídia, e selo Em breve.

A única parte funcional nesta versão é um formulário simples de lançamento de investimento de mídia, gravando em `investimento_midia_lustro`, porque as métricas comerciais dependem desse número. Colocar como card dentro da própria tela de Marketing.

---

## 17. Webhook do Respondi

Rota: `POST /api/webhook/respondi`

### Segurança

Header `x-webhook-token` comparado a `RESPONDI_WEBHOOK_TOKEN`. Token inválido responde 401.

### Fluxo

1. Grava o corpo cru em `webhook_eventos`, sempre, antes de qualquer processamento.
2. Extrai os campos conforme o mapeamento abaixo.
3. Chama `calcular_pontuacao_lustro` com faturamento e disposição, só esses dois. A rota nunca soma pontos por conta própria, nem replica as faixas em código.
4. Faz upsert em `leads_lustro` pelo telefone normalizado. Lead que já existe não vira registro novo: atualiza as respostas, registra uma interação do tipo nota e volta para a primeira etapa se estiver em perdido.
5. Marca o evento como processado e grava o `lead_id`.
6. Responde 200 sempre. Erro de processamento é gravado em `erro`, nunca derruba a requisição, porque plataforma que recebe erro costuma desativar o webhook.

### Pontuação

A nota vai de 0 a 8 e sai de dois critérios, faturamento mensal e disposição a investir. Os valores e as faixas estão em `scoring_regras_lustro` e `scoring_faixas_lustro`, e se ajustam em `/configuracoes` sem tocar no código.

A disposição é condicional, porque o formulário é condicional: quem marca uma das quatro faixas de faturamento de cima não chega a ver essa pergunta, e ela chega vazia. Por isso a disposição só soma quando o faturamento vale 2 pontos ou menos. Nas faixas de cima o campo ausente não tira ponto nem impede a qualificação.

Faixas: A de 7 a 8, B de 5 a 6, C de 3 a 4, D de 1 a 2, E em 0. A faixa E usa o mesmo cinza da D, porque a escala tem cinco letras mas só quatro níveis de atenção.

O texto passado em `p_faturamento` precisa ser idêntico ao da regra, acento e sinal incluídos. Quando não casa, a função devolve zero naquele critério sem erro nenhum, então o lead entra pontuando menos e ninguém percebe. Por isso o formulário de cadastro manual monta as opções lendo a própria tabela, em vez de repetir os textos em código.

Em `p_disposicao` vai `Sim`, `Não` ou nulo. Quem grava ainda aplica coalesce para false em `qualificado`, porque a coluna é `not null` e não convém depender de quem chama.

Os campos `ja_investe` e `segmento` continuam sendo extraídos e gravados como informação, e não entram no cálculo.

### Mapeamento

O Respondi envia as respostas identificadas pelo texto da pergunta. Implementar como um objeto de mapeamento em um único arquivo, fácil de editar:

```ts
export const MAPA_RESPONDI = {
  // entram na pontuação
  faturamento:  ['Qual faturamento mensal da empresa?'],
  disposicao:   ['Neste momento, você está disponível para investir'],

  // identificação e informação
  nome:         ['Qual é o seu nome?', 'Qual É O Seu Nome?'],
  instagram:    ['Qual Instagram da sua empresa?'],
  telefone:     ['Qual seu telefone com WhatsApp?'],
  segmento:     ['Qual é o seu segmento?'],
  ja_investe:   ['Quanto você já investe em anúncios de tráfego pago?'],
} as const;
```

A comparação deve ser tolerante: minúsculas, sem acento, e por prefixo, porque o Respondi altera capitalização e o texto da pergunta muda com frequência. Quando nenhuma chave casar, o campo fica nulo e a resposta segue guardada em `respostas`, que recebe o objeto inteiro do formulário.

Atenção a uma assimetria: a tolerância vale para casar a **pergunta**, nunca para a **resposta** de faturamento e disposição. Essas duas seguem inteiras para a função de pontuação, que compara por igualdade exata com `scoring_regras_lustro`.

### UTMs

Vêm no payload do Respondi como campos de origem. Gravar `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `campaign_name`, `adset_name`, `ad_name`. O campo `ad_name` é o que alimenta a tabela de desempenho por anúncio, então tratar como prioritário.

### Disposição

Normalizar para os três valores do banco. Resposta afirmativa vira `disposto`, negativa vira `nao_disposto`, ausente vira `nao_informado`.

### Aviso ao implementar

O formato exato do payload do Respondi precisa ser confirmado com um disparo real antes de fechar o mapeamento. Construir a rota para funcionar com o mapeamento acima, mas deixar em `/configuracoes` uma tela que lista os últimos dez eventos de `webhook_eventos_lustro` com o JSON cru formatado e legível, para conferir o que está chegando de verdade e ajustar as chaves sem mexer no código.

---

## 18. Realtime

Ativar realtime do Supabase em `leads_lustro` e `reunioes_lustro`. Lead novo aparece no kanban sem recarregar. Reunião criada aparece na agenda na hora.

---

## 19. Filtro global de período

Seletor na topbar, persistido na URL como query param e no localStorage, válido para visão geral, funil, métricas e financeiro.

Presets: hoje, 7 dias, 30 dias, este mês, mês passado, período livre.

Cada tela declara na interface por qual data está filtrando, porque são datas diferentes e dão números diferentes:
- Visão geral e funil: `recebido_em`
- Métricas: `recebido_em` para volume, `inicio` da reunião para agenda, `atualizado_em` para vendas
- Financeiro: `competencia`

A agenda não usa o filtro global, ela navega por semana e mês.

---

## 20. Ordem de implementação

1. Schema no Supabase, autenticação e layout base com sidebar
2. Funil de leads: kanban lendo e escrevendo, painel lateral, criação manual
3. Regras de transição e painéis de campo obrigatório
4. Webhook do Respondi e pontuação, mais a tela de eventos crus
5. Agenda, com calendário semanal e lista
6. Métricas comerciais
7. Passagem de bastão e Novos clientes
8. Financeiro
9. Operacional
10. Propostas
11. Metas
12. Visão geral com os números ao vivo
13. Telas de em breve: Assistente IA, Marketing e Metas de marketing
14. Filtro global e realtime

Parar para teste depois de cada bloco. O sistema precisa ser utilizável já no item 4.

---

## 21. Fora do escopo

Não construir, mesmo que pareça natural:

- Qualquer chamada de IA ou geração de texto
- Envio de mensagem, email ou WhatsApp pelo sistema
- OAuth do Google Agenda
- Módulo de RH, colaboradores, gestão de pessoas
- Sprints, chat interno, NPS automatizado, histórico por colaborador
- Permissões granulares ou multi-tenant
- Integração com meio de pagamento ou emissão de nota
- Aplicativo nativo

O escopo é: receber lead pontuado, trabalhar o funil até a reunião, fechar, passar para o operacional e enxergar o dinheiro.
