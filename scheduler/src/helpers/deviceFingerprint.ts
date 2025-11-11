import crypto from 'crypto';
import { Request } from 'express';

interface DeviceData {
  userAgent: string;
  acceptLanguage: string;
  ip: string;
}

/**
 * Generate a device fingerprint from request data
 * This creates a consistent hash based on device characteristics
 */
export const generateDeviceFingerprint = (req: Request): string => {
  const deviceData: DeviceData = {
    userAgent: req.headers['user-agent'] || 'unknown',
    acceptLanguage: req.headers['accept-language'] || 'unknown',
    ip: getClientIP(req),
  };

  // Create deterministic fingerprint
  const fingerprintString = [
    deviceData.userAgent,
    deviceData.acceptLanguage,
    deviceData.ip,
  ].join('::');

  return crypto.createHash('sha256').update(fingerprintString).digest('hex');
};

/**
 * Get client IP address from request
 * Handles proxy headers and various scenarios
 */
export const getClientIP = (req: Request): string => {
  // Check for proxy headers
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    // x-forwarded-for can be a comma-separated list, take the first one
    const ips = (forwarded as string).split(',');
    return ips[0].trim();
  }

  // Check for real IP header (some proxies use this)
  const realIP = req.headers['x-real-ip'];
  if (realIP) {
    return realIP as string;
  }

  // Fall back to connection remote address
  return req.ip || req.socket.remoteAddress || 'unknown';
};

/**
 * Get browser information from User-Agent
 * Extracts browser name and version
 */
export const getBrowserInfo = (req: Request): string => {
  const userAgent = req.headers['user-agent'] || 'unknown';
  return userAgent;
};

/**
 * Extract major browser version for fuzzy matching
 * This allows minor version updates without breaking sessions
 */
export const getBrowserMajorVersion = (userAgent: string): string => {
  // Match Chrome/120.0.0.0 -> Chrome/120
  // Match Firefox/115.0 -> Firefox/115
  const patterns = [
    /Chrome\/(\d+)/,
    /Firefox\/(\d+)/,
    /Safari\/(\d+)/,
    /Edge\/(\d+)/,
    /Opera\/(\d+)/,
  ];

  for (const pattern of patterns) {
    const match = userAgent.match(pattern);
    if (match) {
      return match[0]; // Returns "Chrome/120", etc.
    }
  }

  return userAgent; // Return full user agent if no match
};

/**
 * Check if two browser strings are compatible
 * Allows minor version differences
 */
export const isBrowserCompatible = (
  browser1: string,
  browser2: string,
): boolean => {
  const major1 = getBrowserMajorVersion(browser1);
  const major2 = getBrowserMajorVersion(browser2);

  return major1 === major2;
};
