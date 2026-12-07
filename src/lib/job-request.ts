/** Pure validation for job-creation requests (shared by the server endpoint and tests). */
import { z } from "zod";

export const MAX_BODY_BYTES = 4096;
export const MAX_URL_LENGTH = 2048;
export const MAX_FILE_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB
export const JOB_TTL_HOURS = 24;
export const DUPLICATE_WINDOW_SECONDS = 60;
const MIME_BY_EXT: Record<string, string> = { mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm" };

function isBlockedHost(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "");
  if (h === "localhost" || /\.(localhost|local|internal|lan|home|arpa)$/.test(h)) return true;
  if (h.includes(":")) return true; // IPv6 literal
  if (/^[\d.]+$/.test(h) || /^0x/i.test(h)) return true; // IPv4 / numeric literals
  return !h.includes(".");
}

const urlRequest = z.strictObject({
  sourceType: z.literal("url"),
  sourceUrl: z.string().trim().min(1, "sourceUrl is required.").max(MAX_URL_LENGTH, "sourceUrl is too long."),
});
const uploadRequest = z.strictObject({
  sourceType: z.literal("upload"),
  fileName: z.string().trim().min(1).max(255).refine((n) => !/[\u0000-\u001f/\\]/.test(n), "fileName contains invalid characters."),
  fileSize: z.number().int().positive().max(MAX_FILE_BYTES, "fileSize must not exceed 2 GB."),
  mimeType: z.string().max(100),
});
const jobRequest = z.discriminatedUnion("sourceType", [urlRequest, uploadRequest]);

export type ValidJob = { sourceType: "url" | "upload"; sourceReference: string };
export type ValidationResult = { ok: true; job: ValidJob } | { ok: false; error: string };

export function validateJobRequest(input: unknown): ValidationResult {
  const parsed = jobRequest.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path.join(".") || "request";
    return { ok: false, error: `Invalid ${field}: ${issue?.message ?? "invalid value"}` };
  }
  const d = parsed.data;
  if (d.sourceType === "url") {
    let u: URL;
    try { u = new URL(d.sourceUrl); } catch { return { ok: false, error: "sourceUrl is not a valid URL." }; }
    if (u.protocol !== "https:" && u.protocol !== "http:") return { ok: false, error: "Only http and https links are accepted." };
    if (u.username || u.password) return { ok: false, error: "Links containing credentials are not accepted." };
    if (u.port && u.port !== "80" && u.port !== "443") return { ok: false, error: "Links with custom ports are not accepted." };
    if (isBlockedHost(u.hostname)) return { ok: false, error: "This link's host is not accepted." };
    u.hash = "";
    return { ok: true, job: { sourceType: "url", sourceReference: u.toString() } };
  }
  const ext = d.fileName.toLowerCase().split(".").pop() ?? "";
  const expected = MIME_BY_EXT[ext];
  if (!expected || !d.fileName.includes(".")) return { ok: false, error: "Only MP4, MOV and WEBM files are accepted." };
  if (d.mimeType !== "" && d.mimeType !== expected) return { ok: false, error: "mimeType does not match the file extension." };
  // Upload transfer is not implemented yet; the reference records the declared file only.
  return { ok: true, job: { sourceType: "upload", sourceReference: `upload-pending:${d.fileSize}:${d.fileName}` } };
}
