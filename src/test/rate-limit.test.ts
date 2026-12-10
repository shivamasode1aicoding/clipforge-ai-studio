import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), duplicate: vi.fn(), insert: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    rpc: mocks.rpc,
    from: () => ({
      select: () => ({ eq: () => ({ gte: mocks.duplicate }) }),
      insert: mocks.insert,
    }),
  },
}));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (options: unknown) => options }));

import { claimJobSlot, readSessionId, trustedClientIp } from "@/lib/rate-limit.server";
import { Route } from "@/routes/api/jobs";

const post = (Route as unknown as {
  server: { handlers: { POST: (input: { request: Request }) => Promise<Response> } };
}).server.handlers.POST;

function request(body: unknown) {
  return new Request("https://clipforge.test/api/jobs", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  // Synthetic test-only value; never read or print the real configured secret.
  vi.stubEnv("CLIPFORGE_RATE_LIMIT_HMAC_SECRET", "synthetic-unit-test-key");
  vi.stubEnv("CLIPFORGE_TRUST_CLOUDFLARE_IP", "");
  mocks.rpc.mockResolvedValue({ data: [{ allowed: true, retry_after_seconds: 0 }], error: null });
  mocks.duplicate.mockResolvedValue({ count: 0, error: null });
  mocks.insert.mockReturnValue({ select: () => ({ single: async () => ({
    data: { id: "test-job", status: "queued", expires_at: "2026-12-11T00:00:00Z" }, error: null,
  }) }) });
});
afterEach(() => vi.unstubAllEnvs());

describe("dedicated rate-limit hashing", () => {
  it("calls the private RPC with dedicated HMACs and five jobs per 3600 seconds", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "different-test-only-credential");
    await claimJobSlot("192.0.2.1", "test-session");
    expect(mocks.rpc).toHaveBeenCalledWith("claim_job_rate_limit", {
      p_ip_hash: createHmac("sha256", "synthetic-unit-test-key").update("ip:192.0.2.1").digest("hex"),
      p_session_hash: createHmac("sha256", "synthetic-unit-test-key").update("session:test-session").digest("hex"),
      p_limit: 5, p_window_seconds: 3600,
    });
  });
  it("fails closed without the dedicated secret, even with a service-role credential", async () => {
    vi.stubEnv("CLIPFORGE_RATE_LIMIT_HMAC_SECRET", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "different-test-only-credential");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await claimJobSlot(null, "session")).toEqual({ allowed: "error" });
    expect(mocks.rpc).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
  it("still enforces session limits when no trustworthy IP is available", async () => {
    await claimJobSlot(null, "test-session");
    expect(mocks.rpc).toHaveBeenCalledWith("claim_job_rate_limit", expect.objectContaining({
      p_ip_hash: null, p_session_hash: expect.stringMatching(/^[0-9a-f]{64}$/), p_limit: 5,
    }));
  });
});

describe("proxy trust", () => {
  it("ignores a supplied Cloudflare header without verified configuration", () => {
    expect(trustedClientIp(new Request("https://clipforge.test", { headers: { "cf-connecting-ip": "192.0.2.1" } }))).toBeNull();
  });
  it("ignores X-Forwarded-For even when Cloudflare trust is enabled", () => {
    vi.stubEnv("CLIPFORGE_TRUST_CLOUDFLARE_IP", "true");
    expect(trustedClientIp(new Request("https://clipforge.test", { headers: { "X-Forwarded-For": "192.0.2.1", "X-Real-IP": "192.0.2.2" } }))).toBeNull();
  });
  it.each(["192.0.2.1", "2001:db8::1"])("accepts a valid edge address only after opt-in: %s", (ip) => {
    vi.stubEnv("CLIPFORGE_TRUST_CLOUDFLARE_IP", "true");
    expect(trustedClientIp(new Request("https://clipforge.test", { headers: { "cf-connecting-ip": ip } }))).toBe(ip);
  });
  it.each(["not-an-ip", "192.0.2.1, 192.0.2.2", "999.1.1.1"])("rejects invalid edge headers: %s", (ip) => {
    vi.stubEnv("CLIPFORGE_TRUST_CLOUDFLARE_IP", "true");
    expect(trustedClientIp(new Request("https://clipforge.test", { headers: { "cf-connecting-ip": ip } }))).toBeNull();
  });
  it("requires a well-formed session cookie", () => {
    expect(readSessionId(new Request("https://clipforge.test", { headers: { cookie: "cf_session=bad" } }))).toBeNull();
  });
});

describe("job endpoint regression without database writes", () => {
  it.each([
    { sourceType: "url", sourceUrl: "https://example.com/video.mp4" },
    { sourceType: "upload", fileName: "video.mp4", fileSize: 1000, mimeType: "video/mp4" },
  ])("accepts valid sources and stores only an access-token digest %#", async (body) => {
    const response = await post({ request: request(body) });
    expect(response.status).toBe(201);
    expect(mocks.rpc).toHaveBeenCalledOnce();
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({
      status: "queued", session_token_hash: expect.stringMatching(/^[0-9a-f]{64}$/),
    }));
    const payload = await response.json() as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(["expiresAt", "jobId", "jobToken", "status"]);
  });
  it("rejects invalid requests before claiming quota", async () => {
    const response = await post({ request: request({ sourceType: "url", sourceUrl: "http://127.0.0.1/video" }) });
    expect(response.status).toBe(400);
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("retains the 60-second duplicate window and skips quota for repeats", async () => {
    mocks.duplicate.mockResolvedValue({ count: 1, error: null });
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T05:30:00Z"));
    try {
      const response = await post({ request: request({ sourceType: "url", sourceUrl: "https://example.com/video" }) });
      expect(response.status).toBe(409);
      expect(mocks.duplicate).toHaveBeenCalledWith("created_at", "2026-12-10T05:29:00.000Z");
      expect(mocks.rpc).not.toHaveBeenCalled();
      expect(mocks.insert).not.toHaveBeenCalled();
    } finally { vi.useRealTimers(); }
  });
  it("returns friendly 429 with retry headers when the database denies a slot", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ allowed: false, retry_after_seconds: 120 }], error: null });
    const response = await post({ request: request({ sourceType: "url", sourceUrl: "https://example.com/video" }) });
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("120");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect((await response.json() as { retryAfterSeconds: number }).retryAfterSeconds).toBe(120);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});