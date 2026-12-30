DROP FUNCTION public.director_record_decision(uuid,uuid,text,text,text,text,text);
CREATE FUNCTION public.director_record_decision(_actor uuid, _scope text, _title text, _statement text, _status text, _provenance text, _decision_key uuid DEFAULT NULL) RETURNS public.game_director_decisions LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE saved public.game_director_decisions; target_key uuid := coalesce(_decision_key, gen_random_uuid()); next_version integer; existing_scope text;
BEGIN
 IF NOT public.has_role(_actor, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('director-decision:' || target_key::text));
 SELECT max(version), max(scope) INTO next_version, existing_scope FROM public.game_director_decisions WHERE decision_key = target_key;
 IF _decision_key IS NOT NULL AND next_version IS NULL THEN RAISE EXCEPTION 'Unknown decision'; END IF;
 IF existing_scope IS NOT NULL AND existing_scope <> _scope THEN RAISE EXCEPTION 'Decision scope cannot change'; END IF;
 next_version := coalesce(next_version, 0) + 1;
 INSERT INTO public.game_director_decisions(decision_key, version, scope, title, statement, status, provenance, recorded_by)
  VALUES (target_key, next_version, _scope, _title, _statement, _status, _provenance, _actor) RETURNING * INTO saved;
 INSERT INTO public.game_director_audit_log(administrator_id, operation, game_id, entity_id, metadata)
  VALUES (_actor, 'DECISION_RECORDED', CASE WHEN _scope = 'global' THEN NULL ELSE _scope END, saved.id, jsonb_build_object('version', next_version, 'status', _status));
 RETURN saved;
END $$;
REVOKE ALL ON FUNCTION public.director_record_decision(uuid,text,text,text,text,text,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.director_record_decision(uuid,text,text,text,text,text,uuid) TO service_role;