/**
 * Input normalisation ("sanitization").
 * Rule of thumb: normalise first, then validate with a strict WHITELIST regex.
 */

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** ۰۹۱۲ / ٠٩١٢ → 0912 */
export const toLatinDigits = (str) =>
  str.replace(/[۰-۹٠-٩]/g, (ch) => {
    const fa = FA_DIGITS.indexOf(ch);
    return String(fa >= 0 ? fa : AR_DIGITS.indexOf(ch));
  });

/**
 * Remove control chars and invisible bidi/zero-width chars.
 * ZWNJ (U+200C, "نیم‌فاصله") is deliberately KEPT – it is part of correct Persian spelling.
 */
const INVISIBLE = /[\u0000-\u001F\u007F\u200B\u200D\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/** Free text such as a name: string-only, NFC, Arabic ك/ي → Persian ک/ی, single spaces, trimmed. */
export const sanitizeText = (value) => {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFC')
    .replace(INVISIBLE, '')
    .replace(/ك/g, 'ک')
    .replace(/ي/g, 'ی')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Iranian mobile: accepts 0912…, ۰۹۱۲…, +98912…, 0098912…, 98912… and returns 0912…
 * (final format check is done by the validator).
 */
export const sanitizePhone = (value) => {
  if (typeof value !== 'string') return '';
  const cleaned = toLatinDigits(value.replace(INVISIBLE, '')).replace(/[\s\-()]/g, '');
  const intl = cleaned.match(/^(?:\+98|0098|98)(9\d{9})$/);
  return intl ? `0${intl[1]}` : cleaned;
};

/** OTP code: Persian/Arabic digits → Latin, remove spaces. */
export const sanitizeOtp = (value) => {
  if (typeof value !== 'string') return '';
  return toLatinDigits(value.replace(INVISIBLE, '')).replace(/\s/g, '');
};
