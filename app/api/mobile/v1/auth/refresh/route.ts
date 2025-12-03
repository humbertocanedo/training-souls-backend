import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { generateAccessToken, verifyToken } from '@/lib/jwt-utils';
import { checkRateLimit } from '@/lib/rate-limit';

const requestSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

/**
 * POST /api/mobile/v1/auth/refresh
 * Refresh access token using refresh token
 */
export async function POST(request: NextRequest) {
  try {
    // Parse and validate request body
    const body = await request.json();
    const validation = requestSchema.safeParse(body);

    if (!validation.success) {
      return apiError('VALIDATION_ERROR', 'Invalid request data', 400, {
        errors: validation.error.errors,
      });
    }

    const { refreshToken } = validation.data;

    // Verify refresh token JWT
    let decoded;
    try {
      decoded = verifyToken(refreshToken);
    } catch (error: any) {
      return apiError('UNAUTHORIZED', error.message || 'Invalid refresh token', 401);
    }

    // Check token type
    if (decoded.type !== 'refresh') {
      return apiError('UNAUTHORIZED', 'Invalid token type', 401);
    }

    // Rate limiting by user
    const rateLimit = await checkRateLimit('tokenRefresh', `refresh:${decoded.userId}`);

    if (!rateLimit.success) {
      return apiError('RATE_LIMIT_EXCEEDED', 'Too many token refresh requests. Please try again later.', 429, {
        retryAfter: Math.ceil((rateLimit.reset - Date.now()) / 1000),
      });
    }

    // Check if refresh token exists in database and is not revoked
    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!storedToken) {
      return apiError('UNAUTHORIZED', 'Invalid or revoked refresh token', 401);
    }

    // Check if token has expired
    if (new Date() > storedToken.expiresAt) {
      // Delete expired token
      await prisma.refreshToken.delete({
        where: { id: storedToken.id },
      });
      return apiError('UNAUTHORIZED', 'Refresh token has expired', 401);
    }

    // Generate new access token
    const accessToken = generateAccessToken(storedToken.user);

    return apiSuccess({
      accessToken,
      expiresIn: 30 * 24 * 60 * 60, // 30 days in seconds
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    return apiError('INTERNAL_ERROR', 'Failed to refresh token', 500);
  }
}
