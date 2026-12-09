CREATE TABLE public.job_rate_limit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key_kind text NOT NULL CHECK (key_kind IN ('ip','session')),
  key_hash text NOT NULL CHECK (key_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.job_rate_limit_events FROM anon, authenticated;
GRANT ALL ON public.job_rate_limit_events TO service_role;
ALTER TABLE public.job_rate_limit_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "No browser access to rate limits" ON public.job_rate_limit_events AS RESTRICTIVE FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE INDEX job_rate_limit_events_key_idx ON public.job_rate_limit_events (key_kind, key_hash, created_at);

CREATE OR REPLACE FUNCTION public.claim_job_rate_limit(p_ip_hash text, p_session_hash text, p_limit int, p_window_seconds int)
RETURNS TABLE(allowed boolean, limited_by text, retry_after_seconds int)
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE since timestamptz := now() - make_interval(secs => p_window_seconds); oldest timestamptz;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('job_rate_limit:' || coalesce(p_ip_hash,'')));
  IF p_session_hash IS NOT NULL THEN PERFORM pg_advisory_xact_lock(hashtext('job_rate_limit_s:' || p_session_hash)); END IF;
  DELETE FROM job_rate_limit_events WHERE created_at < since;
  IF p_ip_hash IS NOT NULL AND (SELECT count(*) FROM job_rate_limit_events WHERE key_kind='ip' AND key_hash=p_ip_hash) >= p_limit THEN
    SELECT min(created_at) INTO oldest FROM job_rate_limit_events WHERE key_kind='ip' AND key_hash=p_ip_hash;
    RETURN QUERY SELECT false, 'ip'::text, greatest(1, ceil(extract(epoch FROM oldest + make_interval(secs => p_window_seconds) - now()))::int); RETURN;
  END IF;
  IF p_session_hash IS NOT NULL AND (SELECT count(*) FROM job_rate_limit_events WHERE key_kind='session' AND key_hash=p_session_hash) >= p_limit THEN
    SELECT min(created_at) INTO oldest FROM job_rate_limit_events WHERE key_kind='session' AND key_hash=p_session_hash;
    RETURN QUERY SELECT false, 'session'::text, greatest(1, ceil(extract(epoch FROM oldest + make_interval(secs => p_window_seconds) - now()))::int); RETURN;
  END IF;
  IF p_ip_hash IS NOT NULL THEN INSERT INTO job_rate_limit_events(key_kind,key_hash) VALUES ('ip',p_ip_hash); END IF;
  IF p_session_hash IS NOT NULL THEN INSERT INTO job_rate_limit_events(key_kind,key_hash) VALUES ('session',p_session_hash); END IF;
  RETURN QUERY SELECT true, NULL::text, 0;
END $$;
REVOKE EXECUTE ON FUNCTION public.claim_job_rate_limit(text,text,int,int) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_job_rate_limit(text,text,int,int) TO service_role;