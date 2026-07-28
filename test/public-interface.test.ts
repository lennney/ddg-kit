import { describe, expect, it } from "vitest";

import {
  createDdgClient,
  default as ddg,
  DdgError,
  SafeSearchType,
  search,
  searchNews,
  SearchTimeType,
} from "../src/index.js";

describe("public compatibility enums", () => {
  it("preserves the observed duck-duck-scrape enum values", () => {
    expect(SafeSearchType).toMatchObject({
      STRICT: 0,
      MODERATE: -1,
      OFF: -2,
    });
    expect(SearchTimeType).toEqual({
      ALL: "a",
      DAY: "d",
      WEEK: "w",
      MONTH: "m",
      YEAR: "y",
    });
  });
});

describe("DdgError", () => {
  it("exposes structured provider failure details without parsing messages", () => {
    const error = new DdgError("RATE_LIMITED", "Provider rate limited", {
      cooldownMs: 30_000,
      retryable: true,
      status: 429,
    });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DdgError);
    expect(error.name).toBe("DdgError");
    expect(error.code).toBe("RATE_LIMITED");
    expect(error.retryable).toBe(true);
    expect(error.cooldownMs).toBe(30_000);
    expect(error.status).toBe(429);
  });
});

describe("compatibility façade", () => {
  it("exposes one frozen default namespace and explicit client instances", () => {
    expect(Object.isFrozen(ddg)).toBe(true);
    expect(ddg).toMatchObject({
      SafeSearchType,
      SearchTimeType,
      createDdgClient,
      search,
      searchNews,
    });

    const firstClient = createDdgClient();
    const secondClient = createDdgClient();

    expect(firstClient).not.toBe(secondClient);
    expect(firstClient.search).toBeTypeOf("function");
    expect(firstClient.searchNews).toBeTypeOf("function");
  });
});
