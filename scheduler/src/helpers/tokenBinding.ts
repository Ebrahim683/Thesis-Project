import crypto from 'crypto';
import { Request } from 'express';
import { getBrowserInfo, getClientIP } from './deviceFingerprint';

/**
 * Generate hash for access token binding (token + IP + browser)
 */
export const generateAccessTokenHash = (
  token: string,
  ip: string,
  browser: string,
): string => {
  const bindingString = [token, ip, browser].join('::');
  return crypto.createHash('sha256').update(bindingString).digest('hex');
};

/**
 * Generate hash for refresh token binding (token + IP + device fingerprint)
 */
export const generateRefreshTokenHash = (
  token: string,
  ip: string,
  deviceFingerprint: string,
): string => {
  const bindingString = [token, ip, deviceFingerprint].join('::');
  return crypto.createHash('sha256').update(bindingString).digest('hex');
};

/**
 * Validate access token binding
 * Returns true if the token hash matches the current request context
 */
export const validateAccessTokenBinding = (
  token: string,
  storedHash: string,
  req: Request,
): boolean => {
  const currentIP = getClientIP(req);
  const currentBrowser = getBrowserInfo(req);

  const regeneratedHash = generateAccessTokenHash(
    token,
    currentIP,
    currentBrowser,
  );

  return timingSafeEqual(storedHash, regeneratedHash);
};

/**
 * Validate refresh token binding
 * Returns true if the token hash matches IP + device fingerprint
 */
export const validateRefreshTokenBinding = (
  token: string,
  storedHash: string,
  ip: string,
  deviceFingerprint: string,
): boolean => {
  const regeneratedHash = generateRefreshTokenHash(token, ip, deviceFingerprint);
  return timingSafeEqual(storedHash, regeneratedHash);
};

/**
 * Constant-time string comparison to prevent timing attacks
 */
export const timingSafeEqual = (a: string, b: string): boolean => {
  try {
    const bufferA = Buffer.from(a, 'hex');
    const bufferB = Buffer.from(b, 'hex');

    // Check if lengths are equal first
    if (bufferA.length !== bufferB.length) {
      return false;
    }

    return crypto.timingSafeEqual(bufferA, bufferB);
  } catch (error) {
    // If conversion fails, do simple comparison
    return a === b;
  }
};

/**
 * Extract token from cookie
 */
export const extractTokenFromCookie = (
  req: Request,
  cookieName: string,
): string | null => {
  return req.cookies?.[cookieName] || null;
};

/**
 * Cookie configuration for secure cookies
 */
export const getSecureCookieOptions = (maxAge: number) => {
  return {
    httpOnly: true, // Prevents JavaScript access
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'strict' as const, // CSRF protection
    maxAge: maxAge, // in milliseconds
    path: '/',
  };
};
