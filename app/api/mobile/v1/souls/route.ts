import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, errorResponse, serverErrorResponse } from '@/lib/api-response';

/**
 * GET /api/mobile/v1/souls
 * List all 12 Training Souls
 * Query params: sort (alphabetical | intensity | caffeine)
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const sort = searchParams.get('sort') || 'displayOrder';

    let orderBy: any = { displayOrder: 'asc' };

    switch (sort) {
      case 'alphabetical':
        orderBy = { name: 'asc' };
        break;
      case 'intensity':
        orderBy = { intensity: 'desc' };
        break;
      case 'caffeine':
        orderBy = { caffeineMax: 'desc' };
        break;
      default:
        orderBy = { displayOrder: 'asc' };
    }

    const souls = await prisma.soul.findMany({
      orderBy,
      select: {
        id: true,
        name: true,
        slug: true,
        emoji: true,
        tagline: true,
        description: true,
        traits: true,
        athleteTypes: true,
        dimensionIntensity: true,
        dimensionDuration: true,
        dimensionFocus: true,
        dimensionEnergyPattern: true,
        dimensionStimTolerance: true,
        caffeineMin: true,
        caffeineMax: true,
        pumpLevel: true,
        strengthFocus: true,
        enduranceFocus: true,
        focusLevel: true,
        intensity: true,
        warnings: true,
        displayOrder: true,
      },
    });

    return successResponse({
      souls,
      count: souls.length,
    });
  } catch (error) {
    console.error('Error fetching souls:', error);
    return serverErrorResponse('Failed to fetch training souls');
  }
}
