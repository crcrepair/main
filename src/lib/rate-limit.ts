/**
 * Small in-memory rate limiter: at most `limit` hits per `windowMs` for each key.
 * State lives in this server process, which suits a single app server.
 */
export function createRateLimiter(options: {
  limit: number;
  windowMs: number;
  now?: () => number;
}) {
  const { limit, windowMs, now = Date.now } = options;
  const windows = new Map<string, { count: number; resetAt: number }>();

  function prune(time: number) {
    for (const [key, window] of windows) {
      if (window.resetAt <= time) windows.delete(key);
    }
  }

  return {
    /** Records a hit and reports whether it is within the limit. */
    take(key: string): boolean {
      const time = now();
      if (windows.size > 5000) prune(time);

      const window = windows.get(key);
      if (!window || window.resetAt <= time) {
        windows.set(key, { count: 1, resetAt: time + windowMs });
        return true;
      }
      if (window.count >= limit) return false;
      window.count += 1;
      return true;
    },
  };
}
