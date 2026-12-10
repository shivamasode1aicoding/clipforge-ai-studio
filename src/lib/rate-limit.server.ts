import { createHmac, randomBytes } from "crypto";
import { isIP } from "node:net";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const JOBS_PER_HOUR = 5;
export const RATE_WINDOW_SECONDS = 3600;
export const SESSION_COOKIE = "cf_session";

// Keyed hash: an IP or session id cannot be recovered or brute-forced without the server secret.
function keyedHash(kind: string, value: string, secret: string): string {
  return createHmac("sha256", secret).update(`${kind}:${value}`).digest("hex");
}

// Opt in only after verifying the hosting edge overwrites this header and
// direct-origin access is blocked. A header alone is not proof of proxy trust.
export function trustedClientIp(request: Request): string | null {
  if (process.env["CLIPFORGE_TRUST_CLOUDFLARE_IP"] !== "true") return null;
  const ip = request.headers.get("cf-connecting-ip")?.trim();
  return ip && isIP(ip) !== 0 ? ip : null;
}

export function readSessionId(request: Request): string | null {
  const m = (request.headers.get("cookie") ?? "").match(/(?:^|;\s*)cf_session=([A-Za-z0-9_-]{43})(?:;|$)/);
  return m?.[1] ?? null;
}

export function newSessionId(): string { return randomBytes(32).toString("base64url"); }

export function sessionCookie(id: string): string {
  return `${SESSION_COOKIE}=${id}; Path=/api; Max-Age=86400; HttpOnly; Secure; SameSite=Strict`;
}

export type RateResult = { allowed: true } | { allowed: false; retryAfter: number } | { allowed: "error" };

export async function claimJobSlot(ip: string | null, sessionId: string): Promise<RateResult> {
  const secret = process.env["CLIPFORGE_RATE_LIMIT_HMAC_SECRET"];
  if (!secret?.trim()) {
    console.error("Rate limiting is unavailable: dedicated HMAC secret is not configured.");
    return { allowed: "error" };
  }
  const { data, error } = await supabaseAdmin.rpc("claim_job_rate_limit" as never, {
    p_ip_hash: ip ? keyedHash("ip", ip, secret) : null,
    p_session_hash: keyedHash("session", sessionId, secret),
    p_limit: JOBS_PER_HOUR,
    p_window_seconds: RATE_WINDOW_SECONDS,
  } as never);
  const row = (data as { allowed: boolean; retry_after_seconds: number }[] | null)?.[0];
  if (error || !row) { console.error("rate limit check failed", error?.code); return { allowed: "error" }; }
  return row.allowed ? { allowed: true } : { allowed: false, retryAfter: row.retry_after_seconds };
}
