import prisma from '../shared/prisma';
import { Request } from 'express';
import { getClientIP, getBrowserInfo } from './deviceFingerprint';

interface SecurityEventData {
  userId: string;
  eventType: string;
  req?: Request;
  metadata?: Record<string, any>;
}

/**
 * Log security events to database
 */
export const logSecurityEvent = async (data: SecurityEventData) => {
  try {
    const ipAddress = data.req ? getClientIP(data.req) : 'unknown';
    const userAgent = data.req ? getBrowserInfo(data.req) : 'unknown';

    await prisma.securityEvent.create({
      data: {
        userId: data.userId,
        eventType: data.eventType,
        ipAddress,
        userAgent,
        metadata: data.metadata || {},
      },
    });
  } catch (error) {
    // Log to console if database logging fails
    console.error('Failed to log security event:', error);
  }
};

/**
 * Log successful login
 */
export const logLoginSuccess = async (userId: string, req: Request) => {
  await logSecurityEvent({
    userId,
    eventType: 'LOGIN_SUCCESS',
    req,
  });
};

/**
 * Log failed login attempt
 */
export const logLoginFailed = async (
  email: string,
  req: Request,
  reason: string,
) => {
  await logSecurityEvent({
    userId: email, // Use email as identifier for failed logins
    eventType: 'LOGIN_FAILED',
    req,
    metadata: { reason },
  });
};

/**
 * Log token refresh
 */
export const logTokenRefresh = async (userId: string, req: Request) => {
  await logSecurityEvent({
    userId,
    eventType: 'TOKEN_REFRESH',
    req,
  });
};

/**
 * Log binding mismatch (potential security incident)
 */
export const logBindingMismatch = async (
  userId: string,
  req: Request,
  details: string,
) => {
  await logSecurityEvent({
    userId,
    eventType: 'BINDING_MISMATCH',
    req,
    metadata: { details },
  });
};

/**
 * Log logout
 */
export const logLogout = async (userId: string, req: Request) => {
  await logSecurityEvent({
    userId,
    eventType: 'LOGOUT',
    req,
  });
};
