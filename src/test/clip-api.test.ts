import { describe, expect, it } from "vitest";
import { FREE_DOWNLOADS, JOB_STAGES, formatDuration, isAcceptedFile, isValidHttpUrl, submitUrlJob, BackendNotConnectedError } from "@/lib/clip-api";

describe("ClipForge frontend rules", () => {
  it("includes two free downloads per job", () => {
    expect(FREE_DOWNLOADS).toBe(2);
  });
  it.each(["mp4", "mov", "webm"])("accepts a %s upload", (extension) => {
    expect(isAcceptedFile(new File(["video"], `video.${extension}`))).toBe(true);
  });
  it("rejects unsupported files", () => {
    expect(isAcceptedFile(new File(["text"], "notes.txt", { type: "text/plain" }))).toBe(false);
  });
  it("accepts only formatted HTTP or HTTPS links", () => {
    expect(isValidHttpUrl("https://example.com/video")).toBe(true);
    expect(isValidHttpUrl("http://example.com/video")).toBe(true);
    expect(isValidHttpUrl("ftp://example.com/video")).toBe(false);
    expect(isValidHttpUrl("not a link")).toBe(false);
  });
  it("keeps all seven processing stages in order", () => {
    expect(JOB_STAGES.map(stage => stage.id)).toEqual(["validating", "ingesting", "transcribing", "highlights", "reframing", "captions", "rendering"]);
  });
  it("does not fake a successful job when disconnected", async () => {
    await expect(submitUrlJob("https://example.com/video")).rejects.toBeInstanceOf(BackendNotConnectedError);
  });
  it("formats rounded durations without sixty-second remainders", () => {
    expect(formatDuration(59.6)).toBe("1:00");
    expect(formatDuration(42)).toBe("0:42");
  });
});