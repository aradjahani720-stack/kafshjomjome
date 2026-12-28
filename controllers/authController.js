/**
 * Controllers = the HTTP layer only: read request → call a service → shape the response.
 * No business rules here.
 */
import { validateSendOtp, validateVerifyOtp } from '../validators/authValidators.js';

export function createAuthController({ otpService, authService, userRepository, config }) {
  return {
    /** POST /api/auth/verify  (protected) → Returns current user data */
    async verify(req, res) {
      const userId = parseInt(req.user.sub, 10);
      const user = userRepository.getById(userId);
      
      if (!user) {
        return res.status(401).json({ success: false, message: 'کاربر یافت نشد.' });
      }
      
      res.json({ success: true, user });
    },

    /** POST /api/auth/logout → clears the auth cookie */
    async logout(_req, res) {
      res.clearCookie('access_token', {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.isProd,
      });
      res.json({ success: true, message: 'از حساب خود خارج شدید.' });
    },

    /** POST /api/auth/send-otp  { phone } */
    async sendOtp(req, res) {
      const { phone } = validateSendOtp(req.body);
      const data = await otpService.requestOtp(phone);
      res.json({ success: true, message: 'کد تایید ارسال شد.', data });
    },

    /** POST /api/auth/verify-otp  { firstName, lastName, phone, code } */
    async verifyOtp(req, res) {
      const input = validateVerifyOtp(req.body, config.otp.length);
      const { user, token, isNewUser } = await authService.completeRegistration(input);

      // httpOnly cookie → JavaScript (and therefore XSS) can't read the token.
      res.cookie('access_token', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.isProd,
        maxAge: config.jwt.expiresInSeconds * 1000,
      });

      res.json({
        success: true,
        message: isNewUser ? 'ثبت‌نام با موفقیت انجام شد.' : 'خوش برگشتید! وارد حساب خود شدید.',
        data: { user, token, isNewUser }, // token also in body for non-browser clients (mobile apps)
      });
    },
  };
}
