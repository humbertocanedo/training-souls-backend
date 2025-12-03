import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { requireAuth } from '@/lib/auth-utils';

const requestSchema = z.object({
  refreshToken: z.string().optional(),
  allDevices: z.boolean().optional().default(false),
});

/**
 * POST /api/mobile/v1/auth/logout
 * Revoke refresh tokens to log out user
 */
export async function POST(request: NextRequest) {
  try {
    // Require authentication
    const user = await requireAuth();

    // Parse and validate request body
    const body = await request.json();
    const validation = requestSchema.safeParse(body);

    if (!validation.success) {
      return apiError('VALIDATION_ERROR', 'Invalid request data', 400, {
        errors: validation.error.errors,
      });
    }

    const { refreshToken, allDevices } = validation.data;

    if (allDevices) {
      // Revoke all refresh tokens for this user
      await prisma.refreshToken.deleteMany({
        where: { userId: user.id },
      });

      return apiSuccess({
        message: 'Logged out from all devices successfully',
      });
    } else if (refreshToken) {
      // Revoke specific refresh token
      const deleted = await prisma.refreshToken.deleteMany({
        where: {
          token: refreshToken,
          userId: user.id,
        },
      });

      if (deleted.count === 0) {
        return apiError('NOT_FOUND', 'Refresh token not found', 404);
      }

      return apiSuccess({
        message: 'Logged out successfully',
      });
    } else {
      return apiError('VALIDATION_ERROR', 'Either refreshToken or allDevices must be provided', 400);
    }
  } catch (error: any) {
    if (error.message === 'Authentication required') {
      return apiError('UNAUTHORIZED', 'Authentication required', 401);
    }

    console.error('Logout error:', error);
    return apiError('INTERNAL_ERROR', 'Failed to logout', 500);
  }
}
