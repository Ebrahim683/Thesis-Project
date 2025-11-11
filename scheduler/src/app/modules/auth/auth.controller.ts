import { User } from '@prisma/client';
import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { AuthServices } from './auth.service';
import { getSecureCookieOptions } from '../../../helpers/tokenBinding';
import { TOKEN_CONFIG } from '../../../constants/tokenConfig';

const signUp = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.signUp(req.body);
  sendResponse<Partial<User>>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Signup successfully.',
    data: result,
  });
});

const signIn = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.signIn(req.body, req);

  // Set secure HTTP-only cookies
  // Access token cookies (15 minutes)
  res.cookie(
    TOKEN_CONFIG.COOKIES.ACCESS_TOKEN,
    result.accessToken,
    getSecureCookieOptions(TOKEN_CONFIG.ACCESS_TOKEN_EXPIRY_MS),
  );

  res.cookie(
    TOKEN_CONFIG.COOKIES.ACCESS_HASH,
    result.accessHash,
    getSecureCookieOptions(TOKEN_CONFIG.ACCESS_TOKEN_EXPIRY_MS),
  );

  // Refresh token cookies (30 days)
  res.cookie(
    TOKEN_CONFIG.COOKIES.REFRESH_TOKEN,
    result.refreshToken,
    getSecureCookieOptions(TOKEN_CONFIG.REFRESH_TOKEN_EXPIRY_MS),
  );

  res.cookie(
    TOKEN_CONFIG.COOKIES.REFRESH_HASH,
    result.refreshHash,
    getSecureCookieOptions(TOKEN_CONFIG.REFRESH_TOKEN_EXPIRY_MS),
  );

  // Send response (don't send tokens in body, they're in cookies)
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Login successful.',
    data: {
      user: result.user,
    },
  });
});

const refreshToken = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.refreshAccessToken(req);

  // Update access token cookies with new tokens
  res.cookie(
    TOKEN_CONFIG.COOKIES.ACCESS_TOKEN,
    result.accessToken,
    getSecureCookieOptions(TOKEN_CONFIG.ACCESS_TOKEN_EXPIRY_MS),
  );

  res.cookie(
    TOKEN_CONFIG.COOKIES.ACCESS_HASH,
    result.accessHash,
    getSecureCookieOptions(TOKEN_CONFIG.ACCESS_TOKEN_EXPIRY_MS),
  );

  // Refresh token remains the same (already in cookies)

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Token refreshed successfully.',
    data: {
      user: result.user,
    },
  });
});

const logout = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;

  if (userId) {
    await AuthServices.logout(userId);
  }

  // Clear all auth cookies
  res.clearCookie(TOKEN_CONFIG.COOKIES.ACCESS_TOKEN);
  res.clearCookie(TOKEN_CONFIG.COOKIES.ACCESS_HASH);
  res.clearCookie(TOKEN_CONFIG.COOKIES.REFRESH_TOKEN);
  res.clearCookie(TOKEN_CONFIG.COOKIES.REFRESH_HASH);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Logout successful.',
    data: null,
  });
});

export const AuthController = {
  signUp,
  signIn,
  refreshToken,
  logout,
};
