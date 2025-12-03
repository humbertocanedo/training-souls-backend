import { prisma } from '@/lib/prisma';
import { successResponse, serverErrorResponse } from '@/lib/api-response';

/**
 * GET /api/mobile/v1/quiz/questions
 * Get all quiz questions (10 questions)
 */
export async function GET() {
  try {
    const questions = await prisma.quizQuestion.findMany({
      orderBy: {
        order: 'asc',
      },
      select: {
        id: true,
        questionId: true,
        text: true,
        questionType: true,
        dimension: true,
        order: true,
        options: true,
      },
    });

    return successResponse({
      questions,
      count: questions.length,
    });
  } catch (error) {
    console.error('Error fetching quiz questions:', error);
    return serverErrorResponse('Failed to fetch quiz questions');
  }
}
