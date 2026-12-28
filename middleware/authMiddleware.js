/**
 * Authentication Middleware
 * Verifies JWT token from Authorization header or httpOnly cookie
 */

export function createAuthMiddleware({ tokenService, config }) {
  return (req, res, next) => {
    try {
      // Try Authorization header first (for fetch API with Bearer token)
      let token = req.headers.authorization?.replace('Bearer ', '');

      // Fall back to cookie (for browser requests)
      if (!token && req.cookies?.access_token) {
        token = req.cookies.access_token;
      }

      if (!token) {
        return res.status(401).json({ success: false, message: 'توکن احراز هویت یافت نشد.' });
      }

      const payload = tokenService.verify(token);
      req.user = payload;
      next();
    } catch (error) {
      res.status(401).json({ success: false, message: 'توکن نامعتبر است.' });
    }
  };
}
