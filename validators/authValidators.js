/**
 * Request validators: sanitize → validate → return CLEAN values (or throw 422).
 * Controllers only ever see data that already passed through here.
 */
import { AppError } from '../utils/errors.js';
import { sanitizeText, sanitizePhone, sanitizeOtp } from '../utils/sanitize.js';

// Whitelist of Persian letters + ZWNJ + space (no digits, no Latin, no punctuation).
const PERSIAN_NAME = /^[آابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهیئؤءأإة\u200C ]+$/;
const IRAN_MOBILE = /^09\d{9}$/;           // starts with 09, exactly 11 digits
const NAME_MIN = 2;
const NAME_MAX = 40;

/** Returns an error message (Persian) or '' if valid. */
function nameError(value, label) {
  if (!value) return `${label} را وارد کنید.`;
  const letters = value.replace(/[\u200C ]/g, '');
  if (letters.length < NAME_MIN) return `${label} باید حداقل ${NAME_MIN} حرف باشد.`;
  if (value.length > NAME_MAX) return `${label} نباید بیش از ${NAME_MAX} کاراکتر باشد.`;
  if (!PERSIAN_NAME.test(value)) return `${label} باید فقط شامل حروف فارسی باشد.`;
  return '';
}

const phoneError = (phone) =>
  IRAN_MOBILE.test(phone) ? '' : 'شماره موبایل معتبر نیست. نمونه درست: 09123456789';

const otpError = (code, length) =>
  new RegExp(`^\\d{${length}}$`).test(code) ? '' : `کد تایید باید ${length} رقم باشد.`;

/** Throw one 422 containing ALL field errors (so the UI can mark every field at once). */
function throwIfInvalid(fields) {
  const entries = Object.entries(fields).filter(([, msg]) => msg);
  if (entries.length) {
    throw new AppError(422, 'VALIDATION_ERROR', entries[0][1], { fields: Object.fromEntries(entries) });
  }
}

/** POST /send-otp → { phone } */
export function validateSendOtp(body = {}) {
  const phone = sanitizePhone(body.phone);
  throwIfInvalid({ phone: phoneError(phone) });
  return { phone };
}

/** POST /verify-otp → { firstName, lastName, phone, code } */
export function validateVerifyOtp(body = {}, otpLength = 6) {
  const firstName = sanitizeText(body.firstName);
  const lastName = sanitizeText(body.lastName);
  const phone = sanitizePhone(body.phone);
  const code = sanitizeOtp(body.code);

  throwIfInvalid({
    firstName: nameError(firstName, 'نام'),
    lastName: nameError(lastName, 'نام خانوادگی'),
    phone: phoneError(phone),
    code: otpError(code, otpLength),
  });
  return { firstName, lastName, phone, code };
}
