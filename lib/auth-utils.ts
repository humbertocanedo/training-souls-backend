import { headers } from 'next/headers';
import { prisma } from './prisma';
import { verifyToken } from './jwt-utils';

export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
};

/**
 * Get the current authenticated user from the request
 * Validates JWT bearer token from Authorization header
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const headersList = await headers();
    const authorization = headersList.get('authorization');

    if (!authorization || !authorization.startsWith('Bearer ')) {
      return null;
    }

    const token = authorization.substring(7);

    // Verify and decode JWT
    const decoded = verifyToken(token);

    // Ensure it's an access token (not refresh token)
    if (decoded.type !== 'access') {
      console.error('Invalid token type:', decoded.type);
      return null;
    }

    // Verify user still exists in database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });

    if (!user) {
      console.error('User not found:', decoded.userId);
      return null;
    }

    return user;
  } catch (error) {
    console.error('Error getting current user:', error);
    return null;
  }
}

/**
 * Require authentication for a route
 * Throws error if user is not authenticated
 */
export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error('Authentication required');
  }

  return user;
}

/**
 * Get user ID from authorization header without full validation
 * Useful for rate limiting by user ID
 */
export async function getUserIdFromHeader(): Promise<string | null> {
  try {
    const headersList = await headers();
    const authorization = headersList.get('authorization');

    if (!authorization || !authorization.startsWith('Bearer ')) {
      return null;
    }

    const token = authorization.substring(7);
    const decoded = verifyToken(token);

    return decoded.userId;
  } catch {
    return null;
  }
}
