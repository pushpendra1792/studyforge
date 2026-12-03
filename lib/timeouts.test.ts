import { describe, expect, it } from "vitest";

import {
  CLIENT_TIMEOUT_MS,
  DEFAULT_LLM_TIMEOUT_MS,
  SERVER_BUDGET_MS,
} from "@/lib/timeouts";

describe("timeouts", () => {
  it("uses a 45s per-attempt budget and a 60s server budget", () => {
    expect(DEFAULT_LLM_TIMEOUT_MS).toBe(45_000);
    expect(SERVER_BUDGET_MS).toBe(60_000);
  });

  it("aborts the client 5s after the server budget", () => {
    expect(CLIENT_TIMEOUT_MS).toBe(SERVER_BUDGET_MS + 5_000);
    expect(CLIENT_TIMEOUT_MS).toBe(65_000);
  });
});
