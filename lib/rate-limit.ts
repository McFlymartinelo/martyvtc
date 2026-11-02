type Entry = { count: number; resetAt: number };

const buckets = new Map<string, Entry>();

/**
 * Rate-limit en mémoire, adapté à un déploiement mono-instance (le nôtre).
 * Si l'app est un jour répliquée, remplacer par Redis/Upstash.
 */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    const entry = { count: 1, resetAt: now + windowMs };
    buckets.set(key, entry);
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }

  current.count += 1;
  if (current.count > limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  return { ok: true, remaining: limit - current.count, retryAfter: 0 };
}

export function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

/** Nettoyage opportuniste pour éviter que la Map grossisse indéfiniment. */
setInterval(() => {
  const now = Date.now();
  buckets.forEach((entry, key) => {
    if (entry.resetAt <= now) buckets.delete(key);
  });
}, 10 * 60 * 1000).unref?.();
