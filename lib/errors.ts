// Single source of truth for API error codes. Both the route handler and the
// client use these values so a code can never be silently renamed on one side.
export const ERROR_CODES = [
  "INVALID_INPUT",
  "INVALID_MODEL_OUTPUT",
  "TIMEOUT",
  "UPSTREAM_UNAVAILABLE",
  "RATE_LIMITED",
  "MISCONFIGURED",
  "UNKNOWN",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export type UserMessage = {
  message: string;
  retryable: boolean;
};

const USER_MESSAGES: Record<ErrorCode, UserMessage> = {
  INVALID_INPUT: {
    message:
      "Please check your notes and try again. Notes must be between 50 and 6,000 characters.",
    retryable: false,
  },
  INVALID_MODEL_OUTPUT: {
    message:
      "The AI returned a study pack we could not use. Please try again.",
    retryable: true,
  },
  TIMEOUT: {
    message: "The AI took too long to respond. Please try again.",
    retryable: true,
  },
  UPSTREAM_UNAVAILABLE: {
    message:
      "The AI service is temporarily unavailable. Please try again in a moment.",
    retryable: true,
  },
  RATE_LIMITED: {
    message:
      "You have made several requests in a short time. Please wait a moment before trying again.",
    retryable: true,
  },
  MISCONFIGURED: {
    message:
      "The AI service is not set up correctly. Please contact the site owner.",
    retryable: false,
  },
  UNKNOWN: {
    message:
      "Something went wrong while building your study pack. Please try again.",
    retryable: true,
  },
};

const ERROR_STATUS: Record<ErrorCode, number> = {
  INVALID_INPUT: 400,
  INVALID_MODEL_OUTPUT: 502,
  TIMEOUT: 504,
  UPSTREAM_UNAVAILABLE: 502,
  RATE_LIMITED: 429,
  MISCONFIGURED: 500,
  UNKNOWN: 500,
};

export function isErrorCode(value: unknown): value is ErrorCode {
  return (
    typeof value === "string" &&
    (ERROR_CODES as readonly string[]).includes(value)
  );
}

// Unknown values are mapped to UNKNOWN rather than thrown so a malformed
// response can still produce a friendly message instead of crashing the UI.
export function getUserMessage(code: string | null | undefined): UserMessage {
  return isErrorCode(code) ? USER_MESSAGES[code] : USER_MESSAGES.UNKNOWN;
}

export function getErrorStatus(code: ErrorCode): number {
  return ERROR_STATUS[code];
}
