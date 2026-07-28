export type DdgErrorCode =
  | "INVALID_INPUT"
  | "UNSUPPORTED_OPTION"
  | "TIMEOUT"
  | "RATE_LIMITED"
  | "BOT_CHALLENGE"
  | "UPSTREAM_4XX"
  | "UPSTREAM_5XX"
  | "PARSE_ERROR"
  | "RESPONSE_TOO_LARGE"
  | "UNKNOWN";

export class DdgError extends Error {
  readonly code: DdgErrorCode;
  readonly retryable: boolean;
  readonly cooldownMs?: number;
  readonly status?: number;

  constructor(
    code: DdgErrorCode,
    message: string,
    options: {
      readonly retryable: boolean;
      readonly cooldownMs?: number;
      readonly status?: number;
      readonly cause?: unknown;
    },
  ) {
    super(message, { cause: options.cause });
    this.name = "DdgError";
    this.code = code;
    this.retryable = options.retryable;

    if (options.cooldownMs !== undefined) {
      this.cooldownMs = options.cooldownMs;
    }

    if (options.status !== undefined) {
      this.status = options.status;
    }
  }
}
