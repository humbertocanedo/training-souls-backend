import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { successResponse, serverErrorResponse } from '@/lib/api-response';

/**
 * GET /api/mobile/v1/ingredients
 * Get all ingredients, optionally filtered by category
 * Query params: category (energy | pump | strength | endurance | focus | hydration)
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const category = searchParams.get('category');

    const where = category ? { category } : {};

    const ingredients = await prisma.ingredient.findMany({
      where,
      orderBy: [
        { category: 'asc' },
        { name: 'asc' },
      ],
    });

    // Group by category
    const grouped = ingredients.reduce((acc, ingredient) => {
      const cat = ingredient.category;
      if (!acc[cat]) {
        acc[cat] = [];
      }
      acc[cat].push(ingredient);
      return acc;
    }, {} as Record<string, typeof ingredients>);

    return successResponse({
      ingredients,
      grouped,
      count: ingredients.length,
    });
  } catch (error) {
    console.error('Error fetching ingredients:', error);
    return serverErrorResponse('Failed to fetch ingredients');
  }
}
