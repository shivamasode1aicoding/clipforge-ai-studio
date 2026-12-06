CREATE TYPE public.clipforge_job_status AS ENUM ('queued', 'processing', 'completed', 'failed');
CREATE TYPE public.clipforge_source_type AS ENUM ('upload', 'url');
CREATE TYPE public.clipforge_download_type AS ENUM ('free', 'rewarded');
CREATE TYPE public.clipforge_verification_status AS ENUM ('pending', 'verified', 'rejected');

CREATE TABLE public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_token_hash text NOT NULL,
  status public.clipforge_job_status NOT NULL DEFAULT 'queued',
  source_type public.clipforge_source_type NOT NULL,
  source_reference text NOT NULL,
  duration_seconds double precision,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jobs TO service_role;
REVOKE ALL ON public.jobs FROM PUBLIC, anon, authenticated;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
-- Intentionally no browser policies: RLS defaults to deny. service_role is the trusted backend only.

CREATE TABLE public.clips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  storage_key text NOT NULL,
  title text NOT NULL,
  start_seconds double precision NOT NULL,
  end_seconds double precision NOT NULL,
  duration_seconds double precision NOT NULL,
  aspect_ratio text NOT NULL DEFAULT '9:16',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, job_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clips TO service_role;
REVOKE ALL ON public.clips FROM PUBLIC, anon, authenticated;
ALTER TABLE public.clips ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.download_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  clip_id uuid NOT NULL,
  download_type public.clipforge_download_type NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (clip_id, job_id) REFERENCES public.clips(id, job_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, DELETE ON public.download_events TO service_role;
REVOKE ALL ON public.download_events FROM PUBLIC, anon, authenticated;
ALTER TABLE public.download_events ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.rewarded_ad_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  provider text NOT NULL,
  provider_transaction_id text NOT NULL,
  verification_status public.clipforge_verification_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_transaction_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rewarded_ad_events TO service_role;
REVOKE ALL ON public.rewarded_ad_events FROM PUBLIC, anon, authenticated;
ALTER TABLE public.rewarded_ad_events ENABLE ROW LEVEL SECURITY;

CREATE INDEX jobs_session_token_hash_idx ON public.jobs(session_token_hash);
CREATE INDEX jobs_expires_at_idx ON public.jobs(expires_at);
CREATE INDEX jobs_status_created_at_idx ON public.jobs(status, created_at);
CREATE INDEX clips_job_id_idx ON public.clips(job_id);
CREATE INDEX download_events_job_type_idx ON public.download_events(job_id, download_type);
CREATE INDEX download_events_clip_job_idx ON public.download_events(clip_id, job_id);
CREATE INDEX rewarded_ad_events_job_id_idx ON public.rewarded_ad_events(job_id);

CREATE FUNCTION public.clipforge_validate_job() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.session_token_hash !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'session_token_hash must be a lowercase SHA-256 hexadecimal digest' USING ERRCODE = '23514';
  END IF;
  IF btrim(NEW.source_reference) = '' THEN
    RAISE EXCEPTION 'source_reference is required' USING ERRCODE = '23514';
  END IF;
  IF NEW.duration_seconds IS NOT NULL AND NOT (NEW.duration_seconds >= 0 AND NEW.duration_seconds < 'Infinity'::double precision) THEN
    RAISE EXCEPTION 'duration_seconds must be finite and nonnegative' USING ERRCODE = '23514';
  END IF;
  IF NEW.expires_at <= NEW.created_at THEN
    RAISE EXCEPTION 'expires_at must be after created_at' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'UPDATE' THEN NEW.updated_at = now(); END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.clipforge_validate_job() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER clipforge_validate_job BEFORE INSERT OR UPDATE ON public.jobs
FOR EACH ROW EXECUTE FUNCTION public.clipforge_validate_job();

CREATE FUNCTION public.clipforge_validate_clip() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NOT (NEW.start_seconds >= 0 AND NEW.start_seconds < 'Infinity'::double precision
    AND NEW.end_seconds > NEW.start_seconds AND NEW.end_seconds < 'Infinity'::double precision
    AND NEW.duration_seconds > 0 AND NEW.duration_seconds < 'Infinity'::double precision) THEN
    RAISE EXCEPTION 'Clip times must be finite, with a positive duration and end after start' USING ERRCODE = '23514';
  END IF;
  IF btrim(NEW.storage_key) = '' OR btrim(NEW.title) = '' OR btrim(NEW.aspect_ratio) = '' THEN
    RAISE EXCEPTION 'Clip storage key, title and aspect ratio are required' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.clipforge_validate_clip() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER clipforge_validate_clip BEFORE INSERT OR UPDATE ON public.clips
FOR EACH ROW EXECUTE FUNCTION public.clipforge_validate_clip();

CREATE FUNCTION public.clipforge_limit_free_downloads() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  -- Serialize download reservations for a job; no browser counter is trusted.
  PERFORM id FROM public.jobs WHERE id = NEW.job_id FOR UPDATE;
  IF NEW.download_type = 'free' AND (
    SELECT count(*) FROM public.download_events WHERE job_id = NEW.job_id AND download_type = 'free'
  ) >= 2 THEN
    RAISE EXCEPTION 'Each job permits only two free downloads' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.clipforge_limit_free_downloads() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER clipforge_limit_free_downloads BEFORE INSERT ON public.download_events
FOR EACH ROW EXECUTE FUNCTION public.clipforge_limit_free_downloads();