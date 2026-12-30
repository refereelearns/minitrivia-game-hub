CREATE FUNCTION public.director_summary() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 RETURN jsonb_build_object('draftGameIds', coalesce((SELECT jsonb_agg(game_id) FROM (SELECT DISTINCT game_id FROM public.game_director_rule_versions) g),'[]'::jsonb), 'draftCount', (SELECT count(*) FROM public.game_director_rule_versions), 'aiRequestCount', (SELECT coalesce(sum(ai_request_count),0) FROM public.game_director_runs), 'aiCostUsd', (SELECT coalesce(sum(ai_cost_usd),0) FROM public.game_director_runs));
END $$;
REVOKE ALL ON FUNCTION public.director_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.director_summary() TO authenticated, service_role;