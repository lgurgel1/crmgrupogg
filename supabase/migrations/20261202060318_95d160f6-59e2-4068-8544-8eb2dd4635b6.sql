CREATE OR REPLACE FUNCTION public.gg_receber_respondi(p_lead jsonb, p_evento_id uuid DEFAULT NULL)
RETURNS TABLE(lead_id uuid, criado boolean)
LANGUAGE plpgsql SET search_path = public
AS $$
DECLARE
  org uuid; funil uuid; etapa uuid; existente uuid; novo uuid;
  telefone text := nullif(p_lead->>'telefone','');
  nome text := nullif(btrim(p_lead->>'nome'),'');
BEGIN
  IF jsonb_typeof(p_lead) IS DISTINCT FROM 'object' OR nome IS NULL OR length(nome)>500
     OR (telefone IS NOT NULL AND telefone !~ '^55[0-9]{10,11}$') THEN
    RAISE EXCEPTION 'Dados de identificação inválidos';
  END IF;
  SELECT id INTO org FROM gg_organizacoes WHERE slug='lustro' AND ativo AND NOT consolidadora;
  IF org IS NULL THEN RAISE EXCEPTION 'Empresa de destino não configurada'; END IF;
  -- O evento também fica idempotente quando reprocessado ou chamado em paralelo.
  IF p_evento_id IS NOT NULL THEN
    PERFORM 1 FROM webhook_eventos_lustro WHERE id=p_evento_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Evento não encontrado'; END IF;
    SELECT e.lead_id INTO existente FROM webhook_eventos_lustro e WHERE e.id=p_evento_id AND e.processado;
    IF existente IS NOT NULL THEN RETURN QUERY SELECT existente,false; RETURN; END IF;
  END IF;
  IF telefone IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(org::text || ':' || telefone, 0));
    SELECT l.id INTO existente FROM leads_lustro l
    WHERE l.organizacao_id=org AND l.criado_em>=now()-interval '10 minutes'
      AND (CASE WHEN length(regexp_replace(l.telefone,'[^0-9]','','g'))<=11
           THEN '55'||regexp_replace(l.telefone,'[^0-9]','','g')
           ELSE regexp_replace(l.telefone,'[^0-9]','','g') END)=telefone
    ORDER BY l.criado_em DESC LIMIT 1;
  END IF;
  IF existente IS NOT NULL THEN
    IF p_evento_id IS NOT NULL THEN
      UPDATE webhook_eventos_lustro SET processado=true,lead_id=existente,erro=NULL WHERE id=p_evento_id;
    END IF;
    RETURN QUERY SELECT existente,false; RETURN;
  END IF;
  SELECT f.id INTO funil FROM funis_lustro f WHERE f.organizacao_id=org AND f.ativo
    ORDER BY f.padrao DESC,f.criado_em,f.id LIMIT 1;
  IF funil IS NULL THEN RAISE EXCEPTION 'Nenhum funil ativo de destino'; END IF;
  SELECT e.id INTO etapa FROM etapas_lustro e WHERE e.funil_id=funil ORDER BY e.ordem,e.id LIMIT 1;
  IF etapa IS NULL THEN RAISE EXCEPTION 'Funil sem etapa de entrada'; END IF;
  INSERT INTO leads_lustro (
    organizacao_id,funil_id,etapa_id,nome,telefone,email,instagram,empresa,segmento,
    faturamento_faixa,ja_investe,disposicao,pontuacao,categoria,qualificado,
    origem,origem_texto,observacoes,respostas,payload_bruto,
    utm_source,utm_medium,utm_campaign,utm_content,utm_term,campaign_name,adset_name,ad_name
  ) VALUES (
    org,funil,etapa,nome,telefone,p_lead->>'email',p_lead->>'instagram',p_lead->>'empresa',p_lead->>'segmento',
    p_lead->>'faturamento_faixa',p_lead->>'ja_investe',coalesce(p_lead->>'disposicao','nao_informado'),
    coalesce((p_lead->>'pontuacao')::integer,0),p_lead->>'categoria',coalesce((p_lead->>'qualificado')::boolean,false),
    'Formulário Respondi',p_lead->>'origem_texto',p_lead->>'observacoes',coalesce(p_lead->'respostas','{}'::jsonb),p_lead->'payload_bruto',
    p_lead->>'utm_source',p_lead->>'utm_medium',p_lead->>'utm_campaign',p_lead->>'utm_content',p_lead->>'utm_term',
    p_lead->>'campaign_name',p_lead->>'adset_name',p_lead->>'ad_name'
  ) RETURNING id INTO novo;
  IF p_evento_id IS NOT NULL THEN
    UPDATE webhook_eventos_lustro SET processado=true,lead_id=novo,erro=NULL WHERE id=p_evento_id;
  END IF;
  RETURN QUERY SELECT novo,true;
END;
$$;
REVOKE ALL ON FUNCTION public.gg_receber_respondi(jsonb,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.gg_receber_respondi(jsonb,uuid) TO service_role;