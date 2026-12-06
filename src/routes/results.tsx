import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { AlertCircle, Download, Loader2, Lock, Play, PlayCircle } from "lucide-react";
import { PageFrame, DemoBadge } from "@/components/site/SiteChrome";
import { AdSlot } from "@/components/site/AdSlot";
import { Button } from "@/components/ui/button";
import { type Clip, FREE_DOWNLOADS, formatDuration, getJobResults, requestDownload } from "@/lib/clip-api";

export const Route = createFileRoute("/results")({
  validateSearch: (s: Record<string, unknown>): { job?: string; demo?: boolean } => ({
    ...(typeof s["job"] === "string" ? { job: s["job"] } : {}),
    ...(s["demo"] === true || s["demo"] === "true" ? { demo: true } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Your clips — ClipForge AI" },
      { name: "description", content: "Preview and download your short clips." },
      { property: "og:title", content: "Your clips — ClipForge AI" },
      { property: "og:description", content: "Preview and download your short clips." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Results,
});

const demoClips: Clip[] = [
  { id: "d1", title: "The one habit that changed everything", durationSeconds: 42, previewUrl: "" },
  { id: "d2", title: "Why most people quit too early", durationSeconds: 31, previewUrl: "" },
  { id: "d3", title: "The surprising answer to the big question", durationSeconds: 55, previewUrl: "" },
  { id: "d4", title: "A 30-second tip you can use today", durationSeconds: 28, previewUrl: "" },
];

function Results() {
  const { job, demo } = Route.useSearch();
  return (
    <PageFrame>
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
        {job ? <RealResults jobId={job} /> : demo ? <ResultsView clips={demoClips} remaining={FREE_DOWNLOADS} demo /> : (
          <div className="rounded-3xl border bg-card p-8 text-center">
            <h1 className="font-display text-2xl font-bold">No clips yet</h1>
            <p className="mt-2 text-muted-foreground">Create clips from the homepage first.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button asChild><Link to="/">Go to homepage</Link></Button>
              <Button asChild variant="outline"><Link to="/results" search={{ demo: true }}>View demo layout</Link></Button>
            </div>
          </div>
        )}
      </section>
    </PageFrame>
  );
}

function RealResults({ jobId }: { jobId: string }) {
  const q = useQuery({ queryKey: ["results", jobId], queryFn: () => getJobResults(jobId), retry: 1 });
  if (q.isPending) return <p className="flex justify-center gap-2 text-muted-foreground"><Loader2 className="size-5 animate-spin" /> Loading clips…</p>;
  if (q.isError)
    return (
      <div role="alert" className="rounded-3xl border border-destructive/40 bg-card p-8 text-center">
        <AlertCircle className="mx-auto size-8 text-destructive" />
        <p className="mt-3">{q.error.message}</p>
      </div>
    );
  return <ResultsView clips={q.data.clips} remaining={q.data.downloadsRemaining} jobId={jobId} />;
}

function ResultsView({ clips, remaining: initial, demo, jobId }: { clips: Clip[]; remaining: number; demo?: boolean; jobId?: string }) {
  const [remaining, setRemaining] = useState(initial);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const used = remaining <= 0;

  const download = async (clip: Clip) => {
    if (!jobId) return;
    setError(null);
    setBusyId(clip.id);
    try {
      const r = await requestDownload(jobId, clip.id);
      setRemaining(r.downloadsRemaining);
      window.location.assign(r.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      {demo && <div className="mb-4 flex justify-center"><DemoBadge /></div>}
      <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-bold tracking-tight">{demo ? "Results layout preview" : "Your clips are ready"}</h1>
          <p className="mt-1 text-muted-foreground">
            {demo ? "Sample cards showing how finished clips will appear. These are not real clips." : "Clips are deleted automatically after a short time."}
          </p>
        </div>
        <div className="rounded-2xl border bg-card px-4 py-3 text-sm" aria-live="polite">
          <span className="font-display text-2xl font-bold text-primary">{remaining}</span> of {FREE_DOWNLOADS} free downloads remaining
        </div>
      </div>

      {used && (
        <div role="status" className="mt-6 rounded-2xl border bg-secondary p-4 text-sm">
          You've used your two free downloads for this job.
        </div>
      )}
      {error && <p role="alert" className="mt-6 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm">{error}</p>}

      <div className="mt-6 rounded-2xl border border-dashed border-ad-border bg-ad p-4">
        <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="min-w-0 text-sm">
            <p className="font-semibold">Need one more download?</p>
            <p className="text-muted-foreground">Rewarded ads are coming soon. This option is disabled until a verified ad provider is connected.</p>
          </div>
          <Button variant="outline" disabled aria-disabled="true" className="h-auto min-h-9 w-full whitespace-normal text-center sm:w-auto sm:max-w-xs"><PlayCircle className="size-4" /> Watch an Ad to Unlock One More Download</Button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {clips.map((c) => (
          <article key={c.id} className="overflow-hidden rounded-3xl border bg-card shadow-soft">
            <div className="relative aspect-[9/16] bg-clip-gradient">
              {c.previewUrl ? (
                <video src={c.previewUrl} controls preload="none" playsInline className="size-full object-cover" aria-label={`Preview of ${c.title}`} />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-3 p-4 text-center text-primary-foreground">
                  <span className="inline-flex size-14 items-center justify-center rounded-full bg-background/20 backdrop-blur-sm"><Play className="size-6" /></span>
                  <span className="rounded-md bg-background/25 px-2 py-1 text-xs font-semibold uppercase tracking-wider">Sample preview</span>
                </div>
              )}
              <span className="absolute right-3 top-3 rounded-full bg-background/80 px-2 py-0.5 text-xs font-semibold text-foreground">{formatDuration(c.durationSeconds)}</span>
            </div>
            <div className="space-y-3 p-4">
              <h2 className="line-clamp-2 font-semibold leading-snug">{c.title}</h2>
              <p className="text-xs text-muted-foreground">Duration {formatDuration(c.durationSeconds)}</p>
              <Button className="w-full" disabled={demo || used || busyId !== null} onClick={() => void download(c)}>
                {busyId === c.id ? <Loader2 className="size-4 animate-spin" /> : used ? <Lock className="size-4" /> : <Download className="size-4" />}
                {demo ? "Download (demo – disabled)" : used ? "No downloads left" : "Download"}
              </Button>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-12 flex justify-center">
        <AdSlot variant="content" className="hidden md:flex" />
        <AdSlot variant="mobile" className="md:hidden" />
      </div>
    </>
  );
}
