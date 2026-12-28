/**
 * AppError = an error we EXPECT and can safely show to the client.
 * Anything else that reaches the error handler is treated as a bug (HTTP 500, generic message).
 *
 * `extra` is merged into the JSON body (e.g. { retryAfter: 90 }).
 */
export class AppError extends Error {
  constructor(status, code, message, extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
