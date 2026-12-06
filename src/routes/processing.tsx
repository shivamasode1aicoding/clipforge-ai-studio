import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { PageFrame, DemoBadge } from "@/components/site/SiteChrome";
import { AdSlot } from "@/components/site/AdSlot";
import { Button } from "@/components/ui/button";
import { getJobStatus, JOB_STAGES } from "@/lib/clip-api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/processing")({
  validateSearch: (s: Record<string, unknown>): { job?: string; demo?: boolean } => ({
    ...(typeof s["job"] === "string" ? { job: s["job"] } : {}),
    ...(s["demo"] === true || s["demo"] === "true" ? { demo: true } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Processing — ClipForge AI" },
      { name: "description", content: "Your video is being turned into short clips." },
      { property: "og:title", content: "Processing — ClipForge AI" },
      { property: "og:description", content: "Your video is being turned into short clips." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Processing,
});

function Processing() {
  const { job, demo } = Route.useSearch();
  return (
    <PageFrame>
      <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        {job ? <RealJob jobId={job} /> : demo ? <DemoJob /> : <NoJob />}
        <div className="mt-12 flex justify-center">
          <AdSlot variant="content" className="hidden md:flex" />
          <AdSlot variant="mobile" className="md:hidden" />
        </div>
      </section>
    </PageFrame>
  );
}

function NoJob() {
  return (
    <div className="rounded-3xl border bg-card p-8 text-center">
      <h1 className="font-display text-2xl font-bold">No video in progress</h1>
      <p className="mt-2 text-muted-foreground">Start from the homepage to create clips.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button asChild><Link to="/">Go to homepage</Link></Button>
        <Button asChild variant="outline"><Link to="/processing" search={{ demo: true }}>View demonstration</Link></Button>
      </div>
    </div>
  );
}

function RealJob({ jobId }: { jobId: string }) {
  const q = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => getJobStatus(jobId),
    refetchInterval: (query) => {
      const st = query.state.data?.state;
      return st === "completed" || st === "failed" ? false : 3000;
    },
    retry: 1,
  });
  if (q.isError)
    return (
      <div role="alert" className="rounded-3xl border border-destructive/40 bg-card p-8 text-center">
        <AlertCircle className="mx-auto size-8 text-destructive" />
        <h1 className="mt-3 font-display text-2xl font-bold">Can't read job status</h1>
        <p className="mt-2 text-muted-foreground">{q.error.message}</p>
        <Button asChild className="mt-6"><Link to="/">Back to homepage</Link></Button>
      </div>
    );
  const status = q.data;
  const idx = status ? JOB_STAGES.findIndex((s) => s.id === status.stage) : -1;
  return (
    <>
      <Header title={status?.state === "completed" ? "Your clips are ready" : status?.state === "failed" ? "Processing stopped" : "Creating your clips"} />
      {status?.state === "failed" && (
        <p role="alert" className="mb-4 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm">{status.error ?? "Processing failed."}</p>
      )}
      <StageList current={idx} done={status?.state === "completed"} failed={status?.state === "failed"} />
      {status?.state === "failed" && <Button asChild className="mt-6"><Link to="/">Try another video</Link></Button>}
      {status?.state === "completed" && (
        <Button asChild size="lg" className="mt-6 w-full"><Link to="/results" search={{ job: jobId }}>View clips</Link></Button>
      )}
    </>
  );
}

function DemoJob() {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || step >= JOB_STAGES.length) return;
    const t = setTimeout(() => setStep((s) => s + 1), 1400);
    return () => clearTimeout(t);
  }, [step, paused]);
  const done = step >= JOB_STAGES.length;
  return (
    <>
      <div className="mb-4 flex justify-center"><DemoBadge /></div>
      <Header title="Processing preview" />
      <p className="mb-6 rounded-xl border border-ad-border bg-ad p-3 text-center text-sm">
        This is an animated demonstration of the screen. No video was uploaded and no AI processing is happening.
      </p>
      <StageList current={step} done={done} />
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {!done && <Button variant="outline" onClick={() => setPaused((p) => !p)}>{paused ? "Resume demo" : "Pause demo"}</Button>}
        <Button variant="outline" onClick={() => { setStep(0); setPaused(false); }}>Restart demo</Button>
        {done && <Button asChild><Link to="/results" search={{ demo: true }}>See demo results layout</Link></Button>}
      </div>
    </>
  );
}

function Header({ title }: { title: string }) {
  return <h1 className="mb-6 text-center font-display text-3xl font-bold tracking-tight">{title}</h1>;
}

function StageList({ current, done, failed = false }: { current: number; done: boolean; failed?: boolean }) {
  return (
    <ol className="space-y-2 rounded-3xl border bg-card p-4 shadow-soft sm:p-6" aria-live="polite">
      {JOB_STAGES.map((s, i) => {
        const state = done || i < current ? "done" : i === current ? failed ? "failed" : "active" : "pending";
        return (
          <li key={s.id} className={cn("flex items-center gap-3 rounded-xl px-3 py-3", state === "active" && "bg-primary/10")}>
            <span className={cn(
              "inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-xs",
              state === "done" && "border-success bg-success text-primary-foreground",
              state === "active" && "border-primary text-primary",
            )}>
              {state === "done" ? <Check className="size-4" /> : state === "failed" ? <AlertCircle className="size-4 text-destructive" /> : state === "active" ? <Loader2 className="size-4 animate-spin" /> : i + 1}
            </span>
            <span className={cn("text-sm", state === "pending" ? "text-muted-foreground" : "font-medium")}>{s.label}</span>
            <span className="sr-only">{state}</span>
          </li>
        );
      })}
    </ol>
  );
}
