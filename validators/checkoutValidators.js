import { AppError } from '../utils/errors.js';
import { sanitizeText, sanitizeOtp as digitsOnly, sanitizePhone } from '../utils/sanitize.js';

export function validateShipping(body = {}) {
  const address = sanitizeText(body.address);
  const postalCode = digitsOnly(body.postalCode).replace(/-/g, '');
  const receiverPhone = sanitizePhone(body.receiverPhone);

  const fields = {};
  if (address.length < 10 || address.length > 300) fields.address = 'آدرس را کامل بنویسید (۱۰ تا ۳۰۰ نویسه).';
  if (!/^\d{10}$/.test(postalCode)) fields.postalCode = 'کد پستی باید ۱۰ رقم باشد.';
  // موبایل یا تلفن ثابت با پیش‌شماره
  if (!/^0\d{10}$/.test(receiverPhone)) fields.receiverPhone = 'شماره تلفن باید ۱۱ رقم و با صفر شروع شود.';

  const first = Object.values(fields)[0];
  if (first) throw new AppError(422, 'VALIDATION_ERROR', first, { fields });
  return { address, postalCode, receiverPhone };
}
