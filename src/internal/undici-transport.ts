import { Buffer } from "node:buffer";

import {
  ProxyAgent,
  request as undiciRequest,
} from "undici";

import { DdgError } from "../errors.js";
import type {
  Transport,
  TransportResponse,
} from "./transport.js";

function responseTooLarge(maxResponseBytes: number): DdgError {
  return new DdgError(
    "RESPONSE_TOO_LARGE",
    `Provider response exceeded the ${maxResponseBytes} byte limit.`,
    { retryable: false },
  );
}

interface RequestSignal {
  readonly signal?: AbortSignal;
  readonly didTimeout: () => boolean;
  readonly cleanup: () => void;
}

function createRequestSignal(
  callerSignal: AbortSignal | undefined,
  timeoutMs: number | undefined,
): RequestSignal {
  if (timeoutMs === undefined) {
    return {
      cleanup: () => {},
      didTimeout: () => false,
      ...(callerSignal === undefined ? {} : { signal: callerSignal }),
    };
  }

  const controller = new AbortController();
  let timedOut = false;
  const onCallerAbort = () => {
    controller.abort(callerSignal?.reason);
  };

  if (callerSignal?.aborted === true) {
    onCallerAbort();
  } else {
    callerSignal?.addEventListener("abort", onCallerAbort, { once: true });
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new DOMException("The request timed out.", "TimeoutError"));
  }, timeoutMs);

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      callerSignal?.removeEventListener("abort", onCallerAbort);
    },
  };
}

function normalizeHeaders(
  headers: Record<string, string | string[] | undefined>,
): Readonly<Record<string, string>> {
  const normalized: Record<string, string> = {};

  for (const [name, value] of Object.entries(headers)) {
    if (value !== undefined) {
      normalized[name] = Array.isArray(value) ? value.join(", ") : value;
    }
  }

  return normalized;
}

export function createUndiciTransport(): Transport {
  return {
    async request(request): Promise<TransportResponse> {
      const requestSignal = createRequestSignal(
        request.signal,
        request.timeoutMs,
      );
      let proxyAgent: ProxyAgent | undefined;

      try {
        if (request.proxy !== undefined && request.proxy !== false) {
          proxyAgent = new ProxyAgent(request.proxy.toString());
        }

        const response = await undiciRequest(request.url, {
          ...(request.body === undefined ? {} : { body: request.body }),
          ...(request.headers === undefined
            ? {}
            : { headers: { ...request.headers } }),
          method: request.method ?? "GET",
          ...(proxyAgent === undefined ? {} : { dispatcher: proxyAgent }),
          ...(requestSignal.signal === undefined
            ? {}
            : { signal: requestSignal.signal }),
        });
        const chunks: Buffer[] = [];
        let receivedBytes = 0;
        const contentLengthValue = response.headers["content-length"];
        const contentLength =
          typeof contentLengthValue === "string"
            ? Number(contentLengthValue)
            : Number.NaN;

        if (
          Number.isFinite(contentLength) &&
          contentLength > request.maxResponseBytes
        ) {
          await response.body.dump();
          throw responseTooLarge(request.maxResponseBytes);
        }

        for await (const chunk of response.body) {
          const buffer = Buffer.from(chunk);
          receivedBytes += buffer.byteLength;

          if (receivedBytes > request.maxResponseBytes) {
            response.body.destroy();
            throw responseTooLarge(request.maxResponseBytes);
          }

          chunks.push(buffer);
        }

        return {
          body: Buffer.concat(chunks).toString("utf8"),
          headers: normalizeHeaders(response.headers),
          status: response.statusCode,
          url: request.url.toString(),
        };
      } catch (error) {
        if (error instanceof DdgError) {
          throw error;
        }

        if (requestSignal.didTimeout()) {
          throw new DdgError("TIMEOUT", "Provider request timed out.", {
            retryable: true,
          });
        }

        if (request.signal?.aborted === true) {
          const reason = request.signal.reason;

          if (reason instanceof Error) {
            throw reason;
          }

          throw new DOMException("The operation was aborted.", "AbortError");
        }

        throw new DdgError("UNKNOWN", "Provider request failed.", {
          retryable: true,
        });
      } finally {
        requestSignal.cleanup();

        if (proxyAgent !== undefined) {
          await proxyAgent.close().catch(() => {});
        }
      }
    },
  };
}
