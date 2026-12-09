import { createFileRoute } from "@tanstack/react-router";
import { MAX_BODY_BYTES, validateJobRequest } from "@/lib/job-request";

const baseHeaders = { "Cache-Control": "no-store" };
const fail = (status: number, error: string) => Response.json({ error }, { status, headers: baseHeaders });

// create-job: account-free job creation. Returns only the job ID, its access token and status.
export const Route = createFileRoute("/api/jobs")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const headers: Record<string, string> = { ...baseHeaders };
        if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return fail(415, "Content-Type must be application/json.");
        if (Number(request.headers.get("content-length") ?? "0") > MAX_BODY_BYTES) return fail(413, "Request body is too large.");
        const text = await request.text();
        if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return fail(413, "Request body is too large.");
        let body: unknown;
        try { body = JSON.parse(text); } catch { return fail(400, "Request body must be valid JSON."); }
        const check = validateJobRequest(body);
        if (!check.ok) return fail(400, check.error);
        const { createQueuedJob } = await import("@/lib/jobs.server");
        const rl = await import("@/lib/rate-limit.server");
        const existing = rl.readSessionId(request);
        const sessionId = existing ?? rl.newSessionId();
        const result = await createQueuedJob(check.job, { ip: rl.trustedClientIp(request), sessionId });
        if (!existing) headers["Set-Cookie"] = rl.sessionCookie(sessionId);
        if (result.kind === "rate_limited") {
          const minutes = Math.ceil(result.retryAfter / 60);
          return Response.json({ error: `You've reached the limit of ${rl.JOBS_PER_HOUR} new videos per hour. Please try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`, retryAfterSeconds: result.retryAfter },
            { status: 429, headers: { ...headers, "Retry-After": String(result.retryAfter) } });
        }
        if (result.kind === "duplicate") return fail(409, "This video was just submitted. Please wait a minute before trying again.");
        if (result.kind === "error") return fail(500, "Could not create the job.");
        const { jobId, jobToken, status, expiresAt } = result;
        return Response.json({ jobId, jobToken, status, expiresAt }, { status: 201, headers });
      },
    },
  },
});
