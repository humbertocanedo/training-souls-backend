import { NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, apiSuccess } from '@/lib/api-response';
import { sendMagicLinkEmail } from '@/lib/email';
import { checkRateLimit, getClientIP } from '@/lib/rate-limit';
import crypto from 'crypto';

const requestSchema = z.object({
  email: z.string().email('Invalid email address'),
});

/**
 * POST /api/mobile/v1/auth/magic-link
 * Send a magic link to user's email for passwordless authentication
 */
export async function POST(request: NextRequest) {
  try {
    // Rate limiting by IP
    const ip = getClientIP(request.headers);
    const rateLimit = await checkRateLimit('magicLink', `magic-link:${ip}`);

    if (!rateLimit.success) {
      return apiError('RATE_LIMIT_EXCEEDED', 'Too many magic link requests. Please try again later.', 429, {
        retryAfter: Math.ceil((rateLimit.reset - Date.now()) / 1000),
      });
    }

    // Parse and validate request body
    const body = await request.json();
    const validation = requestSchema.safeParse(body);

    if (!validation.success) {
      return apiError('VALIDATION_ERROR', 'Invalid request data', 400, {
        errors: validation.error.errors,
      });
    }

    const { email } = validation.data;

    // Rate limiting by email
    const emailRateLimit = await checkRateLimit('magicLink', `magic-link:email:${email}`);

    if (!emailRateLimit.success) {
      return apiError('RATE_LIMIT_EXCEEDED', 'Too many magic link requests for this email. Please try again later.', 429, {
        retryAfter: Math.ceil((emailRateLimit.reset - Date.now()) / 1000),
      });
    }

    // Generate magic link token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    // Store token in database
    await prisma.magicLinkToken.create({
      data: {
        email: email.toLowerCase(),
        token,
        expiresAt,
      },
    });

    // Send magic link email
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    await sendMagicLinkEmail(email, token, baseUrl);

    return apiSuccess({
      message: 'Magic link sent successfully',
      email,
    });
  } catch (error) {
    console.error('Magic link error:', error);
    return apiError('INTERNAL_ERROR', 'Failed to send magic link', 500);
  }
}
