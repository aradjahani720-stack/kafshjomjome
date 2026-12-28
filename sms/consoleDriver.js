/** Development driver: prints the code to the server terminal instead of sending an SMS. */
export function createConsoleDriver() {
  return {
    async sendOtp(phone, code) {
      console.info(`[sms:console] OTP for ${phone} → ${code}`);
    },
  };
}
