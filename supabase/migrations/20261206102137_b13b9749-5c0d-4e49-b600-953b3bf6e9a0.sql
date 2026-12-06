CREATE POLICY deny_browser_access ON public.jobs FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_browser_access ON public.clips FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_browser_access ON public.download_events FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY deny_browser_access ON public.rewarded_ad_events FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);