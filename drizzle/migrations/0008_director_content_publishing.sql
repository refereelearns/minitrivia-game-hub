CREATE TABLE public.game_director_content_plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 game_id text NOT NULL CHECK(game_id ~ '^[a-z0-9][a-z0-9-]{0,99}$'),
 week_start date NOT NULL CHECK(extract(isodow from week_start)=1),
 rule_version integer NOT NULL CHECK(rule_version>0),
 adapter_version text NOT NULL CHECK(length(adapter_version) BETWEEN 1 AND 100),
 snapshot_json text NOT NULL CHECK(octet_length(snapshot_json) BETWEEN 2 AND 262144),
 digest text NOT NULL CHECK(digest ~ '^[0-9a-f]{64}$'),
 status text NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','SCHEDULED')),
 created_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 approved_by uuid,
 approved_at timestamptz,
 quality_version text,
 CHECK((status='DRAFT' AND approved_by IS NULL AND approved_at IS NULL AND quality_version IS NULL) OR (status='SCHEDULED' AND approved_by IS NOT NULL AND approved_at IS NOT NULL AND quality_version IS NOT NULL))
);
CREATE UNIQUE INDEX director_content_one_approved_week ON public.game_director_content_plans(game_id,week_start) WHERE status='SCHEDULED';
CREATE INDEX director_content_plans_recent ON public.game_director_content_plans(game_id,created_at DESC,id);
CREATE TABLE public.game_director_content_days (
 game_id text NOT NULL,
 day date NOT NULL,
 plan_id uuid NOT NULL REFERENCES public.game_director_content_plans(id),
 adapter_version text NOT NULL,
 payload jsonb NOT NULL CHECK(jsonb_typeof(payload)='array' AND jsonb_array_length(payload) BETWEEN 1 AND 100),
 PRIMARY KEY(game_id,day)
);
CREATE TABLE public.game_director_content_fingerprints (
 game_id text NOT NULL,
 fingerprint text NOT NULL CHECK(octet_length(fingerprint) BETWEEN 1 AND 1800),
 plan_id uuid NOT NULL REFERENCES public.game_director_content_plans(id),
 PRIMARY KEY(game_id,fingerprint)
);
ALTER TABLE public.game_director_content_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_director_content_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_director_content_fingerprints ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_director_content_plans,public.game_director_content_days,public.game_director_content_fingerprints FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.game_director_content_plans,public.game_director_content_days,public.game_director_content_fingerprints TO authenticated;
GRANT ALL ON public.game_director_content_plans,public.game_director_content_days,public.game_director_content_fingerprints TO service_role;
CREATE POLICY director_content_plans_admin_read ON public.game_director_content_plans FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'admin')));
CREATE POLICY director_content_days_admin_read ON public.game_director_content_days FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'admin')));
CREATE POLICY director_content_fingerprints_admin_read ON public.game_director_content_fingerprints FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'admin')));

CREATE FUNCTION public.director_content_save(_actor uuid,_snapshot text,_digest text) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE s jsonb; gid text; wk date; rv integer; av text; result_id uuid; tz text;
BEGIN
 IF NOT coalesce(public.has_role(_actor,'admin'),false) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 IF _snapshot IS NULL OR octet_length(_snapshot)>262144 OR _digest IS NULL OR _digest !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Invalid snapshot'; END IF;
 s:=_snapshot::jsonb; gid:=s->>'gameId'; wk:=(s->>'week')::date; rv:=(s->>'ruleVersion')::integer; av:=s->>'adapterVersion';
 IF jsonb_typeof(s) IS DISTINCT FROM 'object' OR s->>'schemaVersion' IS DISTINCT FROM '1' OR gid IS NULL OR gid !~ '^[a-z0-9][a-z0-9-]{0,99}$' OR wk IS NULL OR extract(isodow from wk)<>1 OR rv IS NULL OR rv<1 OR av IS NULL OR length(av) NOT BETWEEN 1 AND 100 OR jsonb_typeof(s->'days') IS DISTINCT FROM 'array' OR jsonb_typeof(s->'reserves') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid content envelope'; END IF;
 IF jsonb_array_length(s->'days')<>7 OR jsonb_array_length(s->'reserves')>100 THEN RAISE EXCEPTION 'Invalid week shape'; END IF;
 tz:=CASE WHEN gid='art-auction' THEN 'UTC' ELSE 'Europe/Berlin' END;
 IF wk<=(now() AT TIME ZONE tz)::date OR wk>(now() AT TIME ZONE tz)::date+70 THEN RAISE EXCEPTION 'Only future weeks can be saved'; END IF;
 IF rv IS DISTINCT FROM (SELECT max(version) FROM public.game_director_rule_versions WHERE game_id=gid) THEN RAISE EXCEPTION 'Rule revision changed'; END IF;
 INSERT INTO public.game_director_content_plans(game_id,week_start,rule_version,adapter_version,snapshot_json,digest,created_by) VALUES(gid,wk,rv,av,_snapshot,_digest,_actor) RETURNING id INTO result_id;
 INSERT INTO public.game_director_audit_log(administrator_id,operation,game_id,entity_id,metadata) VALUES(_actor,'CONTENT_DRAFT_SAVED',gid,result_id,jsonb_build_object('week',wk,'ruleVersion',rv,'digest',_digest));
 RETURN result_id;
END $$;

CREATE FUNCTION public.director_content_schedule(_actor uuid,_plan_id uuid,_digest text,_quality_version text,_confirmed boolean) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE p public.game_director_content_plans; s jsonb; d jsonb; i jsonb; index_day integer:=0; tz text;
BEGIN
 IF NOT coalesce(public.has_role(_actor,'admin'),false) OR _confirmed IS DISTINCT FROM true THEN RAISE EXCEPTION 'Forbidden or not confirmed'; END IF;
 IF _quality_version IS NULL OR length(_quality_version) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Quality version required'; END IF;
 SELECT * INTO STRICT p FROM public.game_director_content_plans WHERE id=_plan_id;
 PERFORM pg_advisory_xact_lock(hashtext('director-content-publish'),hashtext(p.game_id));
 SELECT * INTO STRICT p FROM public.game_director_content_plans WHERE id=_plan_id FOR UPDATE;
 IF p.digest IS DISTINCT FROM _digest THEN RAISE EXCEPTION 'Reviewed snapshot changed'; END IF;
 IF p.status='SCHEDULED' THEN RETURN jsonb_build_object('id',p.id,'status','SCHEDULED','week',p.week_start); END IF;
 tz:=CASE WHEN p.game_id='art-auction' THEN 'UTC' ELSE 'Europe/Berlin' END;
 IF p.week_start<=(now() AT TIME ZONE tz)::date THEN RAISE EXCEPTION 'Cannot modify current or past challenges'; END IF;
 IF p.rule_version IS DISTINCT FROM (SELECT max(version) FROM public.game_director_rule_versions WHERE game_id=p.game_id) THEN RAISE EXCEPTION 'Rule revision changed'; END IF;
 s:=p.snapshot_json::jsonb;
 IF jsonb_array_length(s->'days')<>7 OR jsonb_array_length(s->'reserves')>100 THEN RAISE EXCEPTION 'Invalid week'; END IF;
 FOR d IN SELECT value FROM jsonb_array_elements(s->'days') LOOP
   IF (d->>'day')::date IS DISTINCT FROM p.week_start+index_day OR jsonb_typeof(d->'items') IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid day'; END IF;
   IF jsonb_array_length(d->'items') NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'Invalid day size'; END IF;
   FOR i IN SELECT value FROM jsonb_array_elements(d->'items') LOOP
     IF jsonb_typeof(i->'payload') IS DISTINCT FROM 'object' OR i->>'fingerprint' IS NULL THEN RAISE EXCEPTION 'Invalid content item'; END IF;
     INSERT INTO public.game_director_content_fingerprints(game_id,fingerprint,plan_id) VALUES(p.game_id,i->>'fingerprint',p.id);
   END LOOP;
   INSERT INTO public.game_director_content_days(game_id,day,plan_id,adapter_version,payload)
     SELECT p.game_id,p.week_start+index_day,p.id,p.adapter_version,jsonb_agg(item->'payload' ORDER BY ord) FROM jsonb_array_elements(d->'items') WITH ORDINALITY AS x(item,ord);
   index_day:=index_day+1;
 END LOOP;
 FOR i IN SELECT value FROM jsonb_array_elements(s->'reserves') LOOP
   IF jsonb_typeof(i->'payload') IS DISTINCT FROM 'object' OR i->>'fingerprint' IS NULL THEN RAISE EXCEPTION 'Invalid reserve'; END IF;
   INSERT INTO public.game_director_content_fingerprints(game_id,fingerprint,plan_id) VALUES(p.game_id,i->>'fingerprint',p.id);
 END LOOP;
 UPDATE public.game_director_content_plans SET status='SCHEDULED',approved_by=_actor,approved_at=now(),quality_version=_quality_version WHERE id=p.id;
 INSERT INTO public.game_director_audit_log(administrator_id,operation,game_id,entity_id,metadata) VALUES(_actor,'CONTENT_APPROVED_AND_SCHEDULED',p.game_id,p.id,jsonb_build_object('week',p.week_start,'digest',p.digest,'qualityVersion',_quality_version));
 RETURN jsonb_build_object('id',p.id,'status','SCHEDULED','week',p.week_start);
END $$;

CREATE FUNCTION public.director_content_history(_game_id text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE amount bigint;
BEGIN
 IF NOT coalesce(public.has_role(auth.uid(),'admin'),false) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT count(*) INTO amount FROM public.game_director_content_fingerprints WHERE game_id=_game_id;
 IF amount>100000 THEN RAISE EXCEPTION 'History exceeds safe limit'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(fingerprint ORDER BY fingerprint),'[]'::jsonb) FROM public.game_director_content_fingerprints WHERE game_id=_game_id);
END $$;

CREATE FUNCTION public.game_content_today(_game_id text) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog,public,pg_temp AS $$
DECLARE current_day date; result_row public.game_director_content_days;
BEGIN
 IF _game_id IS NULL OR _game_id !~ '^[a-z0-9][a-z0-9-]{0,99}$' THEN RAISE EXCEPTION 'Invalid game'; END IF;
 current_day:=(now() AT TIME ZONE (CASE WHEN _game_id='art-auction' THEN 'UTC' ELSE 'Europe/Berlin' END))::date;
 SELECT d.* INTO result_row FROM public.game_director_content_days d JOIN public.game_director_content_plans p ON p.id=d.plan_id AND p.status='SCHEDULED' AND p.game_id=d.game_id WHERE d.game_id=_game_id AND d.day=current_day;
 IF NOT FOUND THEN RETURN jsonb_build_object('status','MISSING','day',current_day); END IF;
 RETURN jsonb_build_object('status','AVAILABLE','day',current_day,'adapterVersion',result_row.adapter_version,'items',result_row.payload);
END $$;
REVOKE ALL ON FUNCTION public.director_content_save(uuid,text,text),public.director_content_schedule(uuid,uuid,text,text,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.director_content_save(uuid,text,text),public.director_content_schedule(uuid,uuid,text,text,boolean) TO service_role;
REVOKE ALL ON FUNCTION public.director_content_history(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.director_content_history(text) TO authenticated;
REVOKE ALL ON FUNCTION public.game_content_today(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.game_content_today(text) TO anon,authenticated,service_role;