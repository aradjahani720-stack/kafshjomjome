import { createZarinpalGateway } from './zarinpal.js';
import { createMockGateway } from './mock.js';

export function createPaymentGateway({ isProd, payment }) {
  if (payment.driver === 'zarinpal') {
    if (!payment.merchantId) throw new Error('[env] ZARINPAL_MERCHANT_ID is required.');
    return createZarinpalGateway(payment);
  }
  if (payment.driver === 'mock' && !isProd) return createMockGateway();
  throw new Error(`[env] PAYMENT_DRIVER "${payment.driver}" is not allowed.`);
}
