import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/auth-utils';
import {
  successResponse,
  validationErrorResponse,
  unauthorizedResponse,
  notFoundResponse,
  serverErrorResponse,
} from '@/lib/api-response';

const AddFavoriteSchema = z.object({
  soulSlug: z.string().min(1),
});

/**
 * GET /api/mobile/v1/user/favorites
 * Get user's favorite souls
 */
export async function GET() {
  try {
    const currentUser = await requireAuth();

    const favorites = await prisma.userFavorite.findMany({
      where: { userId: currentUser.id },
      include: {
        soul: {
          select: {
            id: true,
            name: true,
            slug: true,
            emoji: true,
            tagline: true,
            description: true,
            caffeineMin: true,
            caffeineMax: true,
            intensity: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return successResponse({
      favorites: favorites.map((f) => ({
        id: f.id,
        soul: f.soul,
        addedAt: f.createdAt,
      })),
      count: favorites.length,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Authentication required') {
      return unauthorizedResponse();
    }
    console.error('Error fetching favorites:', error);
    return serverErrorResponse('Failed to fetch favorites');
  }
}

/**
 * POST /api/mobile/v1/user/favorites
 * Add a soul to favorites
 */
export async function POST(request: NextRequest) {
  try {
    const currentUser = await requireAuth();
    const body = await request.json();
    const validation = AddFavoriteSchema.safeParse(body);

    if (!validation.success) {
      return validationErrorResponse(
        'Invalid favorite data',
        validation.error.errors
      );
    }

    const { soulSlug } = validation.data;

    // Find soul
    const soul = await prisma.soul.findUnique({
      where: { slug: soulSlug },
    });

    if (!soul) {
      return notFoundResponse('Soul');
    }

    // Check if already favorited
    const existing = await prisma.userFavorite.findUnique({
      where: {
        userId_soulId: {
          userId: currentUser.id,
          soulId: soul.id,
        },
      },
    });

    if (existing) {
      return validationErrorResponse('Soul already in favorites');
    }

    // Add to favorites
    const favorite = await prisma.userFavorite.create({
      data: {
        userId: currentUser.id,
        soulId: soul.id,
      },
      include: {
        soul: {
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
      favorite: {
        id: favorite.id,
        soul: favorite.soul,
        addedAt: favorite.createdAt,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Authentication required') {
      return unauthorizedResponse();
    }
    console.error('Error adding favorite:', error);
    return serverErrorResponse('Failed to add favorite');
  }
}

/**
 * DELETE /api/mobile/v1/user/favorites/[soulSlug]
 * Remove a soul from favorites
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ soulSlug: string }> }
) {
  try {
    const currentUser = await requireAuth();
    const { soulSlug } = await params;

    // Find soul
    const soul = await prisma.soul.findUnique({
      where: { slug: soulSlug },
    });

    if (!soul) {
      return notFoundResponse('Soul');
    }

    // Remove from favorites
    const deleted = await prisma.userFavorite.deleteMany({
      where: {
        userId: currentUser.id,
        soulId: soul.id,
      },
    });

    if (deleted.count === 0) {
      return notFoundResponse('Favorite');
    }

    return successResponse({
      message: 'Favorite removed successfully',
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Authentication required') {
      return unauthorizedResponse();
    }
    console.error('Error removing favorite:', error);
    return serverErrorResponse('Failed to remove favorite');
  }
}
