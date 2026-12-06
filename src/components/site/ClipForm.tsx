import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { FileVideo, Link2, Loader2, Upload, X, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  ACCEPTED_EXTENSIONS,
  BackendNotConnectedError,
  formatBytes,
  isAcceptedFile,
  isValidHttpUrl,
  submitUrlJob,
  uploadVideoJob,
} from "@/lib/clip-api";

type Mode = "url" | "upload";

export function ClipForm() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("url");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; notConnected: boolean } | null>(null);
  const abortRef = useRef<(() => void) | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const attemptRef = useRef(0);

  useEffect(() => () => {
    attemptRef.current += 1;
    abortRef.current?.();
  }, []);

  const pickFile = (f: File | undefined) => {
    setError(null);
    if (!f) return;
    if (!isAcceptedFile(f)) {
      setError({ message: "Unsupported file type. Please choose an MP4, MOV or WEBM video.", notConnected: false });
      return;
    }
    setFile(f);
    setProgress(null);
  };

  const removeFile = () => {
    attemptRef.current += 1;
    abortRef.current?.();
    abortRef.current = null;
    setFile(null);
    setProgress(null);
    setBusy(false);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const fail = (e: unknown) => {
    setError({
      message: e instanceof Error ? e.message : "Something went wrong.",
      notConnected: e instanceof BackendNotConnectedError,
    });
    setBusy(false);
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (busy) return;
    const attempt = ++attemptRef.current;
    setError(null);
    if (mode === "url") {
      if (!isValidHttpUrl(url)) {
        setError({ message: "Please enter a valid link starting with http:// or https://", notConnected: false });
        return;
      }
      setBusy(true);
      try {
        const { jobId } = await submitUrlJob(url.trim());
        await navigate({ to: "/processing", search: { job: jobId } });
      } catch (e) {
        fail(e);
      }
    } else {
      if (!file) {
        setError({ message: "Please choose a video file first.", notConnected: false });
        return;
      }
      setBusy(true);
      setProgress(0);
      const up = uploadVideoJob(file, setProgress);
      abortRef.current = up.abort;
      try {
        const { jobId } = await up.promise;
        if (attempt !== attemptRef.current) return;
        await navigate({ to: "/processing", search: { job: jobId } });
      } catch (e) {
        if (attempt !== attemptRef.current) return;
        setProgress(null);
        fail(e);
      } finally {
        if (attempt === attemptRef.current) abortRef.current = null;
      }
    }
  };

  const tab = (m: Mode, label: string, Icon: typeof Link2) => (
    <Button
      type="button"
      variant="ghost"
      disabled={busy}
      role="tab"
      aria-selected={mode === m}
      onClick={() => {
        setMode(m);
        setError(null);
      }}
      className={cn(
        "flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
        mode === m ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="size-4" /> {label}
    </Button>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="w-full rounded-3xl border bg-card p-4 shadow-soft sm:p-6">
      <div role="tablist" aria-label="Input mode" className="mb-5 flex gap-1 rounded-full bg-secondary p-1">
        {tab("url", "Video URL", Link2)}
        {tab("upload", "Upload Video", Upload)}
      </div>

      {mode === "url" ? (
        <div className="space-y-2">
          <label htmlFor="video-url" className="text-sm font-medium">Video link</label>
          <input
            id="video-url"
            type="url"
            inputMode="url"
            placeholder="https://example.com/your-video"
            value={url}
            disabled={busy}
            onChange={(e) => setUrl(e.target.value)}
            className="h-12 w-full rounded-xl border bg-background px-4 text-base outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
          />
        </div>
      ) : file ? (
        <div className="rounded-2xl border bg-background p-4">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
            <FileVideo className="size-8 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="truncate font-medium">{file.name}</p>
              <p className="text-sm text-muted-foreground">{formatBytes(file.size)}</p>
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={removeFile} aria-label="Remove file" className="rounded-full">
              <X className="size-4" />
            </Button>
          </div>
          {progress !== null && (
            <div className="mt-4 space-y-1">
              <Progress value={progress} aria-label="Upload progress" />
              <p className="text-xs text-muted-foreground">
                {progress < 100 ? `Uploading… ${Math.round(progress)}%` : "Waiting for the server to confirm the upload…"}
              </p>
            </div>
          )}
        </div>
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pickFile(e.dataTransfer.files[0]);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-10 text-center transition-colors focus-within:outline-2 focus-within:outline-ring",
            dragging ? "border-primary bg-primary/5" : "hover:border-primary/60",
          )}
        >
          <Upload className="size-8 text-primary" />
          <span className="font-medium">Drag & drop your video here</span>
          <span className="text-sm text-muted-foreground">or click to browse · MP4, MOV, WEBM</span>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS.join(",") + ",video/mp4,video/quicktime,video/webm"}
            className="sr-only"
            onChange={(e) => pickFile(e.target.files?.[0])}
          />
        </label>
      )}

      {error && (
        <div role="alert" className="mt-4 flex gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
          <div>
            <p>{error.message}</p>
            {error.notConnected && (
              <Link to="/processing" search={{ demo: true }} className="mt-1 inline-block font-medium text-primary underline-offset-4 hover:underline">
                View a demonstration of the processing screen →
              </Link>
            )}
          </div>
        </div>
      )}

      <Button type="submit" size="lg" disabled={busy} className="mt-5 h-12 w-full rounded-xl text-base font-semibold">
        {busy ? <><Loader2 className="size-4 animate-spin" /> Working…</> : "Generate Clips"}
      </Button>

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        Supported uploads: MP4, MOV, WEBM. Only submit videos you own or have permission to use.
        Links are checked by our server, which may reject unsupported or restricted sources.
      </p>
    </form>
  );
}
