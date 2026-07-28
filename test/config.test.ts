import { describe, expect, it } from "vitest";

import { resolveClientOptions } from "../src/internal/config.js";

describe("proxy configuration authority", () => {
  it("uses only explicit or deliberately opted-in proxy sources", () => {
    expect(
      resolveClientOptions({}, {
        HTTP_PROXY: "http://ignored.example:8080",
        HTTPS_PROXY: "http://ignored.example:8080",
      }),
    ).toEqual({});

    expect(
      resolveClientOptions({}, {
        DUCKDUCKGO_PROXY_URL: "http://dedicated.example:8080",
      }).proxy,
    ).toEqual(new URL("http://dedicated.example:8080"));

    expect(
      resolveClientOptions({}, {
        PROXY_URL: "http://opted-in.example:8080",
        USE_PROXY: "true",
      }).proxy,
    ).toEqual(new URL("http://opted-in.example:8080"));

    expect(
      resolveClientOptions(
        { proxy: false },
        { DUCKDUCKGO_PROXY_URL: "http://ignored.example:8080" },
      ),
    ).toEqual({ proxy: false });
  });
});
