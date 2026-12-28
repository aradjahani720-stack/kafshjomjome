/**
 * Central, validated configuration.
 * Every other module imports `env` from here – nothing else reads process.env.
 */
import dotenv from 'dotenv';
dotenv.config();
import crypto from 'node:crypto';

const isProd = process.env.NODE_ENV === 'production';

/** Read an integer env var with a fallback. */
const int = (name, fallback) => {
  const parsed = Number.parseInt(process.env[name] ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

/**
 * Secrets must be long and explicit in production.
 * In development we generate an ephemeral one so the project runs out of the box
 * (tokens/OTPs simply become invalid after each restart).
 */
const secret = (name) => {
  const value = process.env[name];
  if (value && value.length >= 32) return value;
  if (isProd) throw new Error(`[env] ${name} must be set (at least 32 characters) in production.`);
  console.warn(`[env] ${name} is missing → using a random ephemeral secret (development only).`);
  return crypto.randomBytes(32).toString('hex');
};

export const env = Object.freeze({
  isProd,
  port: int('PORT', 3000),
  trustProxy: int('TRUST_PROXY', 0),

  jwt: {
    secret: secret('JWT_SECRET'),
    expiresInSeconds: int('JWT_EXPIRES_SECONDS', 7 * 24 * 3600),
  },

  otp: {
    secret: secret('OTP_SECRET'),        // used to HMAC the code before storing it
    length: 6,
    ttlSeconds: int('OTP_TTL_SECONDS', 120),
    resendSeconds: int('OTP_RESEND_SECONDS', 120),
    maxAttempts: int('OTP_MAX_ATTEMPTS', 5),
  },

  redisUrl: process.env.REDIS_URL || '',
  dbPath: process.env.DB_PATH || './data/shop.db',

  sms: {
    driver: process.env.SMS_DRIVER || 'console',
    kavenegar: {
      apiKey: process.env.KAVENEGAR_API_KEY || '',
      template: process.env.KAVENEGAR_TEMPLATE || '',
    },
  },

  ipLimits: {
    windowMs: 10 * 60 * 1000,
    sendOtp: int('IP_LIMIT_SEND_OTP', 20),
    verifyOtp: int('IP_LIMIT_VERIFY_OTP', 40),
  },
});
