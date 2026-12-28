/** درگاه زرین‌پال (API نسخهٔ ۴) — مبالغ به تومان (IRT). */
import { AppError } from '../utils/errors.js';

export function createZarinpalGateway({ merchantId, sandbox, fetchImpl = fetch }) {
  const host = sandbox ? 'https://sandbox.zarinpal.com' : 'https://payment.zarinpal.com';

  async function call(path, body) {
    let payload;
    try {
      const res = await fetchImpl(`${host}/pg/v4/payment/${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ merchant_id: merchantId, ...body }),
        signal: AbortSignal.timeout(15000),
      });
      payload = await res.json();
    } catch (error) {
      console.error('[zarinpal]', error.message);
      throw new AppError(502, 'GATEWAY_UNREACHABLE', 'ارتباط با درگاه پرداخت برقرار نشد.');
    }
    return payload;
  }

  return {
    async request({ amount, description, callbackUrl, mobile, orderId }) {
      const { data, errors } = await call('request.json', {
        amount,
        currency: 'IRT',
        description,
        callback_url: callbackUrl,
        metadata: { mobile, order_id: orderId },
      });
      if (data?.code !== 100 || !data.authority) {
        console.error('[zarinpal] request failed', errors);
        throw new AppError(502, 'GATEWAY_ERROR', 'درگاه پرداخت درخواست را نپذیرفت.');
      }
      return { authority: data.authority, paymentUrl: `${host}/pg/StartPay/${data.authority}` };
    },

    /** کد ۱۰۰ = موفق، ۱۰۱ = قبلاً تایید شده */
    async verify({ authority, amount }) {
      const { data } = await call('verify.json', { amount, authority });
      const paid = data?.code === 100 || data?.code === 101;
      return { paid, refId: paid ? String(data.ref_id) : null };
    },
  };
}
