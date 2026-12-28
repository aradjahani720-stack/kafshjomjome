/** Test driver: keeps the last code per phone in memory so tests can read it. */
export function createMemoryDriver() {
  const outbox = new Map();
  return {
    outbox,
    async sendOtp(phone, code) {
      outbox.set(phone, code);
    },
  };
}
