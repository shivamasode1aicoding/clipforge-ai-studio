import { describe, expect, it } from "vitest";
import { validateJobRequest } from "@/lib/job-request";

describe("job creation validation", () => {
  it("accepts a public https video link", () => {
    expect(validateJobRequest({ sourceType: "url", sourceUrl: "https://example.com/v.mp4#t=1" }))
      .toEqual({ ok: true, job: { sourceType: "url", sourceReference: "https://example.com/v.mp4" } });
  });
  it.each(["ftp://example.com/v", "http://localhost/v", "http://127.0.0.1/v", "http://[::1]/v", "https://user:pw@example.com/v", "https://example.com:8080/v", "http://intranet/v"])(
    "rejects unsafe link %s", (sourceUrl) => expect(validateJobRequest({ sourceType: "url", sourceUrl }).ok).toBe(false));
  it("accepts valid upload metadata", () => {
    expect(validateJobRequest({ sourceType: "upload", fileName: "talk.mp4", fileSize: 1000, mimeType: "video/mp4" }).ok).toBe(true);
  });
  it.each([
    { sourceType: "upload", fileName: "notes.txt", fileSize: 10, mimeType: "text/plain" },
    { sourceType: "upload", fileName: "a.mp4", fileSize: 0, mimeType: "video/mp4" },
    { sourceType: "upload", fileName: "a.mp4", fileSize: 3 * 1024 ** 3, mimeType: "video/mp4" },
    { sourceType: "upload", fileName: "a.mov", fileSize: 10, mimeType: "video/mp4" },
    { sourceType: "upload", fileName: "../a.mp4", fileSize: 10, mimeType: "video/mp4" },
  ])("rejects bad upload metadata %#", (body) => expect(validateJobRequest(body).ok).toBe(false));
  it("rejects unknown source types, missing and extra fields", () => {
    expect(validateJobRequest({ sourceType: "ftp" }).ok).toBe(false);
    expect(validateJobRequest({ sourceType: "url" }).ok).toBe(false);
    expect(validateJobRequest({ sourceType: "url", sourceUrl: "https://example.com/v", status: "completed" }).ok).toBe(false);
    expect(validateJobRequest(null).ok).toBe(false);
  });
});
