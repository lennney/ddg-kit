import { createServer } from "node:http";
import type { RequestListener } from "node:http";

import { afterEach, describe, expect, it } from "vitest";

import { DdgError } from "../src/index.js";
import { createUndiciTransport } from "../src/internal/undici-transport.js";

const servers: Array<ReturnType<typeof createServer>> = [];

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve, reject) => {
          server.close((error) => {
            if (error !== undefined) {
              reject(error);
              return;
            }

            resolve();
          });
        }),
    ),
  );
});

async function listen(
  handler: RequestListener,
): Promise<URL> {
  const server = createServer(handler);
  servers.push(server);

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();

  if (address === null || typeof address === "string") {
    throw new Error("Expected an IPv4 test server address");
  }

  return new URL(`http://127.0.0.1:${address.port}/`);
}

describe("Undici transport adapter", () => {
  it("returns the complete response through the internal transport interface", async () => {
    const url = await listen((_request, response) => {
      response.writeHead(200, {
        "content-type": "text/plain; charset=utf-8",
        "x-fixture": "transport",
      });
      response.end("fixture response");
    });
    const transport = createUndiciTransport();

    const response = await transport.request({
      maxResponseBytes: 1_024,
      url,
    });

    expect(response).toMatchObject({
      body: "fixture response",
      status: 200,
      url: url.toString(),
    });
    expect(response.headers["x-fixture"]).toBe("transport");
  });

  it("rejects a response that exceeds the configured byte limit", async () => {
    const url = await listen((_request, response) => {
      response.end("too-large");
    });
    const transport = createUndiciTransport();

    await expect(
      transport.request({
        maxResponseBytes: 4,
        url,
      }),
    ).rejects.toMatchObject({
      code: "RESPONSE_TOO_LARGE",
      retryable: false,
    } satisfies Partial<DdgError>);
  });

  it("maps its own request deadline to a structured timeout", async () => {
    const url = await listen(() => {
      // Keep the response open until the transport deadline aborts the request.
    });
    const transport = createUndiciTransport();

    await expect(
      transport.request({
        maxResponseBytes: 1_024,
        timeoutMs: 20,
        url,
      }),
    ).rejects.toMatchObject({
      code: "TIMEOUT",
      retryable: true,
    } satisfies Partial<DdgError>);
  });

  it("preserves the caller's abort reason", async () => {
    const url = await listen(() => {
      // Keep the response open until the caller aborts.
    });
    const controller = new AbortController();
    const reason = new DOMException("Caller cancelled.", "AbortError");
    const transport = createUndiciTransport();
    const pendingRequest = transport.request({
      maxResponseBytes: 1_024,
      signal: controller.signal,
      timeoutMs: 1_000,
      url,
    });

    controller.abort(reason);

    await expect(pendingRequest).rejects.toBe(reason);
  });

  it("uses an explicit proxy without exposing its credentials in failures", async () => {
    const target = await listen((_request, response) => {
      response.end("must not be reached directly");
    });
    const transport = createUndiciTransport();
    const secret = "proxy-secret";
    const outcome = await transport
      .request({
        maxResponseBytes: 1_024,
        proxy: `http://proxy-user:${secret}@127.0.0.1:1`,
        timeoutMs: 200,
        url: target,
      })
      .catch((error: unknown) => error);

    expect(outcome).toBeInstanceOf(DdgError);
    expect(String(outcome)).not.toContain(secret);
    expect(JSON.stringify(outcome)).not.toContain(secret);
  });
});
