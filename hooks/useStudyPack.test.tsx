import { act, renderHook } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useStudyPack } from "@/hooks/useStudyPack";
import { MOCK_STUDY_PACK } from "@/lib/mock-study-pack";

const NOTES =
  "Photosynthesis converts light energy into chemical energy inside plants.";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useStudyPack", () => {
  it("returns validated study pack data on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json(MOCK_STUDY_PACK)),
    );

    const { result } = renderHook(() => useStudyPack());

    await act(async () => {
      await result.current.generate(NOTES);
    });

    expect(result.current.state.status).toBe("success");

    if (result.current.state.status === "success") {
      expect(result.current.state.data.quiz).toHaveLength(5);
    }
  });

  it("maps a non-JSON success body to INVALID_MODEL_OUTPUT", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("not json", { status: 200 })),
    );

    const { result } = renderHook(() => useStudyPack());

    await act(async () => {
      await result.current.generate(NOTES);
    });

    expect(result.current.state).toMatchObject({
      status: "error",
      code: "INVALID_MODEL_OUTPUT",
    });
  });

  it("still validates the schema after the lazy import resolves", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({ summary: "too short", keyConcepts: [], quiz: [] }),
      ),
    );

    const { result } = renderHook(() => useStudyPack());

    await act(async () => {
      await result.current.generate(NOTES);
    });

    expect(result.current.state).toMatchObject({
      status: "error",
      code: "INVALID_MODEL_OUTPUT",
    });
  });

  it("maps an unrecognized error body to UNKNOWN", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({ error: { code: 42 } }, { status: 500 }),
      ),
    );

    const { result } = renderHook(() => useStudyPack());

    await act(async () => {
      await result.current.generate(NOTES);
    });

    expect(result.current.state).toMatchObject({
      status: "error",
      code: "UNKNOWN",
    });
  });

  it("keeps Zod out of the statically imported client bundle", () => {
    const source = readFileSync(
      resolve(process.cwd(), "hooks/useStudyPack.ts"),
      "utf8",
    );

    // Zod and the schema must only be reached through the lazy import so the
    // initial client bundle stays small.
    expect(source).not.toMatch(/from\s+["']zod["']/);
    expect(source).not.toMatch(/from\s+["']@\/lib\/schema["']/);
    expect(source).toMatch(/await import\(["']@\/lib\/schema["']\)/);
  });

  it("exposes Retry-After seconds for rate-limit responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          { error: { code: "RATE_LIMITED", message: "Slow down." } },
          { status: 429, headers: { "retry-after": "42" } },
        ),
      ),
    );

    const { result } = renderHook(() => useStudyPack());

    await act(async () => {
      await result.current.generate(NOTES);
    });

    expect(result.current.state).toMatchObject({
      status: "error",
      code: "RATE_LIMITED",
      retryAfterSeconds: 42,
      retryable: true,
    });
  });

  it("uses an offline-specific message when the browser is offline", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );

    const navigatorPrototype = Object.getPrototypeOf(
      window.navigator,
    ) as Navigator;
    vi.spyOn(navigatorPrototype, "onLine", "get").mockReturnValue(false);

    const { result } = renderHook(() => useStudyPack());

    await act(async () => {
      await result.current.generate(NOTES);
    });

    expect(result.current.state).toMatchObject({
      status: "error",
      code: "UNKNOWN",
      message: expect.stringMatching(/offline/i),
    });
  });

  it("does not update state after unmount", async () => {
    let rejectFetch: ((reason: Error) => void) | undefined;

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(
        () =>
          new Promise((_resolve, reject) => {
            rejectFetch = reject;
          }),
      ),
    );

    const { result, unmount } = renderHook(() => useStudyPack());
    let pending: Promise<void> | undefined;

    act(() => {
      pending = result.current.generate(NOTES);
    });

    unmount();

    await act(async () => {
      rejectFetch?.(new Error("aborted"));
      await pending;
    });

    expect(result.current.state).toEqual({ status: "loading" });
  });
});
