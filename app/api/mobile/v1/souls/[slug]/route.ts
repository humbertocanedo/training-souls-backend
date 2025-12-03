import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, notFoundResponse, serverErrorResponse } from '@/lib/api-response';

/**
 * GET /api/mobile/v1/souls/[slug]
 * Get a single Training Soul by slug
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const soul = await prisma.soul.findUnique({
      where: { slug },
      include: {
        _count: {
          select: {
            reviews: {
              where: {
                status: 'approved',
              },
            },
          },
        },
      },
    });

    if (!soul) {
      return notFoundResponse('Training Soul');
    }

    return successResponse({
      soul: {
        ...soul,
        reviewCount: soul._count.reviews,
      },
    });
  } catch (error) {
    console.error('Error fetching soul:', error);
    return serverErrorResponse('Failed to fetch training soul');
  }
}
