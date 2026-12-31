CREATE TABLE public.game_director_credit_trial_policy (
 id integer PRIMARY KEY CHECK(id=1),
 enabled boolean NOT NULL DEFAULT false,
 cap_micros integer NOT NULL CHECK(cap_micros BETWEEN 0 AND 1000000)
);
INSERT INTO public.game_director_credit_trial_policy(id,enabled,cap_micros) VALUES(1,true,1000000);
CREATE TABLE public.game_director_credit_trial_usage (
 request_id uuid PRIMARY KEY,
 administrator_id uuid NOT NULL,
 scope text NOT NULL CHECK(length(scope) BETWEEN 1 AND 100),
 model text NOT NULL DEFAULT 'openai/gpt-6.1-sol' CHECK(model='openai/gpt-6.1-sol'),
 input_bound integer NOT NULL CHECK(input_bound BETWEEN 1 AND 50000),
 output_bound integer NOT NULL CHECK(output_bound BETWEEN 1 AND 2000),
 reserved_micros integer NOT NULL CHECK(reserved_micros=input_bound*8+output_bound*40),
 actual_micros bigint CHECK(actual_micros>=0),
 input_tokens integer CHECK(input_tokens>=0),
 output_tokens integer CHECK(output_tokens>=0),
 status text NOT NULL DEFAULT 'RESERVED' CHECK(status IN ('RESERVED','COMPLETED','UNKNOWN')),
 created_at timestamptz NOT NULL DEFAULT now(),
 settled_at timestamptz
);
ALTER TABLE public.game_director_credit_trial_policy ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_director_credit_trial_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_director_credit_trial_policy,public.game_director_credit_trial_usage FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.game_director_credit_trial_policy,public.game_director_credit_trial_usage TO authenticated;
GRANT ALL ON public.game_director_credit_trial_policy,public.game_director_credit_trial_usage TO service_role;
CREATE POLICY credit_trial_policy_admin_read ON public.game_director_credit_trial_policy FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY credit_trial_usage_admin_read ON public.game_director_credit_trial_usage FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));

CREATE FUNCTION public.director_advisory_credit_status() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE p public.game_director_credit_trial_policy;
BEGIN
 IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT * INTO STRICT p FROM public.game_director_credit_trial_policy WHERE id=1;
 RETURN (SELECT jsonb_build_object('enabled',p.enabled,'capMicros',p.cap_micros,
 'chargedMicros',coalesce(sum(CASE WHEN status='COMPLETED' THEN actual_micros ELSE greatest(reserved_micros,coalesce(actual_micros,0)) END),0),
 'requestCount',count(*),'openCount',count(*) FILTER(WHERE status='RESERVED'),'unknownCount',count(*) FILTER(WHERE status='UNKNOWN'))
 FROM public.game_director_credit_trial_usage);
END $$;

CREATE FUNCTION public.director_advisory_credit_reserve(_actor uuid,_request_id uuid,_scope text,_input_bound integer,_output_bound integer) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE p public.game_director_credit_trial_policy; charge bigint; committed bigint;
BEGIN
 IF NOT coalesce(public.has_role(_actor,'admin'),false) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('director-credit-trial'));
 SELECT * INTO STRICT p FROM public.game_director_credit_trial_policy WHERE id=1;
 IF NOT p.enabled OR p.cap_micros=0 THEN RETURN jsonb_build_object('granted',false,'reason','TRIAL_DISABLED'); END IF;
 IF _request_id IS NULL OR _scope IS NULL OR length(_scope) NOT BETWEEN 1 AND 100 OR _input_bound IS NULL OR _output_bound IS NULL OR _input_bound NOT BETWEEN 1 AND 50000 OR _output_bound NOT BETWEEN 1 AND 2000 THEN RETURN jsonb_build_object('granted',false,'reason','INVALID_BOUNDS'); END IF;
 IF EXISTS(SELECT 1 FROM public.game_director_credit_trial_usage WHERE request_id=_request_id) THEN RETURN jsonb_build_object('granted',false,'reason','DUPLICATE_REQUEST'); END IF;
 IF EXISTS(SELECT 1 FROM public.game_director_credit_trial_usage WHERE status='UNKNOWN') THEN RETURN jsonb_build_object('granted',false,'reason','UNKNOWN_OUTCOME'); END IF;
 IF EXISTS(SELECT 1 FROM public.game_director_credit_trial_usage WHERE status='RESERVED') THEN RETURN jsonb_build_object('granted',false,'reason','CONCURRENCY_LIMIT'); END IF;
 charge:=_input_bound*8+_output_bound*40;
 SELECT coalesce(sum(CASE WHEN status='COMPLETED' THEN actual_micros ELSE greatest(reserved_micros,coalesce(actual_micros,0)) END),0) INTO committed FROM public.game_director_credit_trial_usage;
 IF committed+charge>p.cap_micros THEN RETURN jsonb_build_object('granted',false,'reason','BUDGET_EXCEEDED'); END IF;
 INSERT INTO public.game_director_credit_trial_usage(request_id,administrator_id,scope,input_bound,output_bound,reserved_micros) VALUES(_request_id,_actor,_scope,_input_bound,_output_bound,charge);
 INSERT INTO public.game_director_audit_log(administrator_id,operation,entity_id,metadata) VALUES(_actor,'CREDIT_TRIAL_RESERVED',_request_id,jsonb_build_object('reservedMicros',charge));
 RETURN jsonb_build_object('granted',true,'reservedMicros',charge);
END $$;

CREATE FUNCTION public.director_advisory_credit_settle(_actor uuid,_request_id uuid,_input_tokens integer,_output_tokens integer) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE row_data public.game_director_credit_trial_usage; charge bigint; outcome text;
BEGIN
 IF NOT coalesce(public.has_role(_actor,'admin'),false) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('director-credit-trial'));
 SELECT * INTO row_data FROM public.game_director_credit_trial_usage WHERE request_id=_request_id AND administrator_id=_actor AND status='RESERVED' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'No open reservation'; END IF;
 IF _input_tokens IS NULL OR _output_tokens IS NULL OR _input_tokens<0 OR _output_tokens<0 THEN
   outcome:='UNKNOWN'; charge:=NULL;
 ELSE
   charge:=_input_tokens::bigint*8+_output_tokens::bigint*40;
   outcome:=CASE WHEN _input_tokens<=row_data.input_bound AND _output_tokens<=row_data.output_bound THEN 'COMPLETED' ELSE 'UNKNOWN' END;
 END IF;
 UPDATE public.game_director_credit_trial_usage SET status=outcome,actual_micros=charge,input_tokens=CASE WHEN _input_tokens>=0 THEN _input_tokens ELSE NULL END,output_tokens=CASE WHEN _output_tokens>=0 THEN _output_tokens ELSE NULL END,settled_at=now() WHERE request_id=_request_id;
 INSERT INTO public.game_director_audit_log(administrator_id,operation,entity_id,metadata) VALUES(_actor,'CREDIT_TRIAL_SETTLED',_request_id,jsonb_build_object('status',outcome));
END $$;

REVOKE ALL ON FUNCTION public.director_advisory_credit_reserve(uuid,uuid,text,integer,integer),public.director_advisory_credit_settle(uuid,uuid,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.director_advisory_credit_reserve(uuid,uuid,text,integer,integer),public.director_advisory_credit_settle(uuid,uuid,integer,integer) TO service_role;
REVOKE ALL ON FUNCTION public.director_advisory_credit_status() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.director_advisory_credit_status() TO authenticated,service_role;