-- Run through the Supabase migration tool. All fixtures roll back inside the
-- exception subtransaction; an unexpected failure aborts the migration.
DO $$
DECLARE
  test_job uuid;
  other_job uuid;
  test_clip uuid;
  tbl text;
  browser_role text;
  privilege text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['jobs', 'clips', 'download_events', 'rewarded_ad_events'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = tbl AND c.relrowsecurity) THEN
      RAISE EXCEPTION 'RLS missing on %', tbl;
    END IF;
    FOREACH browser_role IN ARRAY ARRAY['anon', 'authenticated'] LOOP
      FOREACH privilege IN ARRAY ARRAY['SELECT', 'INSERT', 'UPDATE', 'DELETE'] LOOP
        IF has_table_privilege(browser_role, 'public.' || tbl, privilege) THEN
          RAISE EXCEPTION 'Browser role % has % on %', browser_role, privilege, tbl;
        END IF;
      END LOOP;
    END LOOP;
    IF NOT has_table_privilege('service_role', 'public.' || tbl, 'SELECT') THEN
      RAISE EXCEPTION 'Backend read grant missing on %', tbl;
    END IF;
  END LOOP;

  BEGIN
    INSERT INTO public.jobs(session_token_hash, source_type, source_reference, expires_at)
    VALUES ('raw-session-token', 'url', 'https://example.com/test.mp4', now() + interval '1 hour');
    RAISE EXCEPTION 'Raw session token was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  INSERT INTO public.jobs(session_token_hash, source_type, source_reference, expires_at)
  VALUES (repeat('a', 64), 'upload', 'test/private/source.mp4', now() + interval '1 hour')
  RETURNING id INTO test_job;
  INSERT INTO public.jobs(session_token_hash, source_type, source_reference, expires_at)
  VALUES (repeat('b', 64), 'url', 'https://example.com/test.mp4', now() + interval '1 hour')
  RETURNING id INTO other_job;
  INSERT INTO public.clips(job_id, storage_key, title, start_seconds, end_seconds, duration_seconds)
  VALUES (test_job, 'test/private/clip.mp4', 'Test clip', 0, 10, 10)
  RETURNING id INTO test_clip;

  INSERT INTO public.download_events(job_id, clip_id, download_type)
  VALUES (test_job, test_clip, 'free'), (test_job, test_clip, 'free');
  IF (SELECT count(*) FROM public.download_events WHERE job_id = test_job AND download_type = 'free') <> 2 THEN
    RAISE EXCEPTION 'A job must allow exactly two free downloads';
  END IF;
  BEGIN
    INSERT INTO public.download_events(job_id, clip_id, download_type) VALUES (test_job, test_clip, 'free');
    RAISE EXCEPTION 'Third free download was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  BEGIN
    INSERT INTO public.download_events(job_id, clip_id, download_type) VALUES (other_job, test_clip, 'free');
    RAISE EXCEPTION 'Cross-job clip download was accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;

  INSERT INTO public.rewarded_ad_events(job_id, provider, provider_transaction_id)
  VALUES (test_job, 'test-only', test_job::text);
  IF NOT EXISTS (SELECT 1 FROM public.rewarded_ad_events WHERE job_id = test_job AND verification_status = 'pending') THEN
    RAISE EXCEPTION 'Rewards must default to unverified';
  END IF;
  BEGIN
    INSERT INTO public.rewarded_ad_events(job_id, provider, provider_transaction_id)
    VALUES (other_job, 'test-only', test_job::text);
    RAISE EXCEPTION 'Duplicate provider transaction was accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;

  RAISE NOTICE 'PASS: RLS, browser denial, backend grants, hash format, two free downloads, clip ownership and reward replay checks';
  RAISE EXCEPTION USING ERRCODE = 'ZX001', MESSAGE = 'Rollback successful test fixtures';
EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
END;
$$;