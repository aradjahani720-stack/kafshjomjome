/** مسیرهای بازگشت از درگاه (خارج از /api چون مرورگر مستقیم بازشان می‌کند). */
import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';

export function createPaymentRouter({ orderService, gateway }) {
  const router = Router();

  router.get('/callback', asyncHandler(async (req, res) => {
    const authority = String(req.query.Authority ?? '');
    const result = await orderService.completePayment({ authority, status: String(req.query.Status ?? '') });
    res.redirect(`/shop.html?${new URLSearchParams(result)}`);
  }));

  if (gateway.isMock) {
    router.get('/mock', (req, res) => {
      const authority = encodeURIComponent(String(req.query.authority ?? ''));
      res.type('html').send(`<!DOCTYPE html><html lang="fa" dir="rtl"><meta charset="utf-8"><title>درگاه آزمایشی</title>
<h1>درگاه پرداخت آزمایشی</h1>
<p><a href="/payment/mock/pay?authority=${authority}">پرداخت موفق</a></p>
<p><a href="/payment/callback?Authority=${authority}&amp;Status=NOK">انصراف</a></p>`);
    });
    router.get('/mock/pay', (req, res) => {
      const authority = String(req.query.authority ?? '');
      gateway.approve(authority);
      res.redirect(`/payment/callback?Authority=${encodeURIComponent(authority)}&Status=OK`);
    });
  }
  return router;
}
