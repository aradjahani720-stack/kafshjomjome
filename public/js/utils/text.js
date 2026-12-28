/** Small text helpers shared by validators and UI. */

const FA = '۰۱۲۳۴۵۶۷۸۹';
const AR = '٠١٢٣٤٥٦٧٨٩';

/** ۰۹۱۲ / ٠٩١٢ → 0912 */
export const toLatinDigits = (str) =>
  str.replace(/[۰-۹٠-٩]/g, (ch) => String(FA.includes(ch) ? FA.indexOf(ch) : AR.indexOf(ch)));

/** Keep digits only (after converting Persian digits). */
export const digitsOnly = (str) => toLatinDigits(str).replace(/\D/g, '');

/** Arabic ك/ي → Persian ک/ی, collapse whitespace. */
export const normalizeName = (str) =>
  str.replace(/ك/g, 'ک').replace(/ي/g, 'ی').replace(/\s+/g, ' ').trim();

/** 09123456789 → 0912***6789 */
export const maskPhone = (phone) => `${phone.slice(0, 4)}***${phone.slice(7)}`;

/** 120 → "۰۲:۰۰" (Persian digits for display only). */
export const formatClock = (totalSeconds) => {
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  return `${mm}:${ss}`.replace(/\d/g, (d) => FA[d]);
};
