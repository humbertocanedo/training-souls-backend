import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { prisma } from './prisma';

// Initialize Upstash Redis if credentials are available
const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

/**
 * Rate limit configurations for different endpoints
 */
export const rateLimitConfigs = {
  // Review creation: 3 per day per user
  reviewCreate: {
    requests: 3,
    window: '24h',
  },
  // Auth endpoints: 5 attempts per 15 minutes per IP
  authAttempt: {
    requests: 5,
    window: '15m',
  },
  // Magic link: 3 per hour per email
  magicLink: {
    requests: 3,
    window: '1h',
  },
  // Quiz submit: 10 per hour per IP (prevent abuse)
  quizSubmit: {
    requests: 10,
    window: '1h',
  },
  // Token refresh: 10 per hour per user
  tokenRefresh: {
    requests: 10,
    window: '1h',
  },
} as const;

type RateLimitConfig = keyof typeof rateLimitConfigs;

/**
 * Parse window string to milliseconds
 */
function parseWindow(window: string): number {
  const match = window.match(/^(\d+)(s|m|h|d)$/);
  if (!match) throw new Error(`Invalid window format: ${window}`);

  const value = parseInt(match[1]);
  const unit = match[2];

  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return value * multipliers[unit];
}

/**
 * In-memory fallback rate limiter
 * Used when Upstash Redis is not configured
 */
class MemoryRateLimiter {
  private store: Map<
    string,
    { count: number; resetAt: number }
  > = new Map();

  async limit(key: string, config: { requests: number; window: string }) {
    const now = Date.now();
    const windowMs = parseWindow(config.window);
    const entry = this.store.get(key);

    // Clean up expired entries periodically
    if (Math.random() < 0.01) {
      this.cleanup();
    }

    if (!entry || now > entry.resetAt) {
      // Create new entry
      this.store.set(key, {
        count: 1,
        resetAt: now + windowMs,
      });
      return {
        success: true,
        limit: config.requests,
        remaining: config.requests - 1,
        reset: now + windowMs,
      };
    }

    // Check if limit exceeded
    if (entry.count >= config.requests) {
      return {
        success: false,
        limit: config.requests,
        remaining: 0,
        reset: entry.resetAt,
      };
    }

    // Increment count
    entry.count++;
    return {
      success: true,
      limit: config.requests,
      remaining: config.requests - entry.count,
      reset: entry.resetAt,
    };
  }

  private cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.resetAt) {
        this.store.delete(key);
      }
    }
  }
}

const memoryLimiter = new MemoryRateLimiter();

/**
 * Create a rate limiter instance for a specific config
 */
function createRateLimiter(configName: RateLimitConfig) {
  const config = rateLimitConfigs[configName];

  if (!redis) {
    // Return memory-based limiter
    return {
      limit: async (key: string) => {
        return memoryLimiter.limit(key, config);
      },
    };
  }

  // Parse window to get seconds
  const windowSeconds = parseWindow(config.window) / 1000;

  // Return Upstash rate limiter
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(config.requests, `${windowSeconds}s`),
    analytics: true,
    prefix: `ratelimit:${configName}`,
  });
}

/**
 * Check rate limit for a given identifier
 * Returns { success: boolean, remaining: number, reset: number }
 */
export async function checkRateLimit(
  configName: RateLimitConfig,
  identifier: string
): Promise<{
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}> {
  try {
    const limiter = createRateLimiter(configName);
    const result = await limiter.limit(identifier);

    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset,
    };
  } catch (error) {
    console.error('Rate limit check failed:', error);
    // On error, allow the request (fail open)
    return {
      success: true,
      limit: rateLimitConfigs[configName].requests,
      remaining: rateLimitConfigs[configName].requests,
      reset: Date.now() + parseWindow(rateLimitConfigs[configName].window),
    };
  }
}

/**
 * Database-based rate limit check (legacy approach for reviews)
 * Kept for backward compatibility
 */
export async function checkDatabaseRateLimit(
  userId: string,
  maxRequests: number,
  windowHours: number
): Promise<boolean> {
  try {
    const cutoff = new Date(Date.now() - windowHours * 60 * 60 * 1000);

    const count = await prisma.review.count({
      where: {
        userId,
        createdAt: {
          gte: cutoff,
        },
      },
    });

    return count < maxRequests;
  } catch (error) {
    console.error('Database rate limit check failed:', error);
    // On error, allow the request (fail open)
    return true;
  }
}

/**
 * Get client IP from request headers
 */
export function getClientIP(headers: Headers): string {
  return (
    headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    headers.get('x-real-ip') ||
    'unknown'
  );
}
