import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.AUTH_SECRET || 'development-secret-change-me';
const JWT_EXPIRES_IN = '30d'; // 30 days for access token
const REFRESH_TOKEN_EXPIRES_IN = '90d'; // 90 days for refresh token

export interface JWTPayload {
  userId: string;
  email: string;
  name: string | null;
  type: 'access' | 'refresh';
}

export interface DecodedToken extends JWTPayload {
  iat: number;
  exp: number;
}

/**
 * Generate an access token (JWT) for a user
 * Valid for 30 days
 */
export function generateAccessToken(user: {
  id: string;
  email: string;
  name: string | null;
}): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    type: 'access',
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

/**
 * Generate a refresh token (JWT) for a user
 * Valid for 90 days
 */
export function generateRefreshToken(user: {
  id: string;
  email: string;
  name: string | null;
}): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    type: 'refresh',
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRES_IN,
  });
}

/**
 * Verify and decode a JWT token
 * Returns the decoded payload or throws an error
 */
export function verifyToken(token: string): DecodedToken {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as DecodedToken;
    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid token');
    }
    throw new Error('Token verification failed');
  }
}

/**
 * Decode a token without verifying (useful for expired tokens)
 */
export function decodeToken(token: string): DecodedToken | null {
  try {
    const decoded = jwt.decode(token) as DecodedToken;
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Check if a token is expired
 */
export function isTokenExpired(token: string): boolean {
  const decoded = decodeToken(token);
  if (!decoded) return true;

  const now = Math.floor(Date.now() / 1000);
  return decoded.exp < now;
}

/**
 * Get token expiration date
 */
export function getTokenExpiration(token: string): Date | null {
  const decoded = decodeToken(token);
  if (!decoded) return null;

  return new Date(decoded.exp * 1000);
}
