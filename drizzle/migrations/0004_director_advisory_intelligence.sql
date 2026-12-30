CREATE TABLE public.game_director_advisory_policy (
 id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
 schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version = 1),
 advisory_enabled boolean NOT NULL DEFAULT false CONSTRAINT director_advisory_locked_off CHECK (NOT advisory_enabled),
 monthly_budget_usd numeric NOT NULL DEFAULT 0 CONSTRAINT director_advisory_budget_locked_zero CHECK (monthly_budget_usd = 0),
 proposed_monthly_cap_usd numeric NOT NULL DEFAULT 10 CHECK (proposed_monthly_cap_usd >= 0),
 max_concurrent_requests integer NOT NULL DEFAULT 1 CHECK (max_concurrent_requests BETWEEN 1 AND 4),
 max_requests_per_minute integer NOT NULL DEFAULT 3 CHECK (max_requests_per_minute BETWEEN 1 AND 30),
 updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON COLUMN public.game_director_advisory_policy.proposed_monthly_cap_usd IS 'Proposal only. Not an activated budget; monthly_budget_usd is the enforced value.';

CREATE TABLE public.game_director_advisory_usage (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 request_id uuid NOT NULL UNIQUE,
 administrator_id uuid NOT NULL,
 period text NOT NULL CHECK (period ~ '^[0-9]{4}-[0-9]{2}$'),
 model text NOT NULL CHECK (length(model) BETWEEN 1 AND 200),
 scope text NOT NULL CHECK (length(scope) BETWEEN 1 AND 100),
 status text NOT NULL DEFAULT 'RESERVED' CHECK (status IN ('RESERVED','COMPLETED','FAILED','UNKNOWN')),
 reserved_usd numeric NOT NULL CHECK (reserved_usd > 0),
 actual_usd numeric CHECK (actual_usd IS NULL OR actual_usd >= 0),
 input_tokens integer CHECK (input_tokens IS NULL OR input_tokens >= 0),
 output_tokens integer CHECK (output_tokens IS NULL OR output_tokens >= 0),
 created_at timestamptz NOT NULL DEFAULT now(),
 settled_at timestamptz
);
CREATE INDEX director_advisory_usage_period_idx ON public.game_director_advisory_usage(period);
CREATE INDEX director_advisory_usage_created_idx ON public.game_director_advisory_usage(created_at DESC, id);

CREATE TABLE public.game_director_decisions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 decision_key uuid NOT NULL,
 version integer NOT NULL CHECK (version > 0),
 scope text NOT NULL CHECK (length(scope) BETWEEN 1 AND 100),
 title text NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
 statement text NOT NULL CHECK (length(statement) BETWEEN 1 AND 4000),
 status text NOT NULL CHECK (status IN ('PROPOSED','APPROVED','REJECTED','RETIRED')),
 provenance text NOT NULL CHECK (length(provenance) BETWEEN 1 AND 1000),
 recorded_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (decision_key, version)
);
CREATE INDEX director_decisions_created_idx ON public.game_director_decisions(created_at DESC, id);
CREATE INDEX director_decisions_scope_idx ON public.game_director_decisions(scope);

REVOKE ALL ON public.game_director_advisory_policy, public.game_director_advisory_usage, public.game_director_decisions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.game_director_advisory_policy, public.game_director_advisory_usage, public.game_director_decisions TO authenticated;
GRANT ALL ON public.game_director_advisory_policy, public.game_director_advisory_usage, public.game_director_decisions TO service_role;
ALTER TABLE public.game_director_advisory_policy ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_director_advisory_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_director_decisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY director_advisory_policy_admin_read ON public.game_director_advisory_policy FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY director_advisory_usage_admin_read ON public.game_director_advisory_usage FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY director_decisions_admin_read ON public.game_director_decisions FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
INSERT INTO public.game_director_advisory_policy(id) VALUES (1);

CREATE VIEW public.game_director_current_decisions WITH (security_invoker = true) AS
 SELECT DISTINCT ON (decision_key) id, decision_key, version, scope, title, statement, status, provenance, created_at
 FROM public.game_director_decisions ORDER BY decision_key, version DESC;
REVOKE ALL ON public.game_director_current_decisions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.game_director_current_decisions TO authenticated, service_role;

CREATE FUNCTION public.director_protect_decision_version() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN RAISE EXCEPTION 'Decision versions are immutable; record a new version'; END $$;
REVOKE ALL ON FUNCTION public.director_protect_decision_version() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER director_decision_version_immutable BEFORE UPDATE OR DELETE ON public.game_director_decisions FOR EACH ROW EXECUTE FUNCTION public.director_protect_decision_version();

CREATE FUNCTION public.director_record_decision(_actor uuid, _decision_key uuid, _scope text, _title text, _statement text, _status text, _provenance text) RETURNS public.game_director_decisions LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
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

CREATE FUNCTION public.director_advisory_reserve(_actor uuid, _request_id uuid, _model text, _scope text, _reserve_usd numeric) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE p public.game_director_advisory_policy; current_period text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM'); committed numeric; usage_id uuid;
BEGIN
 IF NOT public.has_role(_actor, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('director-advisory-budget'));
 SELECT * INTO p FROM public.game_director_advisory_policy WHERE id = 1;
 IF NOT FOUND OR NOT p.advisory_enabled OR p.monthly_budget_usd <= 0 THEN RETURN jsonb_build_object('granted', false, 'reason', 'ADVISORY_DISABLED'); END IF;
 IF _reserve_usd IS NULL OR _reserve_usd <= 0 THEN RETURN jsonb_build_object('granted', false, 'reason', 'PRICE_UNKNOWN'); END IF;
 IF EXISTS (SELECT 1 FROM public.game_director_advisory_usage WHERE request_id = _request_id) THEN RETURN jsonb_build_object('granted', false, 'reason', 'DUPLICATE_REQUEST'); END IF;
 IF (SELECT count(*) FROM public.game_director_advisory_usage WHERE status = 'RESERVED' AND created_at > now() - interval '10 minutes') >= p.max_concurrent_requests THEN RETURN jsonb_build_object('granted', false, 'reason', 'CONCURRENCY_LIMIT'); END IF;
 IF (SELECT count(*) FROM public.game_director_advisory_usage WHERE created_at > now() - interval '1 minute') >= p.max_requests_per_minute THEN RETURN jsonb_build_object('granted', false, 'reason', 'RATE_LIMIT'); END IF;
 SELECT coalesce(sum(CASE status WHEN 'COMPLETED' THEN actual_usd WHEN 'FAILED' THEN 0 ELSE reserved_usd END), 0) INTO committed FROM public.game_director_advisory_usage WHERE period = current_period;
 IF committed + _reserve_usd > p.monthly_budget_usd THEN RETURN jsonb_build_object('granted', false, 'reason', 'BUDGET_EXCEEDED'); END IF;
 INSERT INTO public.game_director_advisory_usage(request_id, administrator_id, period, model, scope, reserved_usd) VALUES (_request_id, _actor, current_period, _model, _scope, _reserve_usd) RETURNING id INTO usage_id;
 INSERT INTO public.game_director_audit_log(administrator_id, operation, entity_id, metadata) VALUES (_actor, 'ADVISORY_REQUEST_RESERVED', usage_id, jsonb_build_object('period', current_period));
 RETURN jsonb_build_object('granted', true, 'period', current_period);
END $$;

CREATE FUNCTION public.director_advisory_settle(_actor uuid, _request_id uuid, _status text, _actual_usd numeric, _input_tokens integer, _output_tokens integer) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE usage_id uuid;
BEGIN
 IF NOT public.has_role(_actor, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF _status NOT IN ('COMPLETED','FAILED','UNKNOWN') THEN RAISE EXCEPTION 'Invalid settlement status'; END IF;
 IF _status = 'COMPLETED' AND _actual_usd IS NULL THEN RAISE EXCEPTION 'Completed usage requires a known cost'; END IF;
 UPDATE public.game_director_advisory_usage SET status = _status, actual_usd = CASE WHEN _status = 'COMPLETED' THEN _actual_usd ELSE NULL END, input_tokens = _input_tokens, output_tokens = _output_tokens, settled_at = now()
  WHERE request_id = _request_id AND administrator_id = _actor AND status = 'RESERVED' RETURNING id INTO usage_id;
 IF usage_id IS NULL THEN RAISE EXCEPTION 'No open reservation'; END IF;
 INSERT INTO public.game_director_audit_log(administrator_id, operation, entity_id, metadata) VALUES (_actor, 'ADVISORY_REQUEST_SETTLED', usage_id, jsonb_build_object('status', _status));
END $$;

REVOKE ALL ON FUNCTION public.director_record_decision(uuid,uuid,text,text,text,text,text), public.director_advisory_reserve(uuid,uuid,text,text,numeric), public.director_advisory_settle(uuid,uuid,text,numeric,integer,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.director_record_decision(uuid,uuid,text,text,text,text,text), public.director_advisory_reserve(uuid,uuid,text,text,numeric), public.director_advisory_settle(uuid,uuid,text,numeric,integer,integer) TO service_role;

CREATE FUNCTION public.director_advisory_usage_summary() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $$
DECLARE current_period text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM');
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 RETURN (SELECT jsonb_build_object('period', current_period, 'requestCount', count(*), 'committedUsd', coalesce(sum(CASE status WHEN 'COMPLETED' THEN actual_usd WHEN 'FAILED' THEN 0 ELSE reserved_usd END), 0), 'settledUsd', coalesce(sum(actual_usd) FILTER (WHERE status = 'COMPLETED'), 0), 'unsettledCount', count(*) FILTER (WHERE status IN ('RESERVED','UNKNOWN'))) FROM public.game_director_advisory_usage WHERE period = current_period);
END $$;
REVOKE ALL ON FUNCTION public.director_advisory_usage_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.director_advisory_usage_summary() TO authenticated, service_role;