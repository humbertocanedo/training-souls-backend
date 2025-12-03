import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth-utils';
import {
  successResponse,
  validationErrorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from '@/lib/api-response';

const UpdateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  weightCategory: z.enum(['compact', 'athletic', 'powerful', 'massive']).optional(),
  trainingTime: z.enum(['morning', 'afternoon', 'evening', 'night']).optional(),
  sensitivities: z.array(z.string()).optional(),
});

/**
 * GET /api/mobile/v1/user/profile
 * Get current user profile with dominant soul
 */
export async function GET() {
  try {
    const currentUser = await requireAuth();

    const user = await prisma.user.findUnique({
      where: { id: currentUser.id },
      include: {
        dominantSoul: {
          select: {
            id: true,
            name: true,
            slug: true,
            emoji: true,
            tagline: true,
          },
        },
        _count: {
          select: {
            reviews: true,
            favorites: true,
            quizResults: true,
          },
        },
      },
    });

    if (!user) {
      return unauthorizedResponse('User not found');
    }

    return successResponse({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        dominantSoul: user.dominantSoul,
        weightCategory: user.weightCategory,
        trainingTime: user.trainingTime,
        sensitivities: user.sensitivities,
        stats: {
          reviewsCount: user._count.reviews,
          favoritesCount: user._count.favorites,
          quizzesTaken: user._count.quizResults,
        },
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Authentication required') {
      return unauthorizedResponse();
    }
    console.error('Error fetching user profile:', error);
    return serverErrorResponse('Failed to fetch user profile');
  }
}

/**
 * PUT /api/mobile/v1/user/profile
 * Update current user profile
 */
export async function PUT(request: NextRequest) {
  try {
    const currentUser = await requireAuth();
    const body = await request.json();
    const validation = UpdateProfileSchema.safeParse(body);

    if (!validation.success) {
      return validationErrorResponse(
        'Invalid profile data',
        validation.error.errors
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: currentUser.id },
      data: validation.data,
      include: {
        dominantSoul: {
          select: {
            id: true,
            name: true,
            slug: true,
            emoji: true,
            tagline: true,
          },
        },
      },
    });

    return successResponse({
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        avatarUrl: updatedUser.avatarUrl,
        dominantSoul: updatedUser.dominantSoul,
        weightCategory: updatedUser.weightCategory,
        trainingTime: updatedUser.trainingTime,
        sensitivities: updatedUser.sensitivities,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Authentication required') {
      return unauthorizedResponse();
    }
    console.error('Error updating user profile:', error);
    return serverErrorResponse('Failed to update user profile');
  }
}
