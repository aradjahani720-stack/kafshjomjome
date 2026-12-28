/**
 * IP-level throttling (a coarse outer fence).
 * The precise "1 SMS per 2 minutes per phone number" rule lives in otpService.
 * Both are needed: per-phone limits stop spamming ONE victim, per-IP limits stop an
 * attacker who cycles through MANY phone numbers (SMS-pumping / cost abuse).
 */
import { rateLimit } from 'express-rate-limit';

const make = (windowMs, limit) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) =>
      res.status(429).json({
        success: false,
        code: 'IP_RATE_LIMITED',
        message: 'تعداد درخواست‌های شما بیش از حد مجاز است. کمی بعد دوباره تلاش کنید.',
      }),
  });

export const createRateLimiters = ({ windowMs, sendOtp, verifyOtp }) => ({
  sendOtpLimiter: make(windowMs, sendOtp),
  verifyOtpLimiter: make(windowMs, verifyOtp),
});
