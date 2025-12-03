import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiError, apiSuccess } from '@/lib/api-response';
import { generateFormula } from '@/lib/services/formula-service';

const requestSchema = z.object({
  soulId: z.string().uuid('Invalid soul ID'),
  answers: z.record(z.union([z.string(), z.array(z.string())])),
});

/**
 * POST /api/mobile/v1/formula/generate
 * Generate a personalized formula based on soul and quiz answers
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

    const { soulId, answers } = validation.data;

    // Generate formula using formula service
    const formula = await generateFormula(soulId, answers);

    return apiSuccess({
      formula: {
        id: formula.id,
        soulName: formula.soulName,
        totalCaffeine: formula.totalCaffeine,
        ingredients: formula.ingredients.map((ing) => ({
          name: ing.ingredient.name,
          category: ing.ingredient.category,
          dosage: ing.dosage,
          unit: ing.unit,
          reason: ing.reason,
          ingredient: {
            id: ing.ingredient.id,
            name: ing.ingredient.name,
            description: ing.ingredient.description,
            dosageMin: ing.ingredient.dosageMin,
            dosageMax: ing.ingredient.dosageMax,
            dosageUnit: ing.ingredient.dosageUnit,
            scienceRating: ing.ingredient.scienceRating,
            caffeineContent: ing.ingredient.caffeineContent,
          },
        })),
      },
    });
  } catch (error: any) {
    console.error('Formula generation error:', error);

    if (error.message === 'Soul not found') {
      return apiError('NOT_FOUND', 'Soul not found', 404);
    }

    return apiError('INTERNAL_ERROR', 'Failed to generate formula', 500);
  }
}
