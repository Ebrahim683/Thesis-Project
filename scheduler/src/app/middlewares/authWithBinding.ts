import { NextFunction, Request, Response } from 'express';
import httpStatus from 'http-status';
import jwt, { Secret } from 'jsonwebtoken';
import config from '../../config';
import ApiError from '../../errors/ApiError';
import prisma from '../../shared/prisma';
import {
  getBrowserInfo,
  getClientIP,
} from '../../helpers/deviceFingerprint';
import { generateAccessTokenHash } from '../../helpers/tokenBinding';
import { logBindingMismatch } from '../../helpers/securityLogger';

/**
 * Enhanced authentication middleware with token binding validation
 * Validates:
 * 1. Token exists in cookies
 * 2. Token is valid JWT
 * 3. Hash binding matches (IP + Browser)
 * 4. Token exists in database and not revoked
 * 5. User has required role
 */
const authWithBinding =
  (...requiredRoles: string[]) =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Step 1: Extract token and hash from cookies
      const accessToken = req.cookies?.access_token;
      const accessHash = req.cookies?.access_hash;

      console.log('🔍 Cookies received:', {
        hasAccessToken: !!accessToken,
        hasAccessHash: !!accessHash,
        tokenLength: accessToken?.length,
      });

      if (!accessToken || !accessHash) {
        throw new ApiError(
          httpStatus.UNAUTHORIZED,
          'Authentication required. Please log in.',
        );
      }

      // Step 2: Verify JWT token
      let verifiedUser: any;
      try {
        verifiedUser = jwt.verify(
          accessToken,
          config.jwt.secret as Secret,
        ) as any;
      } catch (error: any) {
        // Token expired or invalid
        console.log('❌ JWT Verification failed:', error.message);
        console.log('Token expiry:', error.expiredAt);
        throw new ApiError(
          httpStatus.UNAUTHORIZED,
          'Token expired or invalid. Please refresh your session.',
        );
      }

      // Step 3: Regenerate hash and validate binding
      const currentIP = getClientIP(req);
      const currentBrowser = getBrowserInfo(req);

      const regeneratedHash = generateAccessTokenHash(
        accessToken,
        currentIP,
        currentBrowser,
      );

      // Constant-time comparison would be better, but for simplicity:
      if (accessHash !== regeneratedHash) {
        // Binding mismatch - potential security issue
        await logBindingMismatch(
          verifiedUser.userId,
          req,
          'IP or browser mismatch',
        );

        throw new ApiError(
          httpStatus.FORBIDDEN,
          'Session invalid. Your IP or browser has changed. Please log in again.',
        );
      }

      // Step 4: Verify token exists in database and is not revoked
      const tokenRecord = await prisma.token.findFirst({
        where: {
          hash: accessHash,
          userId: verifiedUser.userId,
          tokenType: 'ACCESS',
          isRevoked: false,
        },
      });

      if (!tokenRecord) {
        throw new ApiError(
          httpStatus.UNAUTHORIZED,
          'Session not found or has been revoked. Please log in again.',
        );
      }

      // Step 5: Check if token expired
      if (tokenRecord.expiresAt < new Date()) {
        throw new ApiError(
          httpStatus.UNAUTHORIZED,
          'Session expired. Please refresh your token.',
        );
      }

      // Step 6: Update last used time (optional - can impact performance)
      // Uncomment if you want to track token usage
      /*
      await prisma.token.update({
        where: { id: tokenRecord.id },
        data: { lastUsedAt: new Date() },
      });
      */

      // Step 7: Check required roles
      if (requiredRoles.length && !requiredRoles.includes(verifiedUser.role)) {
        throw new ApiError(
          httpStatus.FORBIDDEN,
          'You do not have permission to access this resource.',
        );
      }

      // Attach user to request
      req.user = verifiedUser;

      next();
    } catch (error) {
      next(error);
    }
  };

export default authWithBinding;
