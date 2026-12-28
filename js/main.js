/** Entry point: create the flow. Everything else is imported by it. */
import { RegistrationFlow } from './flow/registrationFlow.js';

function initRegistrationFlow() {
  // جلوگیری از ساخت چندباره‌ی flow اگر اسکریپت دوبار اجرا شد
  if (window.__registrationFlow) return;

  try {
    window.__registrationFlow = new RegistrationFlow();
  } catch (error) {
    console.error('Failed to initialize RegistrationFlow:', error);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initRegistrationFlow, { once: true });
} else {
  initRegistrationFlow();
}
