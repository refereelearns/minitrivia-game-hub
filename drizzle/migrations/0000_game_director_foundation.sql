CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL, UNIQUE(user_id, role));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
CREATE POLICY own_role_read ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.game_director_settings (
 id integer PRIMARY KEY DEFAULT 1 CHECK(id = 1), schema_version integer NOT NULL DEFAULT 1 CHECK(schema_version = 1), director_status text NOT NULL DEFAULT 'STANDBY' CHECK(director_status = 'STANDBY'), ai_generation_enabled boolean NOT NULL DEFAULT false CHECK(NOT ai_generation_enabled), automatic_scheduling_enabled boolean NOT NULL DEFAULT false CHECK(NOT automatic_scheduling_enabled), automatic_publishing_enabled boolean NOT NULL DEFAULT false CHECK(NOT automatic_publishing_enabled), human_approval_required boolean NOT NULL DEFAULT true CHECK(human_approval_required), ai_budget_limit_usd numeric NOT NULL DEFAULT 0 CHECK(ai_budget_limit_usd = 0), draft_policy jsonb NOT NULL DEFAULT '{"difficultySystem":null,"worldPolicy":null,"weeklySchedule":null,"repetitionPolicy":null}'::jsonb CHECK(jsonb_typeof(draft_policy) = 'object' AND octet_length(draft_policy::text) <= 65536), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.game_director_rule_versions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), game_id text NOT NULL CHECK(length(game_id) BETWEEN 1 AND 100), version integer NOT NULL CHECK(version > 0), schema_version integer NOT NULL DEFAULT 1 CHECK(schema_version = 1), rules jsonb NOT NULL CHECK(jsonb_typeof(rules) = 'object' AND octet_length(rules::text) <= 65536), description text NOT NULL DEFAULT '' CHECK(length(description) <= 2000), status text NOT NULL DEFAULT 'DRAFT' CHECK(status = 'DRAFT'), created_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(game_id,version));
CREATE TABLE public.game_director_audit_log (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), administrator_id uuid NOT NULL, operation text NOT NULL, game_id text, entity_id uuid, metadata jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.game_director_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), administrator_id uuid NOT NULL, run_type text NOT NULL DEFAULT 'READINESS' CHECK(run_type = 'READINESS'), status text NOT NULL DEFAULT 'BLOCKED' CHECK(status = 'BLOCKED'), started_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz NOT NULL DEFAULT now(), results jsonb NOT NULL, ai_request_count integer NOT NULL DEFAULT 0 CHECK(ai_request_count = 0), ai_cost_usd numeric NOT NULL DEFAULT 0 CHECK(ai_cost_usd = 0));
CREATE INDEX director_rules_created_idx ON public.game_director_rule_versions(created_at DESC,id);
CREATE INDEX director_audit_created_idx ON public.game_director_audit_log(created_at DESC,id);
CREATE INDEX director_runs_created_idx ON public.game_director_runs(started_at DESC,id);
GRANT SELECT ON public.game_director_settings, public.game_director_rule_versions, public.game_director_audit_log, public.game_director_runs TO authenticated;
GRANT ALL ON public.game_director_settings, public.game_director_rule_versions, public.game_director_audit_log, public.game_director_runs TO service_role;
ALTER TABLE public.game_director_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_director_rule_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_director_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_director_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY director_settings_admin_read ON public.game_director_settings FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY director_rules_admin_read ON public.game_director_rule_versions FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY director_audit_admin_read ON public.game_director_audit_log FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY director_runs_admin_read ON public.game_director_runs FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.game_director_settings(id) VALUES(1);

CREATE FUNCTION public.director_save_draft(_actor uuid, _game_id text, _rules jsonb, _description text) RETURNS public.game_director_rule_versions LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE saved public.game_director_rule_versions; next_version integer;
BEGIN
 IF NOT public.has_role(_actor, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('director-rule:' || _game_id));
 SELECT coalesce(max(version),0) + 1 INTO next_version FROM public.game_director_rule_versions WHERE game_id = _game_id;
 INSERT INTO public.game_director_rule_versions(game_id,version,rules,description,created_by) VALUES(_game_id,next_version,_rules,_description,_actor) RETURNING * INTO saved;
 INSERT INTO public.game_director_audit_log(administrator_id,operation,game_id,entity_id,metadata) VALUES(_actor,'DRAFT_VERSION_CREATED',_game_id,saved.id,jsonb_build_object('version',next_version));
 RETURN saved;
END $$;
CREATE FUNCTION public.director_save_policy(_actor uuid, _policy jsonb) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(_actor, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 UPDATE public.game_director_settings SET draft_policy = _policy, updated_at = now() WHERE id = 1;
 INSERT INTO public.game_director_audit_log(administrator_id,operation) VALUES(_actor,'DRAFT_POLICY_UPDATED');
END $$;
CREATE FUNCTION public.director_record_readiness(_actor uuid, _results jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE run_id uuid;
BEGIN
 IF NOT public.has_role(_actor, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 INSERT INTO public.game_director_runs(administrator_id,results) VALUES(_actor,_results) RETURNING id INTO run_id;
 INSERT INTO public.game_director_audit_log(administrator_id,operation,entity_id) VALUES(_actor,'READINESS_CHECK',run_id);
 RETURN run_id;
END $$;
CREATE FUNCTION public.director_record_export(_actor uuid, _entity_id uuid) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(_actor, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 INSERT INTO public.game_director_audit_log(administrator_id,operation,entity_id) VALUES(_actor,'JSON_EXPORTED',_entity_id);
END $$;
REVOKE ALL ON FUNCTION public.director_save_draft(uuid,text,jsonb,text), public.director_save_policy(uuid,jsonb), public.director_record_readiness(uuid,jsonb), public.director_record_export(uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.director_save_draft(uuid,text,jsonb,text), public.director_save_policy(uuid,jsonb), public.director_record_readiness(uuid,jsonb), public.director_record_export(uuid,uuid) TO service_role;