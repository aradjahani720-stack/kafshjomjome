/**
 * Kavenegar "Verify Lookup" (pattern-based OTP SMS).
 * Docs: https://kavenegar.com/rest.html#sms-lookup
 *
 * In the Kavenegar panel create a template whose text contains %token, e.g.
 *   «کد تایید شما در فروشگاه گام: %token»
 * and put the template name in KAVENEGAR_TEMPLATE.
 *
 * Using a template (instead of free text) is also what delivers reliably
 * on Iranian operators' priority OTP line.
 */
import axios from 'axios';

export function createKavenegarDriver({ apiKey, template, timeoutMs = 8000 }) {
  if (!apiKey || !template) {
    throw new Error('KAVENEGAR_API_KEY and KAVENEGAR_TEMPLATE are required for the kavenegar driver.');
  }

  // The API key is part of the URL – never log the full URL or the raw axios error!
  const client = axios.create({
    baseURL: `https://api.kavenegar.com/v1/${apiKey}`,
    timeout: timeoutMs,
  });

  return {
    async sendOtp(phone, code) {
      try {
        const { data } = await client.get('/verify/lookup.json', {
          params: { receptor: phone, token: code, template },
        });
        if (data?.return?.status !== 200) {
          throw new Error(`Kavenegar status ${data?.return?.status}: ${data?.return?.message}`);
        }
      } catch (err) {
        // Re-throw a sanitized error (no URL / key inside).
        throw new Error(`SMS provider failed: ${err.response?.status ?? ''} ${err.code ?? err.message}`.trim());
      }
    },
  };
}
