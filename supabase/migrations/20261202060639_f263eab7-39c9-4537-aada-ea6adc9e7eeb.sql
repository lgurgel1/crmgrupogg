DO $$
DECLARE definition text;
BEGIN
  SELECT pg_get_functiondef('public.gg_receber_respondi(jsonb,uuid)'::regprocedure) INTO definition;
  EXECUTE replace(definition, 'adset_name_unused', 'ad_name');
END;
$$;