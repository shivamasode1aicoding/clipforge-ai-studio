import { createFileRoute } from "@tanstack/react-router";
import { MAX_BODY_BYTES, validateJobRequest } from "@/lib/job-request";

const headers = { "Cache-Control": "no-store" };
const fail = (status: number, error: string) => Response.json({ error }, { status, headers });

// create-job: account-free job creation. Returns only the job ID, its access token and status.
export const Route = createFileRoute("/api/jobs")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return fail(415, "Content-Type must be application/json.");
        if (Number(request.headers.get("content-length") ?? "0") > MAX_BODY_BYTES) return fail(413, "Request body is too large.");
        const text = await request.text();
        if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return fail(413, "Request body is too large.");
        let body: unknown;
        try { body = JSON.parse(text); } catch { return fail(400, "Request body must be valid JSON."); }
        const check = validateJobRequest(body);
        if (!check.ok) return fail(400, check.error);
        const { createQueuedJob } = await import("@/lib/jobs.server");
        const result = await createQueuedJob(check.job);
        if (result.kind === "duplicate") return fail(409, "This video was just submitted. Please wait a minute before trying again.");
        if (result.kind === "error") return fail(500, "Could not create the job.");
        const { jobId, jobToken, status, expiresAt } = result;
        return Response.json({ jobId, jobToken, status, expiresAt }, { status: 201, headers });
      },
    },
  },
});
