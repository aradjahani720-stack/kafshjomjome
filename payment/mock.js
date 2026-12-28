/** درگاه آزمایشی برای توسعه: هیچ پولی جابه‌جا نمی‌شود. */
import { randomBytes } from 'node:crypto';

export function createMockGateway() {
  const approved = new Set();
  return {
    isMock: true,
    async request() {
      const authority = `MOCK${randomBytes(16).toString('hex')}`;
      return { authority, paymentUrl: `/payment/mock?authority=${authority}` };
    },
    approve: (authority) => approved.add(authority),
    async verify({ authority }) {
      const paid = approved.has(authority);
      return { paid, refId: paid ? `TEST-${authority.slice(4, 12)}` : null };
    },
  };
}
