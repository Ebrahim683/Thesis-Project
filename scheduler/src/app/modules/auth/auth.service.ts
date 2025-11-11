import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Request } from 'express';
import ApiError from '../../../errors/ApiError';
import prisma from '../../../shared/prisma';
import {
  generateDeviceFingerprint,
  getBrowserInfo,
  getClientIP,
} from '../../../helpers/deviceFingerprint';
import {
  generateAccessTokenHash,
  generateRefreshTokenHash,
} from '../../../helpers/tokenBinding';
import { TOKEN_CONFIG } from '../../../constants/tokenConfig';
import {
  logLoginSuccess,
  logLoginFailed,
  logTokenRefresh,
} from '../../../helpers/securityLogger';

interface SignUpPayload {
  name: string;
  email: string;
  password: string;
}

interface SignInPayload {
  email: string;
  password: string;
}

interface TokenPair {
  accessToken: string;
  accessHash: string;
  refreshToken: string;
  refreshHash: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

const signUp = async (body: SignUpPayload) => {
  if (!body.password) {
    throw new ApiError(401, 'Password is required');
  }

  let hashPassword;
  try {
    hashPassword = await bcrypt.hash(body.password, 10);
  } catch (error) {
    throw new ApiError(
      500,
      'Internal server error, try again later',
      error as any,
    );
  }

  if (!hashPassword) {
    throw new ApiError(500, 'Internal server error, try again later');
  }

  const result = await prisma.user.create({
    data: {
      email: body.email,
      name: body.name,
      password: hashPassword,
    },
    select: {
      id: true,
      email: true,
      name: true,
    },
  });

  if (!result) {
    throw new ApiError(401, 'Fail to signup');
  }

  return result;
};

const signIn = async (
  body: SignInPayload,
  req: Request,
): Promise<TokenPair> => {
  const { email, password } = body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  // Find user
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    await logLoginFailed(email, req, 'User not found');
    throw new ApiError(401, 'Invalid email or password');
  }

  // Verify password
  const match = await bcrypt.compare(password, user.password);
  if (!match) {
    await logLoginFailed(email, req, 'Invalid password');
    throw new ApiError(401, 'Invalid email or password');
  }

  // Get request context
  const ip = getClientIP(req);
  const browser = getBrowserInfo(req);
  const deviceFingerprint = generateDeviceFingerprint(req);

  // Debug: Check if SECRET_KEY is loaded
  console.log('🔍 SECRET_KEY:', process.env.SECRET_KEY ? 'EXISTS' : 'MISSING');
  console.log('🔍 All env keys:', Object.keys(process.env).filter(k => k.includes('SECRET') || k.includes('JWT')));

  const SECRET = process.env.SECRET_KEY || process.env.JWT_SECRET;

  if (!SECRET) {
    throw new Error('JWT secret not configured in environment variables');
  }

  // Generate Access Token
  const accessToken = jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    SECRET,
    {
      expiresIn: TOKEN_CONFIG.ACCESS_TOKEN_EXPIRY,
    },
  );

  // Generate access token hash (token + IP + browser)
  const accessHash = generateAccessTokenHash(accessToken, ip, browser);

  // Generate Refresh Token
  const refreshToken = jwt.sign(
    {
      userId: user.id,
      email: user.email,
      deviceFingerprint,
    },
    process.env.SECRET_KEY as string,
    {
      expiresIn: TOKEN_CONFIG.REFRESH_TOKEN_EXPIRY,
    },
  );

  // Generate refresh token hash (token + IP + device fingerprint)
  const refreshHash = generateRefreshTokenHash(refreshToken, ip, deviceFingerprint);

  // Calculate expiry dates
  const accessExpiresAt = new Date(
    Date.now() + TOKEN_CONFIG.ACCESS_TOKEN_EXPIRY_MS,
  );
  const refreshExpiresAt = new Date(
    Date.now() + TOKEN_CONFIG.REFRESH_TOKEN_EXPIRY_MS,
  );

  // Store both tokens in database
  await prisma.$transaction(async tx => {
    // Delete all old tokens for this user (clean slate on login)
    await tx.token.deleteMany({
      where: {
        userId: user.id,
      },
    });

    // Store access token
    await tx.token.create({
      data: {
        userId: user.id,
        token: accessToken,
        hash: accessHash,
        tokenType: 'ACCESS',
        ipAddress: ip,
        browserInfo: browser,
        expiresAt: accessExpiresAt,
      },
    });

    // Store refresh token
    await tx.token.create({
      data: {
        userId: user.id,
        token: refreshToken,
        hash: refreshHash,
        tokenType: 'REFRESH',
        deviceFingerprint,
        expiresAt: refreshExpiresAt,
      },
    });
  });

  // Log successful login
  await logLoginSuccess(user.id, req);

  return {
    accessToken,
    accessHash,
    refreshToken,
    refreshHash,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

/**
 * Refresh access token using refresh token
 */
const refreshAccessToken = async (req: Request): Promise<TokenPair> => {
  // Extract refresh token and hash from cookies
  const refreshToken = req.cookies?.refresh_token;
  const refreshHash = req.cookies?.refresh_hash;

  if (!refreshToken || !refreshHash) {
    throw new ApiError(401, 'Refresh token not found');
  }

  // Verify refresh token
  let decoded: any;
  try {
    decoded = jwt.verify(refreshToken, process.env.SECRET_KEY as string);
  } catch (error) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  // Get current IP and device fingerprint
  const currentIP = getClientIP(req);
  const currentDeviceFingerprint = generateDeviceFingerprint(req);

  // Regenerate hash and validate (token + IP + device fingerprint)
  const regeneratedHash = generateRefreshTokenHash(
    refreshToken,
    currentIP,
    currentDeviceFingerprint,
  );

  // Compare hashes (constant-time comparison)
  if (refreshHash !== regeneratedHash) {
    throw new ApiError(401, 'Refresh token binding mismatch');
  }

  // Check if token exists in database and is not revoked
  const tokenRecord = await prisma.token.findFirst({
    where: {
      hash: refreshHash,
      userId: decoded.userId,
      tokenType: 'REFRESH',
      isRevoked: false,
    },
  });

  if (!tokenRecord) {
    throw new ApiError(401, 'Refresh token not found or revoked');
  }

  // Check if token expired
  if (tokenRecord.expiresAt < new Date()) {
    throw new ApiError(401, 'Refresh token expired');
  }

  // Get user
  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
  });

  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Get current request context
  const ip = getClientIP(req);
  const browser = getBrowserInfo(req);

  // Generate NEW Access Token
  const newAccessToken = jwt.sign(
    {
      userId: user.id,
      email: user.email,
      role: user.role,
    },
    process.env.SECRET_KEY as string,
    {
      expiresIn: TOKEN_CONFIG.ACCESS_TOKEN_EXPIRY,
    },
  );

  // Generate new access token hash
  const newAccessHash = generateAccessTokenHash(newAccessToken, ip, browser);

  // Calculate expiry
  const accessExpiresAt = new Date(
    Date.now() + TOKEN_CONFIG.ACCESS_TOKEN_EXPIRY_MS,
  );

  // Delete all old access tokens for this user and create new one in a transaction
  await prisma.$transaction(async tx => {
    // Delete all old ACCESS tokens for this user (prevents unique constraint errors)
    await tx.token.deleteMany({
      where: {
        userId: user.id,
        tokenType: 'ACCESS',
      },
    });

    // Store new access token
    await tx.token.create({
      data: {
        userId: user.id,
        token: newAccessToken,
        hash: newAccessHash,
        tokenType: 'ACCESS',
        ipAddress: ip,
        browserInfo: browser,
        expiresAt: accessExpiresAt,
      },
    });
  });

  // Update refresh token last used time
  await prisma.token.update({
    where: { id: tokenRecord.id },
    data: { lastUsedAt: new Date() },
  });

  // Log token refresh
  await logTokenRefresh(user.id, req);

  return {
    accessToken: newAccessToken,
    accessHash: newAccessHash,
    refreshToken, // Keep same refresh token
    refreshHash, // Keep same refresh hash
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

/**
 * Logout - revoke tokens
 */
const logout = async (userId: string) => {
  // Revoke all tokens for this user
  await prisma.token.updateMany({
    where: {
      userId,
      isRevoked: false,
    },
    data: {
      isRevoked: true,
      revokedAt: new Date(),
      revokedReason: 'User logout',
    },
  });
};

export const AuthServices = {
  signUp,
  signIn,
  refreshAccessToken,
  logout,
};
