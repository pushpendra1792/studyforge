import { describe, expect, it } from "vitest";

import {
  ERROR_CODES,
  getErrorStatus,
  getUserMessage,
  isErrorCode,
} from "@/lib/errors";

describe("errors", () => {
  it("provides a message, retry flag, and HTTP status for every code", () => {
    for (const code of ERROR_CODES) {
      const result = getUserMessage(code);

      expect(result.message.length).toBeGreaterThan(0);
      expect(typeof result.retryable).toBe("boolean");
      expect(getErrorStatus(code)).toBeGreaterThanOrEqual(400);
    }
  });

  it("falls back to UNKNOWN for unrecognized values", () => {
    expect(getUserMessage("NOT_A_REAL_CODE")).toEqual(
      getUserMessage("UNKNOWN"),
    );
    expect(getUserMessage(null)).toEqual(getUserMessage("UNKNOWN"));
    expect(isErrorCode("NOPE")).toBe(false);
    expect(isErrorCode("RATE_LIMITED")).toBe(true);
  });

  it("marks permanent failures as non-retryable", () => {
    expect(getUserMessage("INVALID_INPUT").retryable).toBe(false);
    expect(getUserMessage("MISCONFIGURED").retryable).toBe(false);
    expect(getUserMessage("RATE_LIMITED").retryable).toBe(true);
    expect(getUserMessage("TIMEOUT").retryable).toBe(true);
  });
});
