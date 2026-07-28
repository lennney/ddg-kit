import { describe, expect, it } from "vitest";

import { SearchTimeType } from "../src/index.js";
import { createDdgClientWithTransport } from "../src/internal/client.js";
import {
  FixtureTransport,
  response,
} from "./helpers/fixture-transport.js";

describe("News search", () => {
  it("uses the News bootstrap token and maps News results", async () => {
    const transport = new FixtureTransport([
      response(
        `<script>var vqd="4-223456789012345678901234567890123456";</script>`,
      ),
      response(JSON.stringify({
        results: [
          {
            date: 1_722_182_400,
            excerpt: "News &amp; details",
            image: "https://example.com/image.jpg",
            is_old: 0,
            relative_time: "1 hour ago",
            syndicate: "Example News",
            title: "Fixture &amp; headline",
            url: "https://example.com/news",
          },
        ],
      })),
    ]);
    const client = createDdgClientWithTransport(transport);

    const results = await client.searchNews("fixture", {
      locale: "en-us",
      maxResults: 1,
      offset: 2,
      safeSearch: "strict",
      time: SearchTimeType.DAY,
    });

    expect(results).toEqual({
      noResults: false,
      results: [
        {
          date: 1_722_182_400,
          excerpt: "News & details",
          image: "https://example.com/image.jpg",
          isOld: false,
          relativeTime: "1 hour ago",
          syndicate: "Example News",
          title: "Fixture & headline",
          url: "https://example.com/news",
        },
      ],
      vqd: "4-223456789012345678901234567890123456",
    });
    expect(transport.requests).toHaveLength(2);
    expect(transport.requests[0]?.url.searchParams.get("ia")).toBe("news");
    expect(transport.requests[1]?.url).toEqual(
      expect.objectContaining({
        hostname: "duckduckgo.com",
        pathname: "/news.js",
      }),
    );
    expect(transport.requests[1]?.url.searchParams.get("p")).toBe("1");
    expect(transport.requests[1]?.url.searchParams.get("df")).toBe("d");
    expect(transport.requests[1]?.url.searchParams.get("s")).toBe("2");
  });

  it("uses a caller-provided News VQD without a bootstrap request", async () => {
    const transport = new FixtureTransport([
      response(JSON.stringify({ results: [] })),
    ]);
    const client = createDdgClientWithTransport(transport);

    const results = await client.searchNews("fixture", {
      vqd: "4-323456789012345678901234567890123456",
    });

    expect(results).toEqual({
      noResults: true,
      results: [],
      vqd: "4-323456789012345678901234567890123456",
    });
    expect(transport.requests).toHaveLength(1);
    expect(transport.requests[0]?.url.pathname).toBe("/news.js");
  });

  it("rejects malformed News data without falling back to Web", async () => {
    const transport = new FixtureTransport([
      response(
        `<script>var vqd="4-223456789012345678901234567890123456";</script>`,
      ),
      response("{not-json"),
    ]);
    const client = createDdgClientWithTransport(transport);

    await expect(client.searchNews("fixture")).rejects.toMatchObject({
      code: "PARSE_ERROR",
    });
    expect(transport.requests).toHaveLength(2);
    expect(
      transport.requests.some((request) =>
        request.url.hostname.startsWith("html."),
      ),
    ).toBe(false);
  });
});
