import { AppError } from '../utils/errors.js';

/** Unknown /api/* route → JSON 404 (instead of Express' default HTML page). */
export const apiNotFound = (req, res) =>
  res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'مسیر درخواستی یافت نشد.' });

/** Last middleware: converts every error into the standard JSON shape. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ success: false, code: err.code, message: err.message, ...err.extra });
  }
  // Malformed / oversized JSON body
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(400).json({ success: false, code: 'BAD_REQUEST', message: 'درخواست نامعتبر است.' });
  }
  // A real bug: log details server-side, but never leak them to the client.
  console.error('[unhandled]', err);
  return res.status(500).json({ success: false, code: 'INTERNAL', message: 'خطای داخلی سرور. لطفاً دوباره تلاش کنید.' });
}
