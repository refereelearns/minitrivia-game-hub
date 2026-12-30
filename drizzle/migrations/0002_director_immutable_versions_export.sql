CREATE OR REPLACE FUNCTION public.director_record_export(_actor uuid, _entity_id uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(_actor, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 INSERT INTO public.game_director_audit_log(administrator_id,operation,entity_id) VALUES(_actor,'JSON_EXPORTED',_entity_id);
END $$;
REVOKE ALL ON FUNCTION public.director_record_export(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.director_record_export(uuid,uuid) TO service_role;
CREATE FUNCTION public.director_protect_rule_version() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN RAISE EXCEPTION 'Rule versions are immutable; create a new draft version'; END $$;
CREATE TRIGGER director_rule_version_immutable BEFORE UPDATE OR DELETE ON public.game_director_rule_versions FOR EACH ROW EXECUTE FUNCTION public.director_protect_rule_version();