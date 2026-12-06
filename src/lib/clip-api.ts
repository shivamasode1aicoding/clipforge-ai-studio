/**
 * Frontend contract for the future ClipForge backend (Supabase + Cloudflare R2 + Modal worker).
 * Nothing here processes video. Every call goes to the backend at VITE_API_BASE_URL;
 * while that is not set, calls fail with BackendNotConnectedError so the UI never fakes success.
 */

export const ACCEPTED_TYPES = ["video/mp4", "video/quicktime", "video/webm"] as const;
export const ACCEPTED_EXTENSIONS = [".mp4", ".mov", ".webm"] as const;
export const FREE_DOWNLOADS = 2;

export const JOB_STAGES = [
  { id: "validating", label: "Validating video" },
  { id: "ingesting", label: "Uploading or fetching video" },
  { id: "transcribing", label: "Transcribing audio" },
  { id: "highlights", label: "Finding interesting moments" },
  { id: "reframing", label: "Creating vertical clips" },
  { id: "captions", label: "Adding captions" },
  { id: "rendering", label: "Rendering final videos" },
] as const;
export type JobStageId = (typeof JOB_STAGES)[number]["id"];

export type JobStatus = {
  jobId: string;
  state: "queued" | "running" | "completed" | "failed";
  stage: JobStageId;
  error?: string;
};

export type Clip = { id: string; title: string; durationSeconds: number; previewUrl: string };

export class BackendNotConnectedError extends Error {
  constructor() {
    super("The processing service isn't connected yet. Your video was not sent anywhere.");
  }
}

function apiBase(): string {
  const base = import.meta.env["VITE_API_BASE_URL"] as string | undefined;
  if (!base) throw new BackendNotConnectedError();
  return base.replace(/\/$/, "");
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value.trim());
    return (u.protocol === "http:" || u.protocol === "https:") && u.hostname.includes(".");
  } catch {
    return false;
  }
}

export function isAcceptedFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return (
    (ACCEPTED_TYPES as readonly string[]).includes(file.type) ||
    ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext))
  );
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v < 10 ? 1 : 0)} ${units[i] ?? "GB"}`;
}

export function formatDuration(s: number): string {
  const seconds = Math.max(0, Math.round(s));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export async function submitUrlJob(url: string): Promise<{ jobId: string }> {
  const res = await fetch(`${apiBase()}/jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sourceUrl: url }),
  });
  if (!res.ok) throw new Error((await res.text()) || "The server rejected this link.");
  return (await res.json()) as { jobId: string };
}

/** Uploads to the backend; resolves only when the server confirms receipt. */
export function uploadVideoJob(
  file: File,
  onProgress: (percent: number) => void,
): { promise: Promise<{ jobId: string }>; abort: () => void } {
  const xhr = new XMLHttpRequest();
  const promise = new Promise<{ jobId: string }>((resolve, reject) => {
    let base: string;
    try {
      base = apiBase();
    } catch (e) {
      reject(e);
      return;
    }
    xhr.open("POST", `${base}/uploads`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress((e.loaded / e.total) * 100);
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error("The upload was not accepted by the server."));
        return;
      }
      try {
        const result = JSON.parse(xhr.responseText) as { jobId?: unknown };
        if (typeof result?.jobId !== "string" || !result.jobId.trim()) {
          reject(new Error("The server did not confirm a video job. Please try again."));
          return;
        }
        resolve({ jobId: result.jobId });
      } catch {
        reject(new Error("The server returned an invalid upload confirmation. Please try again."));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));
    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
  return { promise, abort: () => xhr.abort() };
}

export async function getJobStatus(jobId: string): Promise<JobStatus> {
  const res = await fetch(`${apiBase()}/jobs/${encodeURIComponent(jobId)}`);
  if (!res.ok) throw new Error("Could not read job status.");
  return (await res.json()) as JobStatus;
}

export type JobResults = { clips: Clip[]; downloadsRemaining: number };

/** Download allowance is tracked by the backend, never trusted from the browser. */
export async function getJobResults(jobId: string): Promise<JobResults> {
  const res = await fetch(`${apiBase()}/jobs/${encodeURIComponent(jobId)}/clips`);
  if (!res.ok) throw new Error("Could not load clips.");
  return (await res.json()) as JobResults;
}

/** Returns a short-lived signed download URL from the backend and decrements the allowance there. */
export async function requestDownload(jobId: string, clipId: string): Promise<{ url: string; downloadsRemaining: number }> {
  const res = await fetch(`${apiBase()}/jobs/${encodeURIComponent(jobId)}/clips/${encodeURIComponent(clipId)}/download`, { method: "POST" });
  if (!res.ok) throw new Error(res.status === 403 ? "No free downloads left for this job." : "Download failed.");
  return (await res.json()) as { url: string; downloadsRemaining: number };
}
