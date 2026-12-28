/**
 * Client-side validation = instant feedback only.
 * The server repeats every check (never trust the browser), keep the rules in sync with
 * server/validators/authValidators.js.
 * Each function returns an error message, or '' when the value is valid.
 */
import { normalizeName } from './text.js';

const PERSIAN_NAME = /^[آابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهیئؤءأإة\u200C ]+$/;
const IRAN_MOBILE = /^09\d{9}$/;

export function validateName(raw, label) {
  const value = normalizeName(raw);
  if (!value) return `${label} را وارد کنید.`;
  if (value.replace(/[\u200C ]/g, '').length < 2) return `${label} باید حداقل ۲ حرف باشد.`;
  if (!PERSIAN_NAME.test(value)) return `${label} باید فقط شامل حروف فارسی باشد.`;
  return '';
}

export function validatePhone(phone) {
  if (!phone) return 'شماره موبایل را وارد کنید.';
  if (!IRAN_MOBILE.test(phone)) return 'شماره موبایل باید با 09 شروع شود و ۱۱ رقم باشد.';
  return '';
}
