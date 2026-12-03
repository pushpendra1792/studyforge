import { describe, expect, it } from "vitest";

import {
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
  checkRateLimit,
} from "@/lib/rateLimit";

describe("checkRateLimit", () => {
  it("allows the budget then blocks with a Retry-After value", () => {
    const identifier = `limit-${Math.random()}`;
    const now = 1_000_000;

    for (let index = 0; index < RATE_LIMIT_MAX_REQUESTS; index += 1) {
      expect(checkRateLimit(identifier, now).allowed).toBe(true);
    }

    const blocked = checkRateLimit(identifier, now + 1_000);
    expect(blocked.allowed).toBe(false);

    if (!blocked.allowed) {
      expect(blocked.retryAfterSeconds).toBe(
        Math.ceil((RATE_LIMIT_WINDOW_MS - 1_000) / 1_000),
      );
    }
  });

  it("resets after the window expires", () => {
    const identifier = `reset-${Math.random()}`;
    const now = 2_000_000;

    for (let index = 0; index < RATE_LIMIT_MAX_REQUESTS; index += 1) {
      checkRateLimit(identifier, now);
    }

    expect(checkRateLimit(identifier, now + RATE_LIMIT_WINDOW_MS).allowed).toBe(
      true,
    );
  });

  it("tracks separate identifiers independently", () => {
    const now = 3_000_000;
    const first = `first-${Math.random()}`;
    const second = `second-${Math.random()}`;

    for (let index = 0; index < RATE_LIMIT_MAX_REQUESTS; index += 1) {
      checkRateLimit(first, now);
    }

    expect(checkRateLimit(first, now).allowed).toBe(false);
    expect(checkRateLimit(second, now).allowed).toBe(true);
  });
});
