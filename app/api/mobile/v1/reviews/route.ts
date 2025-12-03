import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, requireAuth } from '@/lib/auth-utils';
import {
  successResponse,
  validationErrorResponse,
  unauthorizedResponse,
  serverErrorResponse,
} from '@/lib/api-response';

const CreateReviewSchema = z.object({
  soulSlug: z.string().min(1),
  productName: z.string().min(1).max(200),
  rating: z.number().int().min(1).max(5),
  text: z.string().min(10).max(2000),
});

/**
 * GET /api/mobile/v1/reviews
 * List reviews with filtering and pagination
 * Query params: soulSlug, rating, sort (top | recent), page, limit
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const soulSlug = searchParams.get('soulSlug');
    const rating = searchParams.get('rating');
    const sort = searchParams.get('sort') || 'recent';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);

    const where: any = {
      status: 'approved',
    };

    if (soulSlug) {
      const soul = await prisma.soul.findUnique({
        where: { slug: soulSlug },
        select: { id: true },
      });

      if (soul) {
        where.soulId = soul.id;
      }
    }

    if (rating) {
      where.rating = parseInt(rating);
    }

    const orderBy: any = sort === 'top'
      ? { upvotes: 'desc' }
      : { createdAt: 'desc' };

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
            },
          },
          soul: {
            select: {
              id: true,
              name: true,
              slug: true,
              emoji: true,
            },
          },
        },
      }),
      prisma.review.count({ where }),
    ]);

    return successResponse(
      { reviews },
      {
        page,
        limit,
        total,
        hasMore: page * limit < total,
      }
    );
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return serverErrorResponse('Failed to fetch reviews');
  }
}

/**
 * POST /api/mobile/v1/reviews
 * Create a new review (requires authentication)
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return unauthorizedResponse('Authentication required to submit reviews');
    }

    const body = await request.json();
    const validation = CreateReviewSchema.safeParse(body);

    if (!validation.success) {
      return validationErrorResponse(
        'Invalid review data',
        validation.error.errors
      );
    }

    const { soulSlug, productName, rating, text } = validation.data;

    // Find soul by slug
    const soul = await prisma.soul.findUnique({
      where: { slug: soulSlug },
    });

    if (!soul) {
      return validationErrorResponse('Invalid soul selected');
    }

    // Check rate limit: max 3 reviews per day
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentReviews = await prisma.review.count({
      where: {
        userId: user.id,
        createdAt: {
          gte: oneDayAgo,
        },
      },
    });

    if (recentReviews >= 3) {
      return validationErrorResponse(
        'You can only submit 3 reviews per day. Please try again later.'
      );
    }

    // Create review
    const review = await prisma.review.create({
      data: {
        userId: user.id,
        soulId: soul.id,
        productName,
        rating,
        text,
        status: 'approved', // Auto-approve for now
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        soul: {
          select: {
            id: true,
            name: true,
            slug: true,
            emoji: true,
          },
        },
      },
    });

    return successResponse({ review });
  } catch (error) {
    console.error('Error creating review:', error);
    return serverErrorResponse('Failed to create review');
  }
}
