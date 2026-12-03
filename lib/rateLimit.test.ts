import { describe, expect, it } from "vitest";

import {
  RATE_LIMIT_MAX_REQUESTS,
  RATE_LIMIT_WINDOW_MS,
  checkRateLimit,
  getClientIp,
} from "@/lib/rateLimit";

function requestWith(headers: Record<string, string>): Request {
  return new Request("http://localhost/api/generate", { headers });
}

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

  it("reports the remaining budget inside the window", () => {
    const identifier = `remaining-${Math.random()}`;
    const now = 3_500_000;

    expect(checkRateLimit(identifier, now)).toMatchObject({
      allowed: true,
      remaining: RATE_LIMIT_MAX_REQUESTS - 1,
    });
    expect(checkRateLimit(identifier, now + 1)).toMatchObject({
      allowed: true,
      remaining: RATE_LIMIT_MAX_REQUESTS - 2,
    });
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

describe("getClientIp", () => {
  it("uses the first x-forwarded-for address", () => {
    expect(
      getClientIp(
        requestWith({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" }),
      ),
    ).toBe("203.0.113.5");
  });

  it("falls back to x-real-ip", () => {
    expect(
      getClientIp(requestWith({ "x-real-ip": " 198.51.100.7 " })),
    ).toBe("198.51.100.7");
  });

  it("ignores an empty x-forwarded-for value", () => {
    expect(
      getClientIp(
        requestWith({
          "x-forwarded-for": "   ",
          "x-real-ip": "192.0.2.2",
        }),
      ),
    ).toBe("192.0.2.2");
  });

  it("uses a stable placeholder when no address header is present", () => {
    expect(getClientIp(requestWith({}))).toBe("unknown");
  });
});
