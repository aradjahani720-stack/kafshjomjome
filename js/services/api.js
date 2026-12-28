/**
 * The ONLY file that talks to the backend.
 * UI code calls authApi.sendOtp(...) and handles an ApiError – it never touches fetch().
 *
 * Backend response shapes:
 *   success → { success: true,  message, data }
 *   failure → { success: false, code, message, ...extra }
 */
import { CONFIG } from '../config.js';

export class ApiError extends Error {
  constructor(message, details = {}) {
    super(message);
    this.name = 'ApiError';
    Object.assign(this, details); // code, status, retryAfter, attemptsLeft, fields, codeActive
  }
}

async function post(path, body, extraHeaders = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS);

  // توکن، اگر در localStorage ذخیره شده باشد
  const token =
    localStorage.getItem('token') ||
    localStorage.getItem('authToken') ||
    localStorage.getItem('accessToken');

  try {
    // 📤 لاگ درخواست ارسالی به کنسول
    console.log('📤 درخواست:', path, body);

    const response = await fetch(`${CONFIG.API_BASE}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
      body: JSON.stringify(body),
      credentials: 'include', // ✅ کراس‌اوریجین: github.io → onrender.com
      signal: controller.signal,
    });

    const payload = await response.json().catch(() => null);

    // 📥 لاگ پاسخ سرور به کنسول (کد تأیید، اگر بک‌اند برگرداند، اینجا دیده می‌شود)
    console.log('📥 پاسخ سرور:', { status: response.status, payload });

    if (!response.ok || !payload?.success) {
      const { message, code, ...details } = payload ?? {};
      throw new ApiError(message || 'خطای نامشخص از سمت سرور.', {
        status: response.status,
        code: code || `HTTP_${response.status}`,
        ...details,
      });
    }

    return payload.data;
  } catch (err) {
    // 🐛 لاگ خطا به کنسول
    console.error('❌ خطا:', err);

    if (err instanceof ApiError) throw err;

    if (err.name === 'AbortError' || err.code === 20) {
      throw new ApiError('پاسخی از سرور دریافت نشد. دوباره تلاش کنید.', { code: 'TIMEOUT' });
    }

    throw new ApiError('ارتباط با سرور برقرار نشد. اینترنت خود را بررسی کنید.', { code: 'NETWORK' });
  } finally {
    clearTimeout(timer);
  }
}

export const authApi = {
  /** → { expiresIn, resendAfter }  (seconds) */
  sendOtp: (phone) => post('/send-otp', { phone }),

  /** → { user, token, isNewUser } */
  verifyOtp: ({ firstName, lastName, phone, code }) =>
    post('/verify-otp', { firstName, lastName, phone, code }),
};
