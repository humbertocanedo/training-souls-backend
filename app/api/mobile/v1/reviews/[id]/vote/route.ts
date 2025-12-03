import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth-utils';
import {
  successResponse,
  validationErrorResponse,
  unauthorizedResponse,
  notFoundResponse,
  serverErrorResponse,
} from '@/lib/api-response';

const VoteSchema = z.object({
  voteType: z.enum(['upvote', 'downvote']),
});

/**
 * PUT /api/mobile/v1/reviews/[id]/vote
 * Upvote or downvote a review (requires authentication)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return unauthorizedResponse('Authentication required to vote');
    }

    const { id: reviewId } = await params;
    const body = await request.json();
    const validation = VoteSchema.safeParse(body);

    if (!validation.success) {
      return validationErrorResponse(
        'Invalid vote data',
        validation.error.errors
      );
    }

    const { voteType } = validation.data;

    // Check if review exists
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review) {
      return notFoundResponse('Review');
    }

    // Check if user already voted
    const existingVote = await prisma.reviewVote.findUnique({
      where: {
        userId_reviewId: {
          userId: user.id,
          reviewId,
        },
      },
    });

    // Handle vote logic
    if (existingVote) {
      if (existingVote.voteType === voteType) {
        // Remove vote (toggle off)
        await prisma.$transaction([
          prisma.reviewVote.delete({
            where: { id: existingVote.id },
          }),
          prisma.review.update({
            where: { id: reviewId },
            data: {
              [voteType === 'upvote' ? 'upvotes' : 'downvotes']: {
                decrement: 1,
              },
            },
          }),
        ]);

        return successResponse({
          action: 'removed',
          voteType: null,
        });
      } else {
        // Change vote type
        await prisma.$transaction([
          prisma.reviewVote.update({
            where: { id: existingVote.id },
            data: { voteType },
          }),
          prisma.review.update({
            where: { id: reviewId },
            data: {
              upvotes: {
                [voteType === 'upvote' ? 'increment' : 'decrement']: 1,
              },
              downvotes: {
                [voteType === 'downvote' ? 'increment' : 'decrement']: 1,
              },
            },
          }),
        ]);

        return successResponse({
          action: 'changed',
          voteType,
        });
      }
    } else {
      // Add new vote
      await prisma.$transaction([
        prisma.reviewVote.create({
          data: {
            userId: user.id,
            reviewId,
            voteType,
          },
        }),
        prisma.review.update({
          where: { id: reviewId },
          data: {
            [voteType === 'upvote' ? 'upvotes' : 'downvotes']: {
              increment: 1,
            },
          },
        }),
      ]);

      return successResponse({
        action: 'added',
        voteType,
      });
    }
  } catch (error) {
    console.error('Error voting on review:', error);
    return serverErrorResponse('Failed to vote on review');
  }
}
