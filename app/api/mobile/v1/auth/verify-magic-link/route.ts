import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { generateAccessToken, generateRefreshToken } from '@/lib/jwt-utils';

const requestSchema = z.object({
  token: z.string().min(1, 'Token is required'),
});

/**
 * GET /api/mobile/v1/auth/verify-magic-link?token=xxx
 * Verify magic link token and authenticate user
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return apiError('VALIDATION_ERROR', 'Token is required', 400);
    }

    // Find magic link token
    const magicLinkToken = await prisma.magicLinkToken.findUnique({
      where: { token },
    });

    if (!magicLinkToken) {
      return apiError('UNAUTHORIZED', 'Invalid or expired magic link', 401);
    }

    // Check if token has been used
    if (magicLinkToken.usedAt) {
      return apiError('UNAUTHORIZED', 'This magic link has already been used', 401);
    }

    // Check if token has expired
    if (new Date() > magicLinkToken.expiresAt) {
      return apiError('UNAUTHORIZED', 'Magic link has expired', 401);
    }

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { email: magicLinkToken.email },
    });

    if (!user) {
      // Create new user
      user = await prisma.user.create({
        data: {
          email: magicLinkToken.email,
          emailVerified: new Date(),
        },
      });
    } else if (!user.emailVerified) {
      // Mark email as verified
      user = await prisma.user.update({
        where: { id: user.id },
        data: { emailVerified: new Date() },
      });
    }

    // Mark token as used
    await prisma.magicLinkToken.update({
      where: { id: magicLinkToken.id },
      data: { usedAt: new Date() },
    });

    // Generate JWT tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Store refresh token in database
    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
      },
    });

    return apiSuccess({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emailVerified: user.emailVerified,
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: 30 * 24 * 60 * 60, // 30 days in seconds
      },
    });
  } catch (error) {
    console.error('Verify magic link error:', error);
    return apiError('INTERNAL_ERROR', 'Failed to verify magic link', 500);
  }
}
