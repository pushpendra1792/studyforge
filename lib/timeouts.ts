// Shared timeout budget. The server may make a primary attempt, one fallback
// attempt, and a single validation retry, so its route budget is kept well
// below the client abort. Keeping both values in one module prevents the
// client and server from drifting apart.
export const DEFAULT_LLM_TIMEOUT_MS = 45_000;

// Next.js route `maxDuration` is expressed in seconds. This constant mirrors
// that budget for tests and documentation.
export const SERVER_BUDGET_MS = 60_000;

// Abort 5 seconds after the server budget so the server's own timeout and
// cleanup always win over the client abort.
export const CLIENT_TIMEOUT_MS = SERVER_BUDGET_MS + 5_000;
