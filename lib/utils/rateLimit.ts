/**
 * Einfaches In-Memory-Rate-Limiting pro IP/Key.
 *
 * Für Public Forms (Kontakt, Gruppen, Exklusiv, Bewertung) ausreichend:
 * verhindert Spam-Sturm aus einer einzelnen Quelle. Bei horizontalem
 * Scaling (mehrere Instanzen) greift es pro Instanz — für einen harten
 * globalen Limit später auf Vercel KV / Upstash Redis umsteigen.
 */

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

export function rateLimit(
  key: string,
  max: number,
  windowMs: number,
): { ok: boolean; remaining: number; retryAfterMs: number } {
  const now = Date.now()
  const bucket = buckets.get(key)

  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, remaining: max - 1, retryAfterMs: 0 }
  }

  if (bucket.count >= max) {
    return { ok: false, remaining: 0, retryAfterMs: bucket.resetAt - now }
  }

  bucket.count++
  return {
    ok: true,
    remaining: max - bucket.count,
    retryAfterMs: 0,
  }
}

export function ipFromRequest(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim()
  const real = req.headers.get('x-real-ip')
  if (real) return real
  return 'unknown'
}
