-- ============================================================
-- Pontuação condicional, e a faixa E
-- Rodar no SQL Editor do Supabase, de uma vez, nesta ordem.
-- ============================================================
--
-- O formulário do Respondi tem lógica condicional: quem marca uma das quatro
-- faixas de faturamento de cima não chega a ver a pergunta de disposição, que
-- então chega vazia ou ausente no payload. Somar zero ali seria punir quem
-- fatura mais, então a disposição passa a só existir nas duas faixas de baixo.
--
-- Faturamento: 0 / 2 / 5 / 6 / 7 / 8, nas seis faixas.
-- Disposição:  só conta quando o faturamento vale 0 ou 2. Sim 2, Não 0.
-- Máximo:      8.
-- Faixas:      A 7-8, B 5-6, C 3-4, D 1-2, E 0.

-- ------------------------------------------------------------
-- 1. As duas constraints precisam aceitar a faixa E
-- ------------------------------------------------------------

alter table scoring_faixas_lustro
  drop constraint if exists scoring_faixas_lustro_categoria_check;

alter table scoring_faixas_lustro
  add constraint scoring_faixas_lustro_categoria_check
  check (categoria in ('A','B','C','D','E'));

alter table leads_lustro
  drop constraint if exists leads_lustro_categoria_check;

alter table leads_lustro
  add constraint leads_lustro_categoria_check
  check (categoria in ('A','B','C','D','E') or categoria is null);

-- ------------------------------------------------------------
-- 2. Faixas novas, agora com E
-- ------------------------------------------------------------
-- E usa o mesmo cinza da D de propósito. A escala tem cinco letras, mas só
-- quatro níveis de atenção visual: nada de cor nova para o fundo da escala.

delete from scoring_faixas_lustro;

insert into scoring_faixas_lustro (categoria, pontos_min, pontos_max, cor) values
  ('A', 7, 8, '#22C55E'),
  ('B', 5, 6, '#F59E0B'),
  ('C', 3, 4, '#E31E24'),
  ('D', 1, 2, '#5C5C64'),
  ('E', 0, 0, '#5C5C64');

-- ------------------------------------------------------------
-- 3. A função, agora condicional
-- ------------------------------------------------------------
-- Qualificado é categoria A ou B e disposição diferente de Não. Com o
-- faturamento alto a disposição chega nula, e nulo não é Não, então esse lead
-- qualifica. Quem responde Não nunca qualifica, mesmo que alguém force um
-- payload com faturamento alto junto.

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

-- ------------------------------------------------------------
-- 4. Conferência
-- ------------------------------------------------------------
-- Deve sair, na ordem: 8 A true | 7 A true | 5 B true | 4 C false
--                      2 D false | 2 D false | 0 E false | 8 A false

select 'fat 8, sem disposição'      as caso, * from calcular_pontuacao_lustro('+R$100.000', null)
union all select 'fat 7, sem disposição',      * from calcular_pontuacao_lustro('R$70.000 a R$100.000', null)
union all select 'fat 5, sem disposição',      * from calcular_pontuacao_lustro('R$30.000 a R$50.000', null)
union all select 'fat 2 + Sim',                * from calcular_pontuacao_lustro('R$20.000 a R$30.000', 'Sim')
union all select 'fat 2 + Não',                * from calcular_pontuacao_lustro('R$20.000 a R$30.000', 'Não')
union all select 'fat 2, sem disposição',      * from calcular_pontuacao_lustro('R$20.000 a R$30.000', null)
union all select 'fat 0, sem disposição',      * from calcular_pontuacao_lustro('Até R$20.000', null)
union all select 'fat 8 + Não, forçado',       * from calcular_pontuacao_lustro('+R$100.000', 'Não');
