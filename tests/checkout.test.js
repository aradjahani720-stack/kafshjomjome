import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createUserRepository } from '../repositories/userRepository.js';
import { createOrderRepository } from '../repositories/orderRepository.js';
import { createOrderService } from '../services/orderService.js';
import { createTokenService } from '../services/tokenService.js';
import { createMockGateway } from '../payment/mock.js';
import { createApp } from '../app.js';

const config = { isProd: false, trustProxy: 0, ipLimits: { windowMs: 60_000, sendOtp: 100, verifyOtp: 100 } };
let server, base, userRepo, orderRepo, token;

before(async () => {
  userRepo = createUserRepository(':memory:');
  const { user } = userRepo.createIfAbsent({ firstName: 'علی', lastName: 'رضایی', phone: '09123456789' });
  orderRepo = createOrderRepository({ db: userRepo.db });
  orderRepo.init();
  const gateway = createMockGateway();
  const tokenService = createTokenService({ secret: 'j'.repeat(40), expiresInSeconds: 3600 });
  token = tokenService.sign(user);
  const orderService = createOrderService({ orderRepository: orderRepo, gateway, appUrl: 'http://x' });
  const app = createApp({ orderService, paymentGateway: gateway, tokenService, userRepository: userRepo, config });
  await new Promise((resolve) => (server = app.listen(0, resolve)));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); userRepo.close(); });

const order = (extra = {}) =>
  fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      items: [{ productId: 3, size: '38', price: 1 }],
      receiverPhone: '۰۹۱۲۳۴۵۶۷۸۹', postalCode: '۱۲۳۴۵۶۷۸۹۰', address: 'اصفهان، خیابان چهارباغ، پلاک ۱', ...extra,
    }),
  });
const follow = (path) => fetch(base + path, { redirect: 'manual' }).then((r) => r.headers.get('location'));

test('invalid postal code is rejected', async () => {
  assert.equal((await order({ postalCode: '123' })).status, 422);
});

test('server price is used and successful payment marks the order paid', async () => {
  const { data } = await (await order()).json();
  assert.equal(data.total, 820000);
  const authority = new URL(data.paymentUrl, base).searchParams.get('authority');
  const callback = await follow(`/payment/mock/pay?authority=${authority}`);
  assert.match(await follow(callback), /payment=success/);
  assert.equal(orderRepo.findById(data.orderId).status, 'paid');
});

test('forged OK callback without payment stays unpaid', async () => {
  const { data } = await (await order()).json();
  const authority = new URL(data.paymentUrl, base).searchParams.get('authority');
  assert.match(await follow(`/payment/callback?Authority=${authority}&Status=OK`), /payment=failed/);
  assert.equal(orderRepo.findById(data.orderId).status, 'pending');
});
