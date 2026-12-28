/** Factory that picks the SMS driver by env.sms.driver. Every driver exposes: sendOtp(phone, code). */
import { createConsoleDriver } from './consoleDriver.js';
import { createMemoryDriver } from './memoryDriver.js';
import { createKavenegarDriver } from './kavenegarDriver.js';

export function createSmsDriver({ sms, isProd }) {
  switch (sms.driver) {
    case 'kavenegar':
      return createKavenegarDriver(sms.kavenegar);
    case 'memory':
      return createMemoryDriver();
    case 'console':
      if (isProd) throw new Error('SMS_DRIVER=console is not allowed in production (it would print OTPs to logs).');
      return createConsoleDriver();
    default:
      throw new Error(`Unknown SMS_DRIVER "${sms.driver}"`);
  }
}
