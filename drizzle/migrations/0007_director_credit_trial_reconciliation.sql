ALTER TABLE public.game_director_credit_trial_usage DROP CONSTRAINT game_director_credit_trial_usage_status_check;
ALTER TABLE public.game_director_credit_trial_usage ADD CONSTRAINT game_director_credit_trial_usage_status_check CHECK (status IN ('RESERVED','COMPLETED','UNKNOWN','RECONCILED'));
COMMENT ON COLUMN public.game_director_credit_trial_usage.status IS 'RECONCILED retains the full conservative reservation for a reviewed historical unknown outcome. It is not a confirmed provider invoice or a successful response.';
DO $$
DECLARE r public.game_director_credit_trial_usage;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('director-credit-trial'));
 SELECT * INTO STRICT r FROM public.game_director_credit_trial_usage WHERE request_id='d16c1667-0087-40e3-b2d2-73524583a3e3'::uuid FOR UPDATE;
 IF r.status <> 'UNKNOWN' OR r.actual_micros IS NOT NULL OR r.reserved_micros <> 215312 OR r.settled_at IS NULL OR r.settled_at > now()-interval '30 minutes' OR (SELECT count(*) FROM public.game_director_credit_trial_usage) <> 1 THEN RAISE EXCEPTION 'Reconciliation preconditions changed; leave blocked'; END IF;
 UPDATE public.game_director_credit_trial_usage SET status='RECONCILED' WHERE request_id=r.request_id;
 INSERT INTO public.game_director_audit_log(administrator_id,operation,entity_id,metadata) VALUES(r.administrator_id,'CREDIT_TRIAL_CONSERVATIVE_RECONCILIATION',r.request_id,jsonb_build_object('previousStatus','UNKNOWN','reservedMicrosRetained',r.reserved_micros,'actualCostVerified',false,'projectGatewayMicrosObserved',104424,'observationScope','whole project for UTC day, not request-level invoice','performedBy','owner-authorized maintenance; administrator_id identifies original requester, not an authenticated reviewer'));
END $$;