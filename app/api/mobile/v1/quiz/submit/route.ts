import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth-utils';
import { successResponse, validationErrorResponse, serverErrorResponse } from '@/lib/api-response';
import {
  calculateDimensionScores,
  findBestSoul,
  calculateMatchPercentage,
  calculateAllSoulScores,
} from '@/lib/services/quiz-service';

const QuizSubmitSchema = z.object({
  answers: z.record(z.union([z.string(), z.array(z.string())])),
});

/**
 * POST /api/mobile/v1/quiz/submit
 * Submit quiz answers and get matched soul
 * Implements the archetype matching algorithm from the web app
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = await request.json();

    // Validate request body
    const validation = QuizSubmitSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse(
        'Invalid quiz submission',
        validation.error.errors
      );
    }

    const { answers } = validation.data;

    // Use quiz service to calculate dimension scores and find best match
    const dimensionScores = await calculateDimensionScores(answers);
    const matchedSoul = await findBestSoul(dimensionScores);
    const matchPercentage = calculateMatchPercentage(matchedSoul, dimensionScores);
    const allSoulScores = await calculateAllSoulScores(dimensionScores);

    // Save quiz result if user is authenticated
    let quizResultId = null;
    if (user) {
      const quizResult = await prisma.quizResult.create({
        data: {
          userId: user.id,
          answers,
          dimensionScores: {
            intensity: dimensionScores.intensityScore,
            duration: dimensionScores.durationScore,
            focus: dimensionScores.focusScore,
            energy: dimensionScores.energyScore,
            stimTolerance: dimensionScores.stimTolerance === 'high' ? 100 : dimensionScores.stimTolerance === 'moderate' ? 50 : dimensionScores.stimTolerance === 'low' ? 20 : 0,
          },
          matchedSoulId: matchedSoul.id,
          matchPercentage,
          allSoulScores,
        },
      });
      quizResultId = quizResult.id;

      // Update user's dominant soul
      await prisma.user.update({
        where: { id: user.id },
        data: { dominantSoulId: matchedSoul.id },
      });
    }

    return successResponse({
      matchedSoul: {
        id: matchedSoul.id,
        name: matchedSoul.name,
        slug: matchedSoul.slug,
        emoji: matchedSoul.emoji,
        tagline: matchedSoul.tagline,
        description: matchedSoul.description,
        traits: matchedSoul.traits,
        athleteTypes: matchedSoul.athleteTypes,
        warnings: matchedSoul.warnings,
      },
      matchPercentage,
      dimensionScores: {
        intensity: dimensionScores.intensityScore,
        duration: dimensionScores.durationScore,
        focus: dimensionScores.focusScore,
        energy: dimensionScores.energyScore,
        stimTolerance: dimensionScores.stimTolerance === 'high' ? 100 : dimensionScores.stimTolerance === 'moderate' ? 50 : dimensionScores.stimTolerance === 'low' ? 20 : 0,
      },
      allSoulScores,
      quizResultId,
    });
  } catch (error) {
    console.error('Error submitting quiz:', error);
    return serverErrorResponse('Failed to submit quiz');
  }
}
