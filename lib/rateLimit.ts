// Per-instance, in-memory fixed-window rate limiter.
//
// This state lives in a single server process. It resets on restart and is not
// shared between serverless instances or horizontal replicas, so a client can
// get up to `limit * instanceCount` requests per window. For production, move
// the counters to shared storage such as Upstash Redis (or another atomic
// store) keyed by IP and window.
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 5;
const MAX_TRACKED_CLIENTS = 10_000;

export const RATE_LIMIT_MAX_REQUESTS = MAX_REQUESTS;
export const RATE_LIMIT_WINDOW_MS = WINDOW_MS;

export type RateLimitResult =
  | {
      allowed: true;
      remaining: number;
      resetAt: number;
    }
  | {
      allowed: false;
      retryAfterSeconds: number;
      resetAt: number;
    };

type Bucket = {
  count: number;
  resetAt: number;
};

// Module-level Map intentionally persists between requests in this instance.
const buckets = new Map<string, Bucket>();

function pruneExpired(now: number): void {
  if (buckets.size < MAX_TRACKED_CLIENTS) {
    return;
  }

  for (const [key, bucket] of buckets) {
    if (now >= bucket.resetAt) {
      buckets.delete(key);
    }
  }

  // Hard cap: if a burst of unique clients fills the map, drop the oldest
  // entries instead of letting memory grow without bound.
  while (buckets.size >= MAX_TRACKED_CLIENTS) {
    const oldest = buckets.keys().next();

    if (oldest.done) {
      break;
    }

    buckets.delete(oldest.value);
  }
}

// In production, only trust x-forwarded-for when the app sits behind a proxy or
// platform that overwrites untrusted client values.
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const firstForwarded = forwardedFor?.split(",")[0]?.trim();

  if (firstForwarded) {
    return firstForwarded;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export function checkRateLimit(
  identifier: string,
  now: number = Date.now(),
): RateLimitResult {
  pruneExpired(now);

  const existing = buckets.get(identifier);

  if (!existing || now >= existing.resetAt) {
    const resetAt = now + WINDOW_MS;
    buckets.set(identifier, { count: 1, resetAt });
    return { allowed: true, remaining: MAX_REQUESTS - 1, resetAt };
  }

  if (existing.count >= MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000),
      ),
      resetAt: existing.resetAt,
    };
  }

  existing.count += 1;

  return {
    allowed: true,
    remaining: MAX_REQUESTS - existing.count,
    resetAt: existing.resetAt,
  };
}
