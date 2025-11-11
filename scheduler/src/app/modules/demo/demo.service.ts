import crypto from 'crypto';
import jwt, { JwtPayload } from 'jsonwebtoken';
import ApiError from '../../../errors/ApiError';
import prisma from '../../../shared/prisma';

const verify = async (body: any) => {
  const { token, hash, ip, browser } = body;

  const secret = process.env.SECRET_KEY as string;

  try {
    jwt.verify(token, secret) as JwtPayload;
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Login again');
    } else {
      throw new ApiError(401, 'Invalid token');
    }
  }

  const newHash = crypto
    .createHash('sha256')
    .update(token + ip + browser)
    .digest('hex');

  if (hash !== newHash) {
    throw new ApiError(401, 'Token stolen');
  }

  const tokenRecord = await prisma.token.findUnique({
    where: {
      hash: newHash,
    },
  });

  if (!tokenRecord) {
    throw new ApiError(401, 'Token not found');
  }

  const user = await prisma.user.findUnique({
    where: {
      id: tokenRecord.userId,
    },
    select: {
      id: true,
      email: true,
      name: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw new ApiError(401, 'User not found');
  }

  return user;
};

export const DemoService = {
  verify,
};
