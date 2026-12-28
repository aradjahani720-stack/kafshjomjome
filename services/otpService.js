/**
 * OTP business logic. Knows NOTHING about HTTP or about which store/SMS vendor is used.
 *
 * Redis/memory keys per phone number:
 *   otp:cooldown:{phone}  "1"          TTL = resend window   → the rate limiter (1 request / 2 min)
 *   otp:code:{phone}      HMAC(code)   TTL = code lifetime   → the code itself (never stored in clear text)
 *   otp:attempts:{phone}  counter      TTL = code lifetime   → wrong-guess counter (anti brute-force)
 */
import crypto from 'node:crypto';
import { AppError } from '../utils/errors.js';

export function createOtpService({ store, sms, config }) {
  const ttlMs = config.ttlSeconds * 1000;
  const resendMs = config.resendSeconds * 1000;

  const key = {
    cooldown: (phone) => `otp:cooldown:${phone}`,
    code: (phone) => `otp:code:${phone}`,
    attempts: (phone) => `otp:attempts:${phone}`,
  };

  /** Cryptographically secure 6-digit code (CSPRNG), zero-padded: 000123 is possible. */
  const generateCode = () => String(crypto.randomInt(0, 10 ** config.length)).padStart(config.length, '0');

  /** Keyed hash so a leaked cache doesn't reveal live codes (a 6-digit code would be trivial to reverse with a plain hash). */
  const hashCode = (phone, code) =>
    crypto.createHmac('sha256', config.secret).update(`${phone}:${code}`).digest('hex');

  /** Constant-time comparison → no timing side channel. */
  const safeEqual = (a, b) => {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
  };

  const invalidate = (phone) => Promise.all([store.del(key.code(phone)), store.del(key.attempts(phone))]);

  return {
    /**
     * STEP 1 – issue a code.
     * Order matters: take the cooldown lock FIRST (atomic setNX) so parallel requests
     * can't trigger several SMS messages.
     */
    async requestOtp(phone) {
      const acquired = await store.setNX(key.cooldown(phone), '1', resendMs);
      if (!acquired) {
        const retryAfter = Math.max(1, Math.ceil((await store.ttl(key.cooldown(phone))) / 1000));
        const codeActive = (await store.get(key.code(phone))) !== null;
        throw new AppError(429, 'RATE_LIMITED', `برای دریافت کد جدید ${retryAfter} ثانیه صبر کنید.`, {
          retryAfter,
          codeActive, // lets the UI know whether the previously sent code can still be used
        });
      }

      const code = generateCode();
      await store.set(key.code(phone), hashCode(phone, code), ttlMs);
      await store.set(key.attempts(phone), '0', ttlMs);

      try {
        await sms.sendOtp(phone, code);
      } catch (err) {
        // SMS failed → undo everything so the user can retry immediately instead of waiting 2 minutes.
        await Promise.all([invalidate(phone), store.del(key.cooldown(phone))]);
        console.error('[otp] SMS delivery failed:', err.message);
        throw new AppError(502, 'SMS_FAILED', 'ارسال پیامک با مشکل مواجه شد. چند لحظه بعد دوباره تلاش کنید.');
      }

      return { expiresIn: config.ttlSeconds, resendAfter: config.resendSeconds };
    },

    /**
     * STEP 2 – verify a code. Resolves when valid (and the code is consumed), throws AppError otherwise.
     */
    async verifyOtp(phone, code) {
      const expired = () =>
        new AppError(400, 'OTP_EXPIRED', 'کد تایید منقضی شده است. کد جدید دریافت کنید.');
      const locked = () =>
        new AppError(429, 'OTP_LOCKED', 'تعداد تلاش‌های اشتباه بیش از حد مجاز بود و کد باطل شد. پس از پایان زمان انتظار، کد جدید دریافت کنید.');

      const stored = await store.get(key.code(phone));
      if (!stored) throw expired();

      // Count the attempt BEFORE comparing (atomic INCR) → parallel guesses can't sneak past the limit.
      const attempts = await store.incr(key.attempts(phone), ttlMs);
      if (attempts > config.maxAttempts) {
        await invalidate(phone);
        throw locked();
      }

      if (!safeEqual(stored, hashCode(phone, code))) {
        if (attempts >= config.maxAttempts) {
          await invalidate(phone); // last allowed guess was wrong → burn the code
          throw locked();
        }
        const attemptsLeft = config.maxAttempts - attempts;
        throw new AppError(400, 'OTP_INVALID', `کد واردشده نادرست است. ${attemptsLeft} تلاش باقی مانده است.`, { attemptsLeft });
      }

      // ✔ Correct. Consume the code: del() returns 1 only for the single request that deletes it,
      // so even two simultaneous correct submissions can't both succeed (one-time use).
      const consumed = await store.del(key.code(phone));
      if (!consumed) throw expired();
      await store.del(key.attempts(phone));
    },
  };
}
