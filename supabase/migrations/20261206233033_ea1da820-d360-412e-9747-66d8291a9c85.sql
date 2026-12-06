CREATE OR REPLACE FUNCTION public.gg_segmento_turismo(p_segmento text) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT translate(lower(coalesce(p_segmento,'')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') ~ '(^|[^a-z])(turismo|turistica|turistico|turisticas|turisticos|agencias? de (viagem|viagens))([^a-z]|$)'; $$;
REVOKE ALL ON FUNCTION public.gg_segmento_turismo(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.gg_segmento_turismo(text) TO authenticated,service_role;
DO $$ DECLARE o uuid; f uuid; modelo uuid; BEGIN
 SELECT id INTO o FROM public.gg_organizacoes WHERE slug='voatech' AND ativo AND NOT consolidadora;
 IF o IS NULL THEN RAISE EXCEPTION 'VoaTech não configurada'; END IF;
 SELECT id INTO f FROM public.funis_lustro WHERE organizacao_id=o AND ativo ORDER BY padrao DESC,criado_em LIMIT 1;
 IF f IS NULL THEN
 INSERT INTO public.funis_lustro(nome,organizacao_id,padrao,ativo) VALUES ('Pipeline VoaTech',o,true,true) RETURNING id INTO f;
 SELECT fu.id INTO modelo FROM public.funis_lustro fu JOIN public.gg_organizacoes org ON org.id=fu.organizacao_id WHERE org.slug='lustro' AND fu.ativo ORDER BY fu.padrao DESC,fu.criado_em LIMIT 1;
 INSERT INTO public.etapas_lustro(funil_id,chave,nome,ordem,tipo,limite_atencao_horas,limite_critico_horas)
 SELECT f,chave,nome,ordem,tipo,limite_atencao_horas,limite_critico_horas FROM public.etapas_lustro WHERE funil_id=modelo;
 IF NOT EXISTS(SELECT 1 FROM public.etapas_lustro WHERE funil_id=f) THEN
 INSERT INTO public.etapas_lustro(funil_id,chave,nome,ordem,tipo) VALUES (f,'novo','Novo',1,'aberta'),(f,'ganho','Ganho',2,'ganho'),(f,'perdido','Perdido',3,'perdido'); END IF;
 END IF;
END $$;
CREATE OR REPLACE FUNCTION public.gg_receber_respondi(p_lead jsonb,p_evento_id uuid DEFAULT NULL) RETURNS TABLE(lead_id uuid,criado boolean) LANGUAGE plpgsql SET search_path=public AS $$
DECLARE org uuid; funil uuid; etapa uuid; existente uuid; novo uuid; v_telefone text:=nullif(p_lead->>'telefone',''); v_nome text:=nullif(btrim(p_lead->>'nome'),'');
BEGIN
 IF jsonb_typeof(p_lead) IS DISTINCT FROM 'object' OR v_nome IS NULL OR length(v_nome)>500 OR (v_telefone IS NOT NULL AND v_telefone !~ '^55[0-9]{10,11}$') THEN RAISE EXCEPTION 'Dados de identificação inválidos'; END IF;
 SELECT id INTO org FROM gg_organizacoes WHERE slug=CASE WHEN public.gg_segmento_turismo(p_lead->>'segmento') THEN 'voatech' ELSE 'lustro' END AND ativo AND NOT consolidadora;
 IF org IS NULL THEN RAISE EXCEPTION 'Empresa de destino não configurada'; END IF;
 IF p_evento_id IS NOT NULL THEN
 PERFORM 1 FROM webhook_eventos_lustro WHERE id=p_evento_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Evento não encontrado'; END IF;
 SELECT e.lead_id INTO existente FROM webhook_eventos_lustro e WHERE e.id=p_evento_id AND e.processado;
 IF existente IS NOT NULL THEN RETURN QUERY SELECT existente,false; RETURN; END IF;
 END IF;
 IF v_telefone IS NOT NULL THEN
 PERFORM pg_advisory_xact_lock(hashtextextended(org::text||':'||v_telefone,0));
 SELECT l.id INTO existente FROM leads_lustro l WHERE l.organizacao_id=org AND l.criado_em>=now()-interval '10 minutes' AND (CASE WHEN length(regexp_replace(l.telefone,'[^0-9]','','g'))<=11 THEN '55'||regexp_replace(l.telefone,'[^0-9]','','g') ELSE regexp_replace(l.telefone,'[^0-9]','','g') END)=v_telefone ORDER BY l.criado_em DESC LIMIT 1;
 END IF;
 IF existente IS NOT NULL THEN
 IF p_evento_id IS NOT NULL THEN UPDATE webhook_eventos_lustro SET processado=true,lead_id=existente,erro=NULL WHERE id=p_evento_id; END IF;
 RETURN QUERY SELECT existente,false; RETURN; END IF;
 SELECT f.id INTO funil FROM funis_lustro f WHERE f.organizacao_id=org AND f.ativo ORDER BY f.padrao DESC,f.criado_em,f.id LIMIT 1;
 IF funil IS NULL THEN RAISE EXCEPTION 'Nenhum funil ativo de destino'; END IF;
 SELECT e.id INTO etapa FROM etapas_lustro e WHERE e.funil_id=funil ORDER BY e.ordem,e.id LIMIT 1;
 IF etapa IS NULL THEN RAISE EXCEPTION 'Funil sem etapa de entrada'; END IF;
 INSERT INTO leads_lustro(organizacao_id,funil_id,etapa_id,nome,telefone,email,instagram,empresa,segmento,faturamento_faixa,ja_investe,disposicao,pontuacao,categoria,qualificado,origem,origem_texto,observacoes,respostas,payload_bruto,utm_source,utm_medium,utm_campaign,utm_content,utm_term,campaign_name,adset_name,ad_name)
 VALUES(org,funil,etapa,v_nome,v_telefone,p_lead->>'email',p_lead->>'instagram',p_lead->>'empresa',p_lead->>'segmento',p_lead->>'faturamento_faixa',p_lead->>'ja_investe',coalesce(p_lead->>'disposicao','nao_informado'),coalesce((p_lead->>'pontuacao')::integer,0),p_lead->>'categoria',coalesce((p_lead->>'qualificado')::boolean,false),'Formulário Respondi',p_lead->>'origem_texto',p_lead->>'observacoes',coalesce(p_lead->'respostas','{}'::jsonb),p_lead->'payload_bruto',p_lead->>'utm_source',p_lead->>'utm_medium',p_lead->>'utm_campaign',p_lead->>'utm_content',p_lead->>'utm_term',p_lead->>'campaign_name',p_lead->>'adset_name',p_lead->>'ad_name') RETURNING id INTO novo;
 IF p_evento_id IS NOT NULL THEN UPDATE webhook_eventos_lustro SET processado=true,lead_id=novo,erro=NULL WHERE id=p_evento_id; END IF;
 RETURN QUERY SELECT novo,true;
END $$;
REVOKE ALL ON FUNCTION public.gg_receber_respondi(jsonb,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gg_receber_respondi(jsonb,uuid) TO service_role;
ALTER TABLE public.clientes_lustro ADD COLUMN IF NOT EXISTS faturamento_mensal numeric, ADD COLUMN IF NOT EXISTS email text, ADD COLUMN IF NOT EXISTS cnpj text, ADD COLUMN IF NOT EXISTS valor_pago numeric, ADD COLUMN IF NOT EXISTS data_pagamento date, ADD COLUMN IF NOT EXISTS duracao_contrato_meses integer;
CREATE OR REPLACE FUNCTION public.gg_cadastrar_cliente(p_dados jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE org uuid:=(p_dados->>'organizacao_id')::uuid; lid uuid:=nullif(p_dados->>'lead_id','')::uuid; cid uuid; etapa uuid; l public.leads_lustro; meses integer:=(p_dados->>'duracao_contrato_meses')::integer; inicio date:=(p_dados->>'inicio_contrato')::date; pago numeric:=(p_dados->>'valor_pago')::numeric;
BEGIN
 IF auth.uid() IS NULL OR NOT public.gg_tem_acesso(org) OR NOT EXISTS(SELECT 1 FROM public.gg_organizacoes WHERE id=org AND ativo AND NOT consolidadora) THEN RAISE EXCEPTION 'Empresa não permitida'; END IF;
 IF nullif(btrim(p_dados->>'nome'),'') IS NULL OR nullif(btrim(p_dados->>'empresa'),'') IS NULL OR nullif(btrim(p_dados->>'telefone'),'') IS NULL OR meses IS NULL OR meses NOT BETWEEN 1 AND 120 OR inicio IS NULL OR pago IS NULL OR pago<0 OR (pago>0 AND nullif(p_dados->>'data_pagamento','') IS NULL) OR (p_dados->>'faturamento_mensal')::numeric<0 OR (p_dados->>'valor_mensal')::numeric<0 THEN RAISE EXCEPTION 'Dados do cliente ou contrato inválidos'; END IF;
 IF lid IS NOT NULL THEN
 SELECT * INTO l FROM public.leads_lustro WHERE id=lid FOR UPDATE;
 IF NOT FOUND OR l.organizacao_id IS DISTINCT FROM org THEN RAISE EXCEPTION 'Lead de outra empresa ou não encontrado'; END IF;
 IF EXISTS(SELECT 1 FROM public.clientes_lustro WHERE lead_id=lid) THEN RAISE EXCEPTION 'Este lead já possui cliente'; END IF;
 SELECT id INTO etapa FROM public.etapas_lustro WHERE funil_id=l.funil_id AND tipo='ganho' ORDER BY ordem LIMIT 1;
 IF etapa IS NULL THEN RAISE EXCEPTION 'Pipeline sem etapa Ganho'; END IF;
 END IF;
 INSERT INTO public.clientes_lustro(organizacao_id,lead_id,nome,empresa,telefone,email,cnpj,instagram,cidade,faturamento_mensal,plano,valor_mensal,valor_pago,data_pagamento,inicio_contrato,fim_contrato,duracao_contrato_meses,status,responsavel,briefing)
 VALUES(org,lid,btrim(p_dados->>'nome'),btrim(p_dados->>'empresa'),p_dados->>'telefone',nullif(p_dados->>'email',''),nullif(p_dados->>'cnpj',''),nullif(p_dados->>'instagram',''),nullif(p_dados->>'cidade',''),(p_dados->>'faturamento_mensal')::numeric,nullif(p_dados->>'plano',''),(p_dados->>'valor_mensal')::numeric,pago,nullif(p_dados->>'data_pagamento','')::date,inicio,(inicio+make_interval(months=>meses))::date-1,meses,'onboarding',nullif(p_dados->>'responsavel',''),nullif(p_dados->>'briefing','')) RETURNING id INTO cid;
 IF lid IS NOT NULL THEN UPDATE public.leads_lustro SET etapa_id=etapa WHERE id=lid; END IF;
 RETURN cid;
END $$;
REVOKE ALL ON FUNCTION public.gg_cadastrar_cliente(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.gg_cadastrar_cliente(jsonb) TO authenticated;