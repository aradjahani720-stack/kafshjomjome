/**
 * Integration tests: real Express app + real SQLite (:memory:) + in-memory store + fake SMS.
 * Run with:  npm test
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { MemoryStore } from '../store/memoryStore.js';
import { createMemoryDriver } from '../sms/memoryDriver.js';
import { createUserRepository } from '../repositories/userRepository.js';
import { createOtpService } from '../services/otpService.js';
import { createTokenService } from '../services/tokenService.js';
import { createAuthService } from '../services/authService.js';
import { createApp } from '../app.js';

const config = {
  isProd: false,
  trustProxy: 0,
  jwt: { secret: 'j'.repeat(40), expiresInSeconds: 3600 },
  otp: { secret: 'o'.repeat(40), length: 6, ttlSeconds: 120, resendSeconds: 120, maxAttempts: 5 },
  ipLimits: { windowMs: 60_000, sendOtp: 1000, verifyOtp: 1000 },
};

let server, base, sms, store, userRepo;

before(async () => {
  store = new MemoryStore();
  sms = createMemoryDriver();
  userRepo = createUserRepository(':memory:');
  const otpService = createOtpService({ store, sms, config: config.otp });
  const tokenService = createTokenService({ secret: config.jwt.secret, expiresInSeconds: 3600 });
  const authService = createAuthService({ otpService, userRepo, tokenService });
  const app = createApp({ otpService, authService, tokenService, userRepository: userRepo, config });
  await new Promise((resolve) => (server = app.listen(0, resolve)));
  base = `http://127.0.0.1:${server.address().port}/api/auth`;
});

after(async () => {
  server.close();
  await store.close();
  userRepo.close();
});

const post = async (path, body) => {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json(), headers: res.headers };
};

const person = { firstName: 'علی', lastName: 'رضایی' };

test('send-otp rejects invalid phone numbers', async () => {
  for (const phone of ['', '0912', '08123456789', '091234567890', 'abc', null, { $ne: 1 }]) {
    const r = await post('/send-otp', { phone });
    assert.equal(r.status, 422, `phone=${JSON.stringify(phone)}`);
    assert.equal(r.body.code, 'VALIDATION_ERROR');
  }
});

test('send-otp accepts Persian digits and +98 prefix (normalised)', async () => {
  const a = await post('/send-otp', { phone: '۰۹۱۲۰۰۰۰۰۰۱' });
  assert.equal(a.status, 200);
  assert.equal(sms.outbox.get('09120000001')?.length, 6);

  const b = await post('/send-otp', { phone: '+989120000002' });
  assert.equal(b.status, 200);
  assert.ok(sms.outbox.has('09120000002'));
});

test('rate limit: 2nd request within 2 minutes → 429 with retryAfter', async () => {
  const phone = '09121111111';
  assert.equal((await post('/send-otp', { phone })).status, 200);
  const second = await post('/send-otp', { phone });
  assert.equal(second.status, 429);
  assert.equal(second.body.code, 'RATE_LIMITED');
  assert.ok(second.body.retryAfter > 0 && second.body.retryAfter <= 120);
  assert.equal(second.body.codeActive, true);
});

test('code is a 6-digit string and is NOT stored in clear text', async () => {
  const phone = '09122222222';
  await post('/send-otp', { phone });
  const code = sms.outbox.get(phone);
  assert.match(code, /^\d{6}$/);
  const stored = await store.get(`otp:code:${phone}`);
  assert.notEqual(stored, code);
  assert.equal(stored.length, 64); // HMAC-SHA256 hex
});

test('verify: validates names (Persian only) and code format', async () => {
  const phone = '09123333333';
  await post('/send-otp', { phone });
  const r = await post('/verify-otp', { firstName: 'Ali', lastName: 'ر', phone, code: '12' });
  assert.equal(r.status, 422);
  assert.ok(r.body.fields.firstName && r.body.fields.lastName && r.body.fields.code);
});

test('verify: wrong code decrements attempts, 5th wrong guess invalidates the code', async () => {
  const phone = '09124444444';
  await post('/send-otp', { phone });
  const real = sms.outbox.get(phone);
  const wrong = real === '000000' ? '111111' : '000000';

  for (let i = 1; i <= 4; i++) {
    const r = await post('/verify-otp', { ...person, phone, code: wrong });
    assert.equal(r.status, 400);
    assert.equal(r.body.code, 'OTP_INVALID');
    assert.equal(r.body.attemptsLeft, 5 - i);
  }
  const fifth = await post('/verify-otp', { ...person, phone, code: wrong });
  assert.equal(fifth.status, 429);
  assert.equal(fifth.body.code, 'OTP_LOCKED');

  // Even the CORRECT code no longer works – it was burned.
  const afterLock = await post('/verify-otp', { ...person, phone, code: real });
  assert.equal(afterLock.body.code, 'OTP_EXPIRED');
  assert.equal(userRepo.findByPhone(phone), undefined);
});

test('verify: success creates the user, sets httpOnly cookie, and the code is single-use', async () => {
  const phone = '09125555555';
  await post('/send-otp', { phone });
  const code = sms.outbox.get(phone);

  const ok = await post('/verify-otp', { ...person, phone, code });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.isNewUser, true);
  assert.ok(ok.body.data.token.split('.').length === 3); // JWT
  assert.match(ok.headers.get('set-cookie'), /access_token=.*HttpOnly/i);
  assert.equal(userRepo.findByPhone(phone).firstName, 'علی');

  const replay = await post('/verify-otp', { ...person, phone, code });
  assert.equal(replay.body.code, 'OTP_EXPIRED');
});

test('verify: returning customer keeps stored name and gets isNewUser=false', async () => {
  const phone = '09125555555'; // registered in previous test; cooldown still active → clear it for the test
  await store.del(`otp:cooldown:${phone}`);
  await post('/send-otp', { phone });
  const r = await post('/verify-otp', { firstName: 'حسین', lastName: 'احمدی', phone, code: sms.outbox.get(phone) });
  assert.equal(r.status, 200);
  assert.equal(r.body.data.isNewUser, false);
  assert.equal(r.body.data.user.firstName, 'علی');
});

test('verify without a requested code → OTP_EXPIRED', async () => {
  const r = await post('/verify-otp', { ...person, phone: '09126666666', code: '123456' });
  assert.equal(r.body.code, 'OTP_EXPIRED');
});

test('failed SMS delivery rolls back so the user can retry immediately', async () => {
  const phone = '09127777777';
  const original = sms.sendOtp;
  sms.sendOtp = async () => { throw new Error('provider down'); };
  const failed = await post('/send-otp', { phone });
  assert.equal(failed.status, 502);
  sms.sendOtp = original;
  assert.equal((await post('/send-otp', { phone })).status, 200);
});

test('malformed JSON → 400, unknown api route → 404 JSON', async () => {
  const res = await fetch(base + '/send-otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad' });
  assert.equal(res.status, 400);
  const nf = await fetch(base.replace('/auth', '/nope'));
  assert.equal(nf.status, 404);
});

test('GET /api/auth/verify returns the full user for a valid token; 401 without it', async () => {
  const phone = '09128888888';
  await store.del(`otp:cooldown:${phone}`);
  await post('/send-otp', { phone });
  const login = await post('/verify-otp', { ...person, phone, code: sms.outbox.get(phone) });
  const token = login.headers.get('set-cookie').split(';')[0].split('=')[1];
  const origin = base.replace('/auth', '');

  const unauth = await fetch(`${origin}/auth/verify`);
  assert.equal(unauth.status, 401);

  const ok = await fetch(`${origin}/auth/verify`, { headers: { Authorization: 'Bearer ' + token } });
  assert.equal(ok.status, 200);
  const body = await ok.json();
  assert.equal(body.user.firstName, 'علی');
  assert.equal(body.user.phone, phone);

  // cookie-based auth also works
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const viaCookie = await fetch(`${origin}/auth/verify`, { headers: { Cookie: cookie } });
  assert.equal(viaCookie.status, 200);

  const out = await fetch(`${origin}/auth/logout`, { method: 'POST', headers: { Cookie: cookie } });
  assert.equal(out.status, 200);
  assert.match(out.headers.get('set-cookie'), /access_token=;/);
});
