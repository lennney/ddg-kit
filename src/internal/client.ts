import { DdgError } from "../errors.js";
import type {
  DdgClient,
  DdgClientOptions,
  RequestOptions,
} from "../types.js";
import type { Transport } from "./transport.js";
import { searchNews } from "./news-search.js";
import { searchWeb } from "./web-search.js";

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_CHALLENGE_COOLDOWN_MS = 60_000;
const MAX_CHALLENGE_COOLDOWN_MS = 5 * 60_000;

interface ClientInternals {
  readonly now?: () => number;
}

function callerAbortReason(signal: AbortSignal): Error {
  return signal.reason instanceof Error
    ? signal.reason
    : new DOMException("The operation was aborted.", "AbortError");
}

export function createDdgClientWithTransport(
  transport: Transport,
  options: DdgClientOptions = {},
  internals: ClientInternals = {},
): DdgClient {
  const now = internals.now ?? Date.now;
  const challengeCooldownMs =
    options.challengeCooldownMs ?? DEFAULT_CHALLENGE_COOLDOWN_MS;

  if (
    !Number.isFinite(challengeCooldownMs) ||
    challengeCooldownMs < 0 ||
    challengeCooldownMs > MAX_CHALLENGE_COOLDOWN_MS
  ) {
    throw new DdgError(
      "INVALID_INPUT",
      `challengeCooldownMs must be between 0 and ${MAX_CHALLENGE_COOLDOWN_MS}.`,
      { retryable: false },
    );
  }

  let cooldownUntil = 0;

  async function execute<T>(
    requestOptions: RequestOptions | undefined,
    operation: (deadlineTransport: Transport) => Promise<T>,
  ): Promise<T> {
    if (requestOptions?.signal?.aborted === true) {
      throw callerAbortReason(requestOptions.signal);
    }

    const remainingCooldown = Math.ceil(cooldownUntil - now());

    if (remainingCooldown > 0) {
      throw new DdgError(
        "BOT_CHALLENGE",
        "Provider client is cooling down after a bot challenge.",
        {
          cooldownMs: remainingCooldown,
          retryable: true,
        },
      );
    }

    const timeoutMs =
      requestOptions?.timeoutMs ?? options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      throw new DdgError(
        "INVALID_INPUT",
        "timeoutMs must be a positive finite number.",
        { retryable: false },
      );
    }

    const deadline = now() + timeoutMs;
    const deadlineTransport: Transport = {
      async request(request) {
        const remaining = Math.ceil(deadline - now());

        if (remaining <= 0) {
          throw new DdgError("TIMEOUT", "Provider request timed out.", {
            retryable: true,
          });
        }

        return transport.request({
          ...request,
          timeoutMs: remaining,
        });
      },
    };

    try {
      return await operation(deadlineTransport);
    } catch (error) {
      if (error instanceof DdgError && error.code === "BOT_CHALLENGE") {
        cooldownUntil = now() + challengeCooldownMs;
        throw new DdgError("BOT_CHALLENGE", error.message, {
          cooldownMs: challengeCooldownMs,
          retryable: true,
          ...(error.status === undefined ? {} : { status: error.status }),
        });
      }

      throw error;
    }
  }

  const client: DdgClient = {
    search: (query, searchOptions, requestOptions) =>
      execute(requestOptions, (deadlineTransport) =>
        searchWeb(
          deadlineTransport,
          options,
          query,
          searchOptions,
          requestOptions,
        ),
      ),
    searchNews: (query, searchOptions, requestOptions) =>
      execute(requestOptions, (deadlineTransport) =>
        searchNews(
          deadlineTransport,
          options,
          query,
          searchOptions,
          requestOptions,
        ),
      ),
  };

  return Object.freeze(client);
}
