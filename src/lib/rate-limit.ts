/**
 * Small in-memory fixed-window rate limiter for the Fiber API routes.
 *
 * This is enough to stop trivial abuse and runaway loops in a single Node
 * process. Serverless deployments run several isolated instances, so the
 * production plan is an edge/shared store (for example Vercel KV or Upstash
 * Redis) keyed by session wallet id and client IP; the route call sites stay
 * the same.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5000;

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSec: number;
}

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitResult {
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;

  if (buckets.size > MAX_BUCKETS) {
    for (const [bucketKey, value] of buckets) {
      if (value.resetAt <= now) buckets.delete(bucketKey);
      if (buckets.size <= MAX_BUCKETS) break;
    }
  }

  const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  if (bucket.count > limit) {
    return { allowed: false, limit, remaining: 0, retryAfterSec };
  }
  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - bucket.count),
    retryAfterSec,
  };
}

/** Clear all buckets (used by tests). */
export function resetRateLimits(): void {
  buckets.clear();
}
