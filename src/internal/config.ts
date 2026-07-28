import { DdgError } from "../errors.js";
import type { DdgClientOptions } from "../types.js";

function parseProxy(value: string): URL {
  try {
    const proxy = new URL(value);

    if (proxy.protocol !== "http:" && proxy.protocol !== "https:") {
      throw new Error("Unsupported protocol");
    }

    return proxy;
  } catch {
    throw new DdgError(
      "INVALID_INPUT",
      "Proxy configuration must be a valid HTTP or HTTPS URL.",
      { retryable: false },
    );
  }
}

export function resolveClientOptions(
  options: DdgClientOptions,
  environment: Readonly<Record<string, string | undefined>> = process.env,
): DdgClientOptions {
  if (options.proxy !== undefined) {
    return options;
  }

  const dedicatedProxy = environment.DUCKDUCKGO_PROXY_URL?.trim();

  if (dedicatedProxy !== undefined && dedicatedProxy.length > 0) {
    return {
      ...options,
      proxy: parseProxy(dedicatedProxy),
    };
  }

  const optedInProxy = environment.PROXY_URL?.trim();

  if (
    environment.USE_PROXY?.toLowerCase() === "true" &&
    optedInProxy !== undefined &&
    optedInProxy.length > 0
  ) {
    return {
      ...options,
      proxy: parseProxy(optedInProxy),
    };
  }

  return options;
}
