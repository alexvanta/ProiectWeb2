import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";

interface CacheBucket {
  entries: Map<string, unknown>;
  version: number;
}

export interface CacheStats {
  hits: number;
  misses: number;
  invalidations: number;
}

export const SEASONS_CACHE_TAG = "seasons";

export function seasonCacheTag(seasonId: string): string {
  return `season-${seasonId}`;
}

function safeRevalidateTag(tag: string): void {
  if (process.env.VITEST) return;
  try {
    revalidateTag(tag);
  } catch {
    // Outside a Next.js request context (e.g. CLI scripts / unit tests)
  }
}

function safeRevalidateLayout(): void {
  if (process.env.VITEST) return;
  try {
    revalidatePath("/", "layout");
  } catch {
    // Outside a Next.js request context (e.g. CLI scripts / unit tests)
  }
}

/**
 * Persistent Next.js Data Cache (Vercel-compatible) tagged per season (D-004, D-007).
 * Falls back directly to `loader()` in Vitest or outside Next.js incremental cache.
 */
export async function cachedBySeason<T>(
  seasonId: string,
  keyParts: string[],
  loader: () => Promise<T>,
  revalidateSeconds = 60,
): Promise<T> {
  if (process.env.VITEST) {
    return loader();
  }
  try {
    const fn = unstable_cache(loader, ["p19", seasonId, ...keyParts], {
      revalidate: revalidateSeconds,
      tags: [seasonCacheTag(seasonId), SEASONS_CACHE_TAG],
    });
    return await fn();
  } catch {
    return loader();
  }
}

/**
 * Persistent Next.js Data Cache for season metadata (e.g. season switcher list).
 */
export async function cachedSeasons<T>(
  keyParts: string[],
  loader: () => Promise<T>,
  revalidateSeconds = 120,
): Promise<T> {
  if (process.env.VITEST) {
    return loader();
  }
  try {
    const fn = unstable_cache(loader, ["p19", "seasons", ...keyParts], {
      revalidate: revalidateSeconds,
      tags: [SEASONS_CACHE_TAG],
    });
    return await fn();
  } catch {
    return loader();
  }
}

export function revalidateAllSeasons(): void {
  safeRevalidateTag(SEASONS_CACHE_TAG);
  safeRevalidateLayout();
}

/**
 * Per-season server-side in-memory cache without Redis (D-004),
 * synchronized with Next.js tagged cache invalidation for Vercel production.
 * Deterministically invalidated on every result entry, correction, or reschedule.
 */
export class SeasonCacheStore {
  private buckets = new Map<string, CacheBucket>();
  private stats: CacheStats = { hits: 0, misses: 0, invalidations: 0 };

  async getOrCompute<T>(
    seasonId: string,
    key: string,
    loader: () => Promise<T>,
  ): Promise<T> {
    let bucket = this.buckets.get(seasonId);
    if (!bucket) {
      bucket = { entries: new Map(), version: 1 };
      this.buckets.set(seasonId, bucket);
    }

    if (bucket.entries.has(key)) {
      this.stats.hits += 1;
      return bucket.entries.get(key) as T;
    }

    this.stats.misses += 1;
    const versionBefore = bucket.version;
    const value = await loader();

    // Only store if the season was not invalidated while loading
    const latestBucket = this.buckets.get(seasonId);
    if (latestBucket && latestBucket.version === versionBefore) {
      latestBucket.entries.set(key, value);
    }

    return value;
  }

  invalidateSeason(seasonId: string): void {
    const existing = this.buckets.get(seasonId);
    this.buckets.set(seasonId, {
      entries: new Map(),
      version: (existing?.version ?? 0) + 1,
    });
    this.stats.invalidations += 1;
    safeRevalidateTag(seasonCacheTag(seasonId));
    safeRevalidateTag(SEASONS_CACHE_TAG);
    safeRevalidateLayout();
  }

  getStats(): CacheStats {
    return { ...this.stats };
  }

  clearAll(): void {
    this.buckets.clear();
    this.stats = { hits: 0, misses: 0, invalidations: 0 };
  }
}

const globalForCache = globalThis as unknown as {
  p19SeasonCache: SeasonCacheStore | undefined;
};

export const seasonCache =
  globalForCache.p19SeasonCache ?? new SeasonCacheStore();

if (process.env.NODE_ENV !== "production") {
  globalForCache.p19SeasonCache = seasonCache;
}
