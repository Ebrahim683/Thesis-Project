export const TOKEN_CONFIG = {
  // Token expiry times
  ACCESS_TOKEN_EXPIRY: '1h', // 1 hour (was 15m - too short)
  REFRESH_TOKEN_EXPIRY: '30d', // 30 days

  // Expiry in milliseconds (for cookies and database)
  ACCESS_TOKEN_EXPIRY_MS: 60 * 60 * 1000, // 1 hour (was 15 minutes)
  REFRESH_TOKEN_EXPIRY_MS: 30 * 24 * 60 * 60 * 1000, // 30 days

  // Cookie names
  COOKIES: {
    ACCESS_TOKEN: 'access_token',
    ACCESS_HASH: 'access_hash',
    REFRESH_TOKEN: 'refresh_token',
    REFRESH_HASH: 'refresh_hash',
  },

  // Security settings
  SECURITY: {
    // Rotate refresh token on IP change
    ROTATE_ON_IP_CHANGE: false,

    // Rotate refresh token after inactivity (in days)
    ROTATE_ON_INACTIVITY_DAYS: 7,

    // Allow subnet matching for IP (false = exact match)
    IP_SUBNET_MATCH: false,

    // Allow browser minor version changes
    FUZZY_BROWSER_MATCH: true,
  },

  // Rate limiting
  RATE_LIMIT: {
    REFRESH_PER_HOUR: 10,
    ACCESS_PER_MINUTE: 100,
  },
};

export const SECURITY_EVENT_TYPES = {
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGIN_FAILED: 'LOGIN_FAILED',
  TOKEN_REFRESH: 'TOKEN_REFRESH',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  BINDING_MISMATCH: 'BINDING_MISMATCH',
  INVALID_HASH: 'INVALID_HASH',
  TOKEN_NOT_FOUND: 'TOKEN_NOT_FOUND',
  LOGOUT: 'LOGOUT',
  FORCE_LOGOUT_ALL: 'FORCE_LOGOUT_ALL',
};
