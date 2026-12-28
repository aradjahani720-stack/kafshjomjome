/** JWT creation. Kept separate so the signing strategy (HS256 → RS256, refresh tokens…) can change in one place. */
import jwt from 'jsonwebtoken';

export function createTokenService({ secret, expiresInSeconds }) {
  return {
    expiresInSeconds,
    sign: (user) =>
      jwt.sign({ sub: String(user.id), phone: user.phone }, secret, {
        algorithm: 'HS256',
        expiresIn: expiresInSeconds,
      }),
    verify: (token) => jwt.verify(token, secret, { algorithms: ['HS256'] }),
  };
}
