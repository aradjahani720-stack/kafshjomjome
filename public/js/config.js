/** Frontend constants. (The OTP lifetime/resend time come from the server response, not from here.) */
export const CONFIG = Object.freeze({
  API_BASE: '/api/auth',
  OTP_LENGTH: 6,
  REQUEST_TIMEOUT_MS: 15_000,
});
