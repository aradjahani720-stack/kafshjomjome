import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createAuthRouter({ controller, limiters, authMiddleware }) {
  const router = Router();
  router.post('/send-otp', limiters.sendOtpLimiter, asyncHandler(controller.sendOtp));
  router.post('/verify-otp', limiters.verifyOtpLimiter, asyncHandler(controller.verifyOtp));
  router.post('/verify', authMiddleware, asyncHandler(controller.verify));
  router.post('/logout', asyncHandler(controller.logout));
  return router;
}
