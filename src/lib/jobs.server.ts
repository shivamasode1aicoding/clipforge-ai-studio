import { createHash, randomBytes } from "crypto";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { claimJobSlot } from "./rate-limit.server";
import { DUPLICATE_WINDOW_SECONDS, JOB_TTL_HOURS, type ValidJob } from "./job-request";

export function newJobToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url"); // 256 bits
  return { token, hash: createHash("sha256").update(token).digest("hex") };
}

export type CreateJobResult =
  | { kind: "created"; jobId: string; jobToken: string; status: string; expiresAt: string }
  | { kind: "duplicate" }
  | { kind: "rate_limited"; retryAfter: number }
  | { kind: "error" };

export async function createQueuedJob(job: ValidJob, client: { ip: string | null; sessionId: string }): Promise<CreateJobResult> {
  const since = new Date(Date.now() - DUPLICATE_WINDOW_SECONDS * 1000).toISOString();
  const dup = await supabaseAdmin.from("jobs").select("id", { count: "exact", head: true })
    .eq("source_reference", job.sourceReference).gte("created_at", since);
  if (dup.error) { console.error("create-job duplicate check failed", dup.error.code); return { kind: "error" }; }
  if ((dup.count ?? 0) > 0) return { kind: "duplicate" };

  // Only requests that pass validation and the repeat check use up quota.
  const slot = await claimJobSlot(client.ip, client.sessionId);
  if (slot.allowed === "error") return { kind: "error" };
  if (!slot.allowed) return { kind: "rate_limited", retryAfter: slot.retryAfter };

  const { token, hash } = newJobToken();
  const now = new Date();
  const { data, error } = await supabaseAdmin.from("jobs").insert({
    session_token_hash: hash,
    status: "queued",
    source_type: job.sourceType,
    source_reference: job.sourceReference,
    created_at: now.toISOString(),
    expires_at: new Date(now.getTime() + JOB_TTL_HOURS * 3600_000).toISOString(),
  }).select("id, status, expires_at").single();
  if (error || !data) { console.error("create-job insert failed", error?.code); return { kind: "error" }; }
  return { kind: "created", jobId: data.id, jobToken: token, status: data.status, expiresAt: data.expires_at };
}
