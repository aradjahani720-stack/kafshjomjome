/**
 * Orchestrates the registration use-case:
 *   verify OTP  →  create (or find) user  →  issue token.
 */
export function createAuthService({ otpService, userRepo, tokenService }) {
  return {
    async completeRegistration({ firstName, lastName, phone, code }) {
      // 1) Throws if the code is wrong / expired / locked. Nothing is written to the DB before this succeeds.
      await otpService.verifyOtp(phone, code);

      // 2) The UNIQUE(phone) constraint makes this safe even if two requests race.
      //    Returning customers keep their original stored name.
      const { user, created } = userRepo.createIfAbsent({ firstName, lastName, phone });

      // 3) Session token.
      const token = tokenService.sign(user);
      return { user, token, isNewUser: created };
    },
  };
}
